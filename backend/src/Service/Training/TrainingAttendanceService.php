<?php

namespace App\Service\Training;

use App\Entity\TrainingAttendance;
use App\Entity\TrainingSlot;
use App\Entity\TrainingSlotTemplate;
use App\Entity\User;
use App\Repository\TrainingAttendanceRepository;
use App\Repository\TrainingGroupRepository;
use App\Repository\TrainingSlotRepository;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Effectif des créneaux d'entraînement : le nombre de personnes présentes, saisi par un entraîneur depuis l'espace Staff
 * (ou corrigé dans le back-office), exact ou approximatif — voir TrainingAttendance. Avec, pour chaque créneau, le total
 * calculé automatiquement des adhérents réunis dans ses groupes d'entraînement (TrainingGroup) : une aide à la saisie et un
 * recoupement, qui ne remplace pas le nombre saisi.
 *
 * Un créneau (« occurrence ») se désigne par un jeton : « t12.2026-10-12 » (créneau 12 de la semaine type, semaine du
 * 12 octobre) ou « s5 » (créneau occasionnel 5), comme pour l'émargement.
 */
class TrainingAttendanceService
{
    /** Jours en arrière proposés à la saisie dans l'appli (le nombre se saisit à partir du début du créneau). */
    public const WINDOW_DAYS = 14;

    public function __construct(
        private readonly WeeklyScheduleService $schedule,
        private readonly TrainingSlotRepository $slots,
        private readonly TrainingAttendanceRepository $attendances,
        private readonly TrainingGroupRepository $groups,
        private readonly EntityManagerInterface $em,
    ) {
    }

    /** Jeton d'une ligne du planning (voir la description de la classe). */
    public static function token(array $row, \DateTimeImmutable $monday): string
    {
        return $row['templateId'] !== null ? 't'.$row['templateId'].'.'.$monday->format('Y-m-d') : 's'.$row['id'];
    }

    /** Clé d'une ligne du planning dans les tableaux de weekData() (voir TrainingAttendanceRepository::key). */
    public static function keyOf(array $row, \DateTimeImmutable $monday): string
    {
        return TrainingAttendanceRepository::key($row['templateId'], $row['templateId'] === null ? (int) $row['id'] : null, $monday->format('Y-m-d'));
    }

    /**
     * Créneaux non annulés commencés depuis moins de WINDOW_DAYS jours (ou en cours), du plus récent au plus ancien : la
     * liste de saisie de l'appli.
     *
     * @return list<array<string, mixed>>
     */
    public function recentSessions(\DateTimeImmutable $now): array
    {
        $since = (new \DateTimeImmutable('today'))->modify('-'.self::WINDOW_DAYS.' days');
        $mondays = [];
        for ($monday = WeeklyScheduleService::snapToMonday($since); $monday <= $now; $monday = $monday->modify('+7 days')) {
            $mondays[] = $monday;
        }
        $saved = $this->attendances->findForWeeks($mondays);
        $groupTotals = $this->groupTotals($mondays);

        $sessions = [];
        foreach ($mondays as $monday) {
            foreach ($this->schedule->buildWeek($monday) as $row) {
                if ($row['isCancelled']) {
                    continue;
                }
                $start = new \DateTimeImmutable($row['date'].' '.$row['startTime']);
                if ($start < $since || $start > $now) {
                    continue;
                }
                $key = self::keyOf($row, $monday);
                $sessions[] = [$start, $this->describe($row, $monday, $saved[$key] ?? null, $groupTotals[$key] ?? null, $now)];
            }
        }
        usort($sessions, static fn (array $a, array $b) => $b[0] <=> $a[0]);

        return array_map(static fn (array $s) => $s[1], $sessions);
    }

    /**
     * Données d'une semaine pour le back-office : effectifs saisis et totaux des groupes, indexés par clé (voir keyOf).
     *
     * @return array{attendances: array<string, TrainingAttendance>, groups: array<string, array{groups: int, members: int}>}
     */
    public function weekData(\DateTimeImmutable $monday): array
    {
        $monday = WeeklyScheduleService::snapToMonday($monday);

        return [
            'attendances' => $this->attendances->findForWeeks([$monday]),
            'groups' => $this->groupTotals([$monday]),
        ];
    }

    /**
     * Nombre de groupes et d'adhérents (distincts) réunis dans les groupes de chaque créneau, sur un ensemble de semaines :
     * groupes actifs ET terminés (le passé est conservé), sauf ceux supprimés avant le début de la séance (voir
     * TrainingGroup::countsTowardsAttendance). Les encadrants ne comptent pas.
     *
     * @param list<\DateTimeImmutable> $mondays
     *
     * @return array<string, array{groups: int, members: int}>
     */
    public function groupTotals(array $mondays): array
    {
        $groupCount = [];
        $memberIds = [];
        foreach ($this->groups->findAttachedForWeeks($mondays) as $group) {
            if (!$group->countsTowardsAttendance()) {
                continue;
            }
            $key = TrainingAttendanceRepository::key($group->getSlotTemplate()?->getId(), $group->getSlot()?->getId(), $group->getWeekStartsAt()?->format('Y-m-d') ?? '');
            $groupCount[$key] = ($groupCount[$key] ?? 0) + 1;
            $memberIds[$key] ??= [];
            foreach ($group->getMembers() as $member) {
                $memberIds[$key][(int) $member->getId()] = true;
            }
        }

        $out = [];
        foreach ($groupCount as $key => $n) {
            $out[$key] = ['groups' => $n, 'members' => count($memberIds[$key])];
        }

        return $out;
    }

    /**
     * Le créneau désigné par le jeton, ou null s'il n'existe pas (jeton invalide, créneau supprimé, semaine hors saison).
     *
     * @return array{row: array<string, mixed>, monday: \DateTimeImmutable, templateId: ?int, slotId: ?int}|null
     */
    public function resolve(string $token): ?array
    {
        $templateId = null;
        $slotId = null;
        try {
            if (preg_match('/^t(\d+)\.(\d{4}-\d{2}-\d{2})$/', $token, $m)) {
                $templateId = (int) $m[1];
                $monday = WeeklyScheduleService::snapToMonday(new \DateTimeImmutable($m[2]));
            } elseif (preg_match('/^s(\d+)$/', $token, $m)) {
                $slot = $this->slots->find((int) $m[1]);
                if ($slot === null) {
                    return null;
                }
                $slotId = (int) $m[1];
                $monday = WeeklyScheduleService::snapToMonday($slot->getWeekStartsAt());
            } else {
                return null;
            }
        } catch (\Exception) {
            return null;
        }

        foreach ($this->schedule->buildWeek($monday) as $row) {
            $same = $templateId !== null ? $row['templateId'] === $templateId : ($row['templateId'] === null && $row['id'] === $slotId);
            if ($same) {
                return ['row' => $row, 'monday' => $monday, 'templateId' => $templateId, 'slotId' => $slotId];
            }
        }

        return null;
    }

    /**
     * Enregistre (ou corrige) le nombre de présents d'un créneau. Le contrôle de la valeur (0 à MAX_COUNT) et du moment
     * est à la charge de l'appelant : l'appli n'accepte une saisie qu'à partir du début du créneau, le back-office la
     * permet à tout moment.
     *
     * @param array{row: array<string, mixed>, monday: \DateTimeImmutable, templateId: ?int, slotId: ?int} $target
     */
    public function record(array $target, int $count, bool $approximate, User $by): TrainingAttendance
    {
        $attendance = $this->attendances->findOneByOccurrence($target['templateId'], $target['slotId'], $target['monday']);
        if ($attendance !== null) {
            $attendance->record($count, $approximate, $by);
        } else {
            $attendance = new TrainingAttendance(
                $target['templateId'] !== null ? $this->em->getReference(TrainingSlotTemplate::class, $target['templateId']) : null,
                $target['slotId'] !== null ? $this->em->getReference(TrainingSlot::class, $target['slotId']) : null,
                $target['monday'],
                $count,
                $approximate,
                $by,
            );
            $this->em->persist($attendance);
        }
        $this->em->flush();

        return $attendance;
    }

    /**
     * Efface le nombre de présents d'un créneau (il redevient « non renseigné »). Sans effet s'il n'y en avait pas.
     *
     * @param array{row: array<string, mixed>, monday: \DateTimeImmutable, templateId: ?int, slotId: ?int} $target
     */
    public function clear(array $target): void
    {
        $attendance = $this->attendances->findOneByOccurrence($target['templateId'], $target['slotId'], $target['monday']);
        if ($attendance !== null) {
            $this->em->remove($attendance);
            $this->em->flush();
        }
    }

    /**
     * Description d'un créneau désigné (après une saisie) : même forme que les éléments de recentSessions().
     *
     * @param array{row: array<string, mixed>, monday: \DateTimeImmutable, templateId: ?int, slotId: ?int} $target
     *
     * @return array<string, mixed>
     */
    public function describeTarget(array $target, \DateTimeImmutable $now): array
    {
        $key = self::keyOf($target['row'], $target['monday']);

        return $this->describe(
            $target['row'],
            $target['monday'],
            $this->attendances->findOneByOccurrence($target['templateId'], $target['slotId'], $target['monday']),
            $this->groupTotals([$target['monday']])[$key] ?? null,
            $now,
        );
    }

    /**
     * @param array<string, mixed>                       $row
     * @param array{groups: int, members: int}|null      $groupTotal
     *
     * @return array<string, mixed>
     */
    private function describe(array $row, \DateTimeImmutable $monday, ?TrainingAttendance $attendance, ?array $groupTotal, \DateTimeImmutable $now): array
    {
        $start = new \DateTimeImmutable($row['date'].' '.$row['startTime']);

        return [
            'occ' => self::token($row, $monday),
            'title' => $row['title'],
            'date' => $row['date'],
            'startsAt' => $start->format(\DATE_ATOM),
            'endsAt' => $start->modify('+'.$row['durationMinutes'].' minutes')->format(\DATE_ATOM),
            'location' => $row['location'],
            'sport' => $row['sport'],
            'sportLabel' => $row['sportLabel'],
            'sportIcon' => $row['sportIcon'],
            // Le nombre de présents saisi : null tant que personne ne l'a renseigné.
            'present' => $attendance === null ? null : [
                'count' => $attendance->getPresentCount(),
                'approximate' => $attendance->isApproximate(),
                'recordedBy' => $attendance->getRecordedBy()?->getFullName(),
                'recordedAt' => $attendance->getRecordedAt()->format(\DATE_ATOM),
            ],
            // Total calculé des groupes du créneau : nombre de groupes et d'adhérents qui y sont réunis.
            'groups' => ['count' => $groupTotal['groups'] ?? 0, 'members' => $groupTotal['members'] ?? 0],
            'canRecord' => !$row['isCancelled'] && $start <= $now,
        ];
    }
}
