<?php

namespace App\Repository;

use App\Entity\User;
use App\Entity\VolunteerApplication;
use App\Entity\VolunteerCampaign;
use App\Entity\VolunteerPole;
use App\Entity\VolunteerRole;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Candidatures de bénévolat : sur une fiche (role) ou au pôle seulement (role null). Le pôle est toujours renseigné
 * sur la candidature, ce qui permet de filtrer les deux cas de la même façon.
 *
 * @extends ServiceEntityRepository<VolunteerApplication>
 */
class VolunteerApplicationRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, VolunteerApplication::class);
    }

    public function findOneByRoleAndUser(VolunteerRole $role, User $user): ?VolunteerApplication
    {
        return $this->findOneBy(['role' => $role, 'user' => $user]);
    }

    /** Candidature « au pôle » (sans fiche) d'un adhérent. */
    public function findOneForPoleOnly(VolunteerPole $pole, User $user): ?VolunteerApplication
    {
        return $this->createQueryBuilder('a')
            ->andWhere('a.pole = :pole')
            ->andWhere('a.user = :user')
            ->andWhere('a.role IS NULL')
            ->setParameter('pole', $pole)
            ->setParameter('user', $user)
            ->setMaxResults(1)
            ->getQuery()
            ->getOneOrNullResult();
    }

    /**
     * Candidatures d'un adhérent sur une campagne (fiches et pôles), les plus récentes d'abord.
     *
     * @return list<VolunteerApplication>
     */
    public function findForUser(User $user, VolunteerCampaign $campaign): array
    {
        return $this->createQueryBuilder('a')
            ->innerJoin('a.pole', 'p')
            ->leftJoin('a.role', 'r')
            ->addSelect('p', 'r')
            ->andWhere('a.user = :user')
            ->andWhere('p.campaign = :campaign')
            ->setParameter('user', $user)
            ->setParameter('campaign', $campaign)
            ->orderBy('a.createdAt', 'DESC')
            ->getQuery()
            ->getResult();
    }

    /**
     * Candidatures sur les pôles donnés (fiches et pôle seul), en attente d'abord puis les plus récentes.
     *
     * @param list<VolunteerPole> $poles
     * @return list<VolunteerApplication>
     */
    public function findForPoles(array $poles): array
    {
        if ($poles === []) {
            return [];
        }
        return $this->createQueryBuilder('a')
            ->leftJoin('a.role', 'r')
            ->innerJoin('a.user', 'u')
            ->addSelect('r', 'u')
            ->addSelect("CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END AS HIDDEN pendingFirst")
            ->andWhere('a.pole IN (:poles)')
            ->setParameter('poles', $poles)
            ->addOrderBy('pendingFirst', 'ASC')
            ->addOrderBy('a.createdAt', 'DESC')
            ->getQuery()
            ->getResult();
    }

    /** @param list<VolunteerPole> $poles */
    public function countPendingForPoles(array $poles): int
    {
        if ($poles === []) {
            return 0;
        }
        return (int) $this->createQueryBuilder('a')
            ->select('COUNT(a.id)')
            ->andWhere('a.pole IN (:poles)')
            ->andWhere('a.status = :pending')
            ->setParameter('poles', $poles)
            ->setParameter('pending', VolunteerApplication::STATUS_PENDING)
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * Toutes les candidatures d'une campagne (export CSV), par pôle (candidatures au pôle d'abord) puis fiche.
     *
     * @return list<VolunteerApplication>
     */
    public function findForCampaign(VolunteerCampaign $campaign): array
    {
        return $this->createQueryBuilder('a')
            ->innerJoin('a.pole', 'p')
            ->leftJoin('a.role', 'r')
            ->innerJoin('a.user', 'u')
            ->addSelect('r', 'p', 'u')
            ->addSelect('CASE WHEN r.id IS NULL THEN 0 ELSE 1 END AS HIDDEN poleOnlyFirst')
            ->andWhere('p.campaign = :campaign')
            ->setParameter('campaign', $campaign)
            ->addOrderBy('p.position', 'ASC')
            ->addOrderBy('poleOnlyFirst', 'ASC')
            ->addOrderBy('r.kind', 'ASC')
            ->addOrderBy('r.position', 'ASC')
            ->addOrderBy('a.createdAt', 'ASC')
            ->getQuery()
            ->getResult();
    }
}
