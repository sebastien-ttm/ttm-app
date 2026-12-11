<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Les sorties vélo sont cochées « Groupes d'entraînement » par défaut : rattrape les créneaux existants (semaine type
 * et créneaux occasionnels hors stage). Ne fait que cocher ; les créneaux des autres sports ne sont pas touchés.
 */
final class Version20261211020000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Coche groups_enabled sur les créneaux vélo existants (semaine type et occasionnels hors stage).';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("UPDATE training_slot_template SET groups_enabled = 1 WHERE sport = 'velo'");
        $this->addSql("UPDATE training_slot SET groups_enabled = 1 WHERE sport = 'velo' AND template_id IS NULL AND stage_id IS NULL");
    }

    public function down(Schema $schema): void
    {
        // Irréversible sans perdre les cases cochées à la main : rien à défaire.
    }
}
