<?php

namespace App\Service\TrainingGroup;

use App\Entity\TrainingGroup;
use App\Entity\TrainingSlot;
use App\Entity\TrainingSlotTemplate;
use App\Entity\User;
use App\Repository\TrainingGroupRepository;
use App\Repository\TrainingSlotRepository;
use App\Repository\TrainingSlotTemplateRepository;
use App\Service\Training\WeeklyScheduleService;
use App\Service\WebPush\WebPushNotifier;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Cycle de vie des groupes d'entraînement : séances auxquelles on peut les adosser (tous sports), durée de
 * validité d'après le planning, création, choix d'un groupe par les adhérents (avec le nombre de places), gestion des
 * encadrants et des adhérents (avec notification des personnes ajoutées), nettoyage des traces et positions des groupes
 * terminés (les groupes restent consultables dans l'historique du back-office).
 *
 * Une « séance » est une ligne de WeeklyScheduleService::buildWeek complétée de ses heures de début et de fin et de la
 * clé de son occurrence (`occ` : « t12:2026-10-26 » pour un créneau de la semaine type, « s45 » pour un occasionnel).
 */
class TrainingGroupService
{
    /** Un groupe reste actif jusqu'à ce délai après le DÉBUT de sa séance (ou jusqu'à ce qu'un encadrant le supprime). */
    public const ACTIVE_AFTER_START = '+8 hours';
    /** On propose les séances des 14 prochains jours. */
    private const SESSION_HORIZON = '+14 days';
    /** Semaines de planning parcourues, à partir d'hier : de quoi couvrir l'horizon des séances proposées. */
    private const PLANNING_WEEKS = 3;
    /** Les traces jointes et les positions GPS des groupes terminés sont effacées après ce délai (les groupes sont conservés). */
    private const PURGE_AFTER = '-7 days';

    public function __construct(
        private readonly WeeklyScheduleService $schedule,
        private readonly TrainingGroupRepository $groups,
        private readonly TrainingSlotTemplateRepository $templates,
        private readonly TrainingSlotRepository $slots,
        private readonly TrainingGroupFileService $files,
        private readonly EntityManagerInterface $em,
        private readonly WebPushNotifier $push,
    ) {
    }

    /**
     * Toutes les séances non annulées du planning à partir d'hier, la plus proche d'abord.
     *
     * @return list<array{row: array<string, mixed>, title: string, startsAt: \DateTimeImmutable, endsAt: \DateTimeImmutable, monday: \DateTimeImmutable, occ: string}>
     */
    private function sessions(\DateTimeImmutable $now): array
    {
        $firstMonday = WeeklyScheduleService::snapToMonday($now->modify('-1 day'));
        $out = [];
        for ($week = 0; $week < self::PLANNING_WEEKS; ++$week) {
            $monday = $firstMonday->modify('+'.$week.' weeks');
            foreach ($this->schedule->buildWeek($monday) as $row) {
                if ($row['isCancelled']) {
                    continue;
                }
                $start = new \DateTimeImmutable($row['date'].' '.$row['startTime']);
                $out[] = [
                    'row' => $row,
                    'title' => (string) $row['title'],
                    'startsAt' => $start,
                    'endsAt' => $start->modify('+'.(int) $row['durationMinutes'].' minutes'),
                    'monday' => $monday,
                    'occ' => self::occurrenceKey($row, $monday),
                ];
            }
        }
        usort($out, static fn (array $a, array $b) => $a['startsAt'] <=> $b['startsAt']);

        return $out;
    }

    /** Un groupe peut-il être adossé à cette séance ? Tout sport, séance pas encore terminée. */
    private static function isEligible(array $session, \DateTimeImmutable $now): bool
    {
        return $session['endsAt'] > $now;
    }

    /**
     * Séances auxquelles on peut adosser un nouveau groupe, en cours ou à venir dans les 14 prochains jours (tous
     * sports) : celles des créneaux de la semaine type cochés « Groupes d'entraînement » dans le back-office, et celles
     * des créneaux occasionnels (sortie exceptionnelle…) cochés de même, hors entraînements de stage.
     *
     * @return list<array{row: array<string, mixed>, title: string, startsAt: \DateTimeImmutable, endsAt: \DateTimeImmutable, monday: \DateTimeImmutable, occ: string}>
     */
    public function eligibleSessions(\DateTimeImmutable $now): array
    {
        $limit = $now->modify(self::SESSION_HORIZON);
        $enabledTemplates = array_flip($this->templates->findGroupEnabledIds());
        $enabledSlots = array_flip($this->slots->findGroupEnabledOccasionalIds($now->modify('-1 day')));
        if ($enabledTemplates === [] && $enabledSlots === []) {
            return [];
        }

        return array_values(array_filter(
            $this->sessions($now),
            static function (array $s) use ($now, $limit, $enabledTemplates, $enabledSlots): bool {
                if (!self::isEligible($s, $now) || $s['startsAt'] > $limit) {
                    return false;
                }
                $templateId = $s['row']['templateId'];

                return $templateId !== null
                    ? isset($enabledTemplates[$templateId])
                    : ($s['row']['id'] !== null && isset($enabledSlots[$s['row']['id']]));
            },
        ));
    }

    /**
     * La séance désignée (créneau de la semaine type + semaine, ou créneau occasionnel) si un groupe peut lui être
     * adossé, sinon null.
     *
     * @return array{row: array<string, mixed>, title: string, startsAt: \DateTimeImmutable, endsAt: \DateTimeImmutable, monday: \DateTimeImmutable, occ: string}|null
     */
    public function findEligibleSession(\DateTimeImmutable $week, ?int $templateId, ?int $slotId, \DateTimeImmutable $now): ?array
    {
        $monday = WeeklyScheduleService::snapToMonday($week);
        foreach ($this->eligibleSessions($now) as $session) {
            if ($session['monday'] != $monday) {
                continue;
            }
            $row = $session['row'];
            if ($templateId !== null ? $row['templateId'] === $templateId : ($row['templateId'] === null && $slotId !== null && $row['id'] === $slotId)) {
                return $session;
            }
        }

        return null;
    }

    /** Clé de l'occurrence d'une ligne du planning (voir TrainingGroup::occurrenceKey). */
    public static function occurrenceKey(array $row, \DateTimeImmutable $monday): string
    {
        return $row['templateId'] !== null ? 't'.$row['templateId'].':'.$monday->format('Y-m-d') : 's'.$row['id'];
    }

    /**
     * Fin de validité d'un groupe adossé à `$session` : 8 heures après le DÉBUT de la séance (il disparaît avant si un
     * encadrant clique sur « Supprimer le groupe »).
     *
     * @param array{startsAt: \DateTimeImmutable} $session
     */
    public static function expiryFor(array $session): \DateTimeImmutable
    {
        return $session['startsAt']->modify(self::ACTIVE_AFTER_START);
    }

    /**
     * Crée et enregistre un groupe adossé à `$session` (voir eligibleSessions). L'appelant a déjà vérifié que le créateur
     * n'a pas de groupe sur cette séance, que les encadrants et adhérents sont éligibles et que les adhérents tiennent
     * dans `$capacity` (null : pas de limite).
     *
     * @param array{row: array<string, mixed>, title: string, startsAt: \DateTimeImmutable, endsAt: \DateTimeImmutable, monday: \DateTimeImmutable, occ: string} $session
     * @param list<User> $coaches autres encadrants (le créateur est ajouté d'office)
     * @param list<User> $members
     */
    public function create(
        User $creator,
        ?string $name,
        ?string $info,
        array $coaches,
        array $members,
        array $session,
        ?int $capacity,
        ?int $paceLevel,
        ?string $speed,
    ): TrainingGroup {
        $this->purgeFinished();

        $row = $session['row'];
        $group = new TrainingGroup($creator, self::expiryFor($session));
        $group->setName($name)->setInfo($info)->setSession($session['title'], $session['startsAt'])
            ->setCapacity($capacity)->setPaceLevel($paceLevel)->setSpeed($speed);

        $template = $row['templateId'] !== null ? $this->em->getReference(TrainingSlotTemplate::class, $row['templateId']) : null;
        $slot = $row['templateId'] === null ? $this->em->getReference(TrainingSlot::class, $row['id']) : null;
        $group->attachToSession($template, $slot, $session['monday'], (string) $row['sport']);

        foreach ($coaches as $coach) {
            $group->addCoach($coach);
        }
        foreach ($members as $member) {
            $group->addMember($member);
        }
        $this->em->persist($group);
        $this->em->flush();

        $this->notify($group, $coaches, '%s vous a ajouté comme encadrant de son groupe.', $creator);
        $this->notify($group, $members, '%s vous a ajouté à son groupe d\'entraînement.', $creator);

        return $group;
    }

    /** Les groupes actifs adossés à la même séance que `$group` (lui compris). */
    public function groupsOnSameSession(TrainingGroup $group): array
    {
        $monday = $group->getWeekStartsAt() ?? new \DateTimeImmutable('today');

        return $this->groups->findActiveOnOccurrence($group->getSlotTemplate()?->getId(), $group->getSlot()?->getId(), $monday, new \DateTimeImmutable());
    }

    /**
     * `$user` encadre-t-il un groupe actif de la même séance que `$group` (le sien ou un autre) ? Les encadrants d'une même
     * séance ont une vue en lecture seule sur les groupes des autres.
     */
    public function coachesOnSameSession(TrainingGroup $group, User $user): bool
    {
        if (!$group->isAttached()) {
            return false;
        }
        foreach ($this->groupsOnSameSession($group) as $other) {
            if ($other->hasCoach($user)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Adhérents (parmi `$users`) déjà dans un AUTRE groupe de la même séance : un adhérent n'en choisit qu'un par séance.
     *
     * @param list<User> $users
     *
     * @return list<array{user: User, group: TrainingGroup}>
     */
    public function memberConflicts(array $users, ?int $templateId, ?int $slotId, \DateTimeImmutable $monday, ?TrainingGroup $except): array
    {
        $conflicts = [];
        foreach ($this->groups->findActiveOnOccurrence($templateId, $slotId, $monday, new \DateTimeImmutable()) as $other) {
            if ($except !== null && $other->getId() === $except->getId()) {
                continue;
            }
            foreach ($users as $user) {
                if ($other->hasMember($user)) {
                    $conflicts[] = ['user' => $user, 'group' => $other];
                }
            }
        }

        return $conflicts;
    }

    /**
     * Un adhérent choisit ce groupe pour la séance (il quitte alors celui qu'il avait choisi pour la même séance), même
     * une fois la séance commencée : tant que le groupe est actif. Refusé si le groupe est complet ou terminé. Renvoie
     * null en cas de succès, sinon le refus : `['code' => …, 'message' => …, 'status' => HTTP]`.
     *
     * @return array{code: string, message: string, status: int}|null
     */
    public function join(TrainingGroup $group, User $user): ?array
    {
        $now = new \DateTimeImmutable();
        if (!$group->isActive($now) || !$group->isAttached()) {
            return self::refusal('closed', 'Ce groupe est terminé.', 409);
        }
        if (!$user->isActive() || !$user->isAdherent() || $group->hasCoach($user)) {
            return self::refusal('forbidden', 'Vous ne pouvez pas rejoindre ce groupe.', 403);
        }

        // Transaction + verrou sur le groupe : deux adhérents qui choisissent la dernière place en même temps ne la
        // prennent pas tous les deux.
        return $this->em->wrapInTransaction(function () use ($group, $user): ?array {
            $this->em->lock($group, LockMode::PESSIMISTIC_WRITE);
            $this->em->refresh($group);

            if ($group->hasMember($user)) {
                return null; // déjà dans ce groupe
            }
            if ($group->isFull()) {
                return self::refusal('full', 'Ce groupe est complet.', 409);
            }

            foreach ($this->groupsOnSameSession($group) as $other) {
                if ($other->getId() !== $group->getId() && $other->hasMember($user)) {
                    $other->removeMember($user);
                    $this->forgetPosition($other, $user);
                }
            }
            $group->addMember($user);
            $this->em->flush();

            return null;
        });
    }

    /**
     * Un adhérent quitte le groupe qu'il avait choisi (sa position partagée est retirée).
     *
     * @return array{code: string, message: string, status: int}|null
     */
    public function leaveAsMember(TrainingGroup $group, User $user): ?array
    {
        if (!$group->hasMember($user)) {
            return null;
        }
        $group->removeMember($user);
        $this->forgetPosition($group, $user);
        $this->em->flush();

        return null;
    }

    /** Efface la position partagée de `$user` dans `$group` (il n'en fait plus partie). */
    private function forgetPosition(TrainingGroup $group, User $user): void
    {
        $this->em->createQuery('DELETE FROM App\Entity\TrainingGroupPosition p WHERE p.trainingGroup = :g AND p.user = :u')
            ->setParameter('g', $group)
            ->setParameter('u', $user)
            ->execute();
    }

    /**
     * Remplace la liste des adhérents ; les personnes ajoutées sont prévenues.
     *
     * @param list<User> $members
     */
    public function setMembers(TrainingGroup $group, array $members, User $by): void
    {
        $wantedIds = array_map(static fn (User $u) => $u->getId(), $members);
        $added = [];
        foreach ($members as $member) {
            if (!$group->hasMember($member)) {
                $group->addMember($member);
                $added[] = $member;
            }
        }
        foreach ($group->getMembers()->toArray() as $current) {
            if (!in_array($current->getId(), $wantedIds, true)) {
                $group->removeMember($current);
                $this->forgetPosition($group, $current);
            }
        }
        $this->em->flush();

        $this->notify($group, $added, '%s vous a ajouté à son groupe d\'entraînement.', $by);
    }

    /**
     * Remplace la liste des autres encadrants (celui qui agit reste encadrant) ; les personnes ajoutées sont prévenues.
     *
     * @param list<User> $coaches
     */
    public function setCoaches(TrainingGroup $group, array $coaches, User $by): void
    {
        $wantedIds = array_map(static fn (User $u) => $u->getId(), $coaches);
        $wantedIds[] = $by->getId();
        $added = [];
        foreach ($coaches as $coach) {
            if (!$group->hasCoach($coach)) {
                $group->addCoach($coach);
                $added[] = $coach;
            }
        }
        foreach ($group->getCoaches()->toArray() as $current) {
            if (!in_array($current->getId(), $wantedIds, true)) {
                $group->removeCoach($current);
            }
        }
        $this->em->flush();

        $this->notify($group, $added, '%s vous a ajouté comme encadrant de son groupe.', $by);
    }

    /**
     * Nettoie les groupes terminés depuis plus d'une semaine : leurs traces jointes (fichiers et lignes) et les positions
     * GPS partagées sont effacées. Les groupes eux-mêmes — nom, séance, encadrants, adhérents, commentaires — sont
     * CONSERVÉS : c'est l'historique consultable dans le back-office. Appelé à chaque création de groupe.
     */
    public function purgeFinished(): void
    {
        $limit = (new \DateTimeImmutable())->modify(self::PURGE_AFTER);
        foreach ($this->groups->findFinishedWithAttachmentsBefore($limit) as $old) {
            $this->files->removeFiles($old);
            $this->em->createQuery('DELETE FROM App\Entity\TrainingGroupAttachment a WHERE a.trainingGroup = :g')
                ->setParameter('g', $old)
                ->execute();
        }
        $this->groups->deletePositionsOfFinishedBefore($limit);
    }

    /** @return array{code: string, message: string, status: int} */
    private static function refusal(string $code, string $message, int $status): array
    {
        return ['code' => $code, 'message' => $message, 'status' => $status];
    }

    /**
     * Notification push (best-effort) aux personnes ajoutées. Le texte ne contient que le nom de l'encadrant.
     *
     * @param list<User> $users
     */
    private function notify(TrainingGroup $group, array $users, string $bodyFormat, User $by): void
    {
        $ids = [];
        foreach ($users as $u) {
            if ($u->getId() !== null && $u->getId() !== $by->getId()) {
                $ids[] = (int) $u->getId();
            }
        }
        if ($ids === []) {
            return;
        }
        try {
            $this->push->notifyUsers(
                $ids,
                'Groupe d\'entraînement',
                sprintf($bodyFormat, $by->getFullName()),
                '/training-group/'.$group->getId(),
                'training-group-'.$group->getId(),
            );
        } catch (\Throwable) {
            // Les notifications ne doivent jamais empêcher la création ou la modification du groupe.
        }
    }
}
