<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Effectif des créneaux d'entraînement : nombre de personnes présentes (exact ou approximatif), saisi par un entraîneur
 * depuis l'appli ou corrigé dans le back-office. Une ligne par occurrence de créneau (semaine type + semaine, ou créneau
 * occasionnel).
 */
final class Version20261202010000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Crée training_attendance (nombre de présents par créneau d\'entraînement).';
    }

    public function up(Schema $schema): void
    {
        $this->addSql(<<<'SQL'
            CREATE TABLE training_attendance (
                id INT AUTO_INCREMENT NOT NULL,
                template_id INT DEFAULT NULL,
                slot_id INT DEFAULT NULL,
                recorded_by_id INT DEFAULT NULL,
                week_starts_at DATE NOT NULL COMMENT '(DC2Type:date_immutable)',
                present_count SMALLINT UNSIGNED NOT NULL,
                approximate TINYINT(1) DEFAULT 0 NOT NULL,
                recorded_at DATETIME NOT NULL COMMENT '(DC2Type:datetime_immutable)',
                INDEX idx_training_attendance_week (week_starts_at),
                INDEX IDX_TRAINING_ATTENDANCE_TEMPLATE (template_id),
                INDEX IDX_TRAINING_ATTENDANCE_SLOT (slot_id),
                INDEX IDX_TRAINING_ATTENDANCE_BY (recorded_by_id),
                UNIQUE INDEX uniq_training_attendance_template_week (template_id, week_starts_at),
                UNIQUE INDEX uniq_training_attendance_slot (slot_id),
                PRIMARY KEY(id),
                CONSTRAINT FK_TRAINING_ATTENDANCE_TEMPLATE FOREIGN KEY (template_id) REFERENCES training_slot_template (id) ON DELETE CASCADE,
                CONSTRAINT FK_TRAINING_ATTENDANCE_SLOT FOREIGN KEY (slot_id) REFERENCES training_slot (id) ON DELETE CASCADE,
                CONSTRAINT FK_TRAINING_ATTENDANCE_BY FOREIGN KEY (recorded_by_id) REFERENCES `user` (id) ON DELETE SET NULL
            ) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB
            SQL);
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE training_attendance');
    }
}
