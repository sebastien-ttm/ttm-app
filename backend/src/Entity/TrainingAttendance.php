<?php

namespace App\Entity;

use App\Repository\TrainingAttendanceRepository;
use Doctrine\ORM\Mapping as ORM;

/**
 * Nombre de personnes présentes à un créneau d'entraînement, indiqué par un entraîneur / encadrant depuis l'espace Staff de
 * l'appli ou corrigé dans le back-office. Un seul nombre par créneau ; `approximate` signale qu'il n'est pas exact
 * (comptage à vue).
 *
 * Distinct de l'émargement (TrainingSlotCheckIn : un adhérent précis a été vu présent) et de l'inscription : c'est un
 * simple effectif, valable pour TOUS les créneaux, avec ou sans inscription.
 *
 * Se rattache à l'occurrence du créneau, comme l'inscription et l'émargement : `template` (+ `weekStartsAt`) pour un
 * créneau de la semaine type — modifié ou non pour la semaine —, `slot` pour un créneau occasionnel ; exactement l'un des
 * deux.
 */
#[ORM\Entity(repositoryClass: TrainingAttendanceRepository::class)]
#[ORM\Table(name: 'training_attendance')]
#[ORM\UniqueConstraint(name: 'uniq_training_attendance_template_week', columns: ['template_id', 'week_starts_at'])]
#[ORM\UniqueConstraint(name: 'uniq_training_attendance_slot', columns: ['slot_id'])]
#[ORM\Index(name: 'idx_training_attendance_week', columns: ['week_starts_at'])]
class TrainingAttendance
{
    /** Plafond du nombre saisi (au-delà : une faute de frappe). */
    public const MAX_COUNT = 500;

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne(targetEntity: TrainingSlotTemplate::class)]
    #[ORM\JoinColumn(nullable: true, onDelete: 'CASCADE')]
    private ?TrainingSlotTemplate $template;

    #[ORM\ManyToOne(targetEntity: TrainingSlot::class)]
    #[ORM\JoinColumn(nullable: true, onDelete: 'CASCADE')]
    private ?TrainingSlot $slot;

    /** Lundi de la semaine concernée. */
    #[ORM\Column(type: 'date_immutable')]
    private \DateTimeImmutable $weekStartsAt;

    #[ORM\Column(type: 'smallint', options: ['unsigned' => true])]
    private int $presentCount;

    /** Nombre non exact (« environ ») : comptage à vue. */
    #[ORM\Column(options: ['default' => false])]
    private bool $approximate = false;

    /** Dernière personne qui a saisi ou corrigé le nombre. */
    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    private ?User $recordedBy;

    #[ORM\Column]
    private \DateTimeImmutable $recordedAt;

    public function __construct(?TrainingSlotTemplate $template, ?TrainingSlot $slot, \DateTimeImmutable $weekStartsAt, int $presentCount, bool $approximate, ?User $recordedBy)
    {
        if (($template === null) === ($slot === null)) {
            throw new \InvalidArgumentException('Un effectif porte sur un créneau de la semaine type OU sur un créneau occasionnel.');
        }
        $this->template = $template;
        $this->slot = $slot;
        $this->weekStartsAt = $weekStartsAt->modify('monday this week')->setTime(0, 0, 0);
        $this->record($presentCount, $approximate, $recordedBy);
    }

    /** Saisit (ou corrige) l'effectif. Valeur hors 0..MAX_COUNT : refusée (le contrôle des saisies est fait en amont). */
    public function record(int $presentCount, bool $approximate, ?User $recordedBy): self
    {
        if ($presentCount < 0 || $presentCount > self::MAX_COUNT) {
            throw new \InvalidArgumentException(sprintf('Le nombre de présents doit être compris entre 0 et %d.', self::MAX_COUNT));
        }
        $this->presentCount = $presentCount;
        $this->approximate = $approximate;
        $this->recordedBy = $recordedBy;
        $this->recordedAt = new \DateTimeImmutable();

        return $this;
    }

    public function getId(): ?int { return $this->id; }
    public function getTemplate(): ?TrainingSlotTemplate { return $this->template; }
    public function getSlot(): ?TrainingSlot { return $this->slot; }
    public function getWeekStartsAt(): \DateTimeImmutable { return $this->weekStartsAt; }
    public function getPresentCount(): int { return $this->presentCount; }
    public function isApproximate(): bool { return $this->approximate; }
    public function getRecordedBy(): ?User { return $this->recordedBy; }
    public function getRecordedAt(): \DateTimeImmutable { return $this->recordedAt; }
}
