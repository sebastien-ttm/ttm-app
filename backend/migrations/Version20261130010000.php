<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Bénévolat d'événement :
 *  - description de chaque pôle (« Le pôle en bref ») ;
 *  - candidature à un pôle sans choisir d'activité : la candidature porte désormais son pôle (repris de la fiche pour
 *    les candidatures existantes) et la fiche devient facultative.
 */
final class Version20261130010000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Ajoute volunteer_pole.description et volunteer_application.pole_id (fiche facultative).';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE volunteer_pole ADD description LONGTEXT DEFAULT NULL');

        $this->addSql('ALTER TABLE volunteer_application ADD pole_id INT DEFAULT NULL');
        $this->addSql('UPDATE volunteer_application a INNER JOIN volunteer_role r ON r.id = a.role_id SET a.pole_id = r.pole_id');
        $this->addSql('ALTER TABLE volunteer_application MODIFY pole_id INT NOT NULL');
        $this->addSql('ALTER TABLE volunteer_application MODIFY role_id INT DEFAULT NULL');
        $this->addSql('CREATE INDEX idx_volunteer_application_pole ON volunteer_application (pole_id)');
        $this->addSql('ALTER TABLE volunteer_application ADD CONSTRAINT fk_volunteer_application_pole FOREIGN KEY (pole_id) REFERENCES volunteer_pole (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        // Les candidatures au pôle seul n'ont pas d'équivalent dans l'ancien schéma : elles sont supprimées.
        $this->addSql('DELETE FROM volunteer_application WHERE role_id IS NULL');
        $this->addSql('ALTER TABLE volunteer_application DROP FOREIGN KEY fk_volunteer_application_pole');
        $this->addSql('DROP INDEX idx_volunteer_application_pole ON volunteer_application');
        $this->addSql('ALTER TABLE volunteer_application DROP pole_id');
        $this->addSql('ALTER TABLE volunteer_application MODIFY role_id INT NOT NULL');
        $this->addSql('ALTER TABLE volunteer_pole DROP description');
    }
}
