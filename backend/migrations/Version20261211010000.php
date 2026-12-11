<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Groupes d'entraînement sur les créneaux OCCASIONNELS : jusqu'ici seuls les créneaux de la semaine type cochés
 * « Groupes d'entraînement » (training_slot_template.groups_enabled) pouvaient accueillir un groupe. Un créneau
 * occasionnel (sortie vélo exceptionnelle…) porte maintenant son propre réglage. Décoché par défaut.
 */
final class Version20261211010000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Ajoute groups_enabled (décoché) à training_slot, pour les créneaux occasionnels.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE training_slot ADD groups_enabled TINYINT(1) DEFAULT 0 NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE training_slot DROP groups_enabled');
    }
}
