<?php

namespace App\Repository;

use App\Entity\TrainingAttendance;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Effectifs saisis par créneau. Une occurrence se désigne comme pour les inscriptions et les émargements : créneau de la
 * semaine type (`$templateId` + semaine) ou créneau occasionnel (`$slotId`).
 *
 * @extends ServiceEntityRepository<TrainingAttendance>
 */
class TrainingAttendanceRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, TrainingAttendance::class);
    }

    public function findOneByOccurrence(?int $templateId, ?int $slotId, \DateTimeImmutable $monday): ?TrainingAttendance
    {
        $qb = $this->createQueryBuilder('a')->setMaxResults(1);
        if ($templateId !== null) {
            $qb->andWhere('a.template = :template')->andWhere('a.weekStartsAt = :w')
                ->setParameter('template', $templateId)
                ->setParameter('w', $monday->modify('monday this week')->setTime(0, 0, 0)->format('Y-m-d'));
        } else {
            $qb->andWhere('a.slot = :slot')->setParameter('slot', (int) $slotId);
        }

        return $qb->getQuery()->getOneOrNullResult();
    }

    /**
     * Effectifs saisis sur un ensemble de semaines (lundis), indexés par occurrence — voir `key()`. Les auteurs sont
     * chargés avec (le nom de qui a saisi s'affiche).
     *
     * @param list<\DateTimeImmutable> $mondays
     *
     * @return array<string, TrainingAttendance>
     */
    public function findForWeeks(array $mondays): array
    {
        if ($mondays === []) {
            return [];
        }
        $rows = $this->createQueryBuilder('a')
            ->leftJoin('a.recordedBy', 'rb')->addSelect('rb')
            ->where('a.weekStartsAt IN (:weeks)')
            ->setParameter('weeks', array_map(static fn (\DateTimeImmutable $m) => $m->format('Y-m-d'), $mondays))
            ->getQuery()
            ->getResult();

        $out = [];
        foreach ($rows as $a) {
            $out[self::key($a->getTemplate()?->getId(), $a->getSlot()?->getId(), $a->getWeekStartsAt()->format('Y-m-d'))] = $a;
        }

        return $out;
    }

    /** Clé d'une occurrence : « t12|2026-10-12 » (semaine type) ou « s5 » (occasionnel). Même forme que TrainingSlotCheckInRepository::key. */
    public static function key(?int $templateId, ?int $slotId, string $monday): string
    {
        return $templateId !== null ? 't'.$templateId.'|'.$monday : 's'.$slotId;
    }
}
