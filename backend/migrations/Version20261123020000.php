<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Bénévolat d'événement : testeurs d'une campagne, qui la voient dans l'appli avant sa publication (aperçu).
 */
final class Version20261123020000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Crée volunteer_campaign_previewer (testeurs d\'une campagne de bénévolat non publiée).';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('
            CREATE TABLE volunteer_campaign_previewer (
                campaign_id INT NOT NULL,
                user_id INT NOT NULL,
                INDEX idx_volunteer_campaign_previewer_user (user_id),
                PRIMARY KEY(campaign_id, user_id),
                CONSTRAINT fk_volunteer_campaign_previewer_campaign FOREIGN KEY (campaign_id) REFERENCES volunteer_campaign (id) ON DELETE CASCADE,
                CONSTRAINT fk_volunteer_campaign_previewer_user FOREIGN KEY (user_id) REFERENCES `user` (id) ON DELETE CASCADE
            ) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci` ENGINE = InnoDB
        ');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE volunteer_campaign_previewer');
    }
}
