<?php

namespace App\Controller\Admin;

use App\Entity\TrainingGroup;
use App\Entity\User;
use App\Enum\Sport;
use EasyCorp\Bundle\EasyAdminBundle\Config\Action;
use EasyCorp\Bundle\EasyAdminBundle\Config\Actions;
use EasyCorp\Bundle\EasyAdminBundle\Config\Crud;
use EasyCorp\Bundle\EasyAdminBundle\Config\Filters;
use EasyCorp\Bundle\EasyAdminBundle\Controller\AbstractCrudController;
use EasyCorp\Bundle\EasyAdminBundle\Field\DateTimeField;
use EasyCorp\Bundle\EasyAdminBundle\Field\IdField;
use EasyCorp\Bundle\EasyAdminBundle\Field\IntegerField;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextareaField;
use EasyCorp\Bundle\EasyAdminBundle\Field\TextField;
use EasyCorp\Bundle\EasyAdminBundle\Filter\ChoiceFilter;
use EasyCorp\Bundle\EasyAdminBundle\Filter\DateTimeFilter;
use EasyCorp\Bundle\EasyAdminBundle\Filter\EntityFilter;

/**
 * Historique des groupes d'entraînement, en lecture seule : les groupes se créent et se composent dans l'appli (espace
 * Staff, par les encadrants) ; ils disparaissent de l'appli à la fin de la séance mais restent enregistrés ici, avec leur
 * composition (encadrants et adhérents) telle qu'elle était à la fin. Ni création, ni modification, ni suppression : c'est
 * une trace. Retrouver « dans quel groupe était tel adhérent » : filtre « Adhérent ».
 */
class TrainingGroupCrudController extends AbstractCrudController
{
    public static function getEntityFqcn(): string
    {
        return TrainingGroup::class;
    }

    public function configureCrud(Crud $crud): Crud
    {
        return $crud
            ->setEntityLabelInSingular('Groupe d\'entraînement')
            ->setEntityLabelInPlural('Groupes d\'entraînement')
            ->setEntityPermission('ROLE_ENTRAINEUR')
            ->setDefaultSort(['sessionStartsAt' => 'DESC'])
            ->setSearchFields(['name', 'sessionTitle', 'info'])
            ->setPaginatorPageSize(30);
    }

    public function configureActions(Actions $actions): Actions
    {
        return $actions
            ->add(Crud::PAGE_INDEX, Action::DETAIL)
            ->disable(Action::NEW, Action::EDIT, Action::DELETE, Action::BATCH_DELETE);
    }

    public function configureFilters(Filters $filters): Filters
    {
        return $filters
            ->add(DateTimeFilter::new('sessionStartsAt', 'Date de la séance'))
            ->add(ChoiceFilter::new('sport', 'Sport')->setChoices(Sport::choices()))
            ->add(EntityFilter::new('coaches', 'Encadrant'))
            ->add(EntityFilter::new('members', 'Adhérent'));
    }

    public function configureFields(string $pageName): iterable
    {
        yield IdField::new('id', 'N°')->onlyOnDetail();
        yield DateTimeField::new('sessionStartsAt', 'Séance du')
            ->setFormat('d MMM yyyy HH:mm');
        yield TextField::new('sessionTitle', 'Séance');
        yield TextField::new('displayName', 'Groupe')
            ->setSortable(false);
        yield TextField::new('sportLabel', 'Sport')
            ->setSortable(false);
        yield IntegerField::new('paceLevel', 'Allure (1 à 5)');
        yield TextField::new('speed', 'Vitesse')
            ->onlyOnDetail();

        // Liste : une ligne par groupe. Détail : la composition complète.
        yield TextField::new('coachesNames', 'Encadrants')
            ->setSortable(false)
            ->onlyOnIndex();
        yield TextField::new('membersCount', 'Adhérents')
            ->setSortable(false)
            ->onlyOnIndex()
            ->formatValue(static fn ($value, TrainingGroup $group) => $group->getCapacity() !== null
                ? sprintf('%d / %d', $group->getMembersCount(), $group->getCapacity())
                : (string) $group->getMembersCount());
        yield TextField::new('statusLabel', 'Statut')
            ->setSortable(false)
            ->renderAsHtml()
            ->formatValue(static fn ($value, TrainingGroup $group) => sprintf(
                '<span class="badge badge-%s">%s</span>',
                match (true) {
                    $group->getClosedAt() !== null => 'warning',
                    $group->isActive() => 'success',
                    default => 'secondary',
                },
                htmlspecialchars($group->getStatusLabel(), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            ));

        yield TextField::new('coachesNames', 'Encadrants')
            ->setSortable(false)
            ->onlyOnDetail()
            ->renderAsHtml()
            ->formatValue(static fn ($value, TrainingGroup $group) => self::userList($group->sortedCoaches()));
        yield TextField::new('membersNames', 'Adhérents')
            ->setSortable(false)
            ->onlyOnDetail()
            ->renderAsHtml()
            ->formatValue(static fn ($value, TrainingGroup $group) => self::userList($group->sortedMembers()));
        yield IntegerField::new('capacity', 'Places')
            ->onlyOnDetail();
        yield TextareaField::new('info', 'Informations du groupe')
            ->onlyOnDetail();
        yield TextField::new('createdByName', 'Créé par')
            ->setSortable(false)
            ->onlyOnDetail();
        yield DateTimeField::new('createdAt', 'Créé le')
            ->setFormat('d MMM yyyy HH:mm')
            ->onlyOnDetail();
        yield DateTimeField::new('expiresAt', 'Actif jusqu\'au')
            ->setFormat('d MMM yyyy HH:mm')
            ->onlyOnDetail();
        yield DateTimeField::new('closedAt', 'Supprimé par un encadrant le')
            ->setFormat('d MMM yyyy HH:mm')
            ->onlyOnDetail();
    }

    /**
     * Liste à puces de noms (échappés). Les groupes sont conservés avec la composition qu'ils avaient : un adhérent retiré
     * du groupe avant la fin n'y figure plus.
     *
     * @param list<User> $users
     */
    private static function userList(array $users): string
    {
        if ($users === []) {
            return '<em>Aucun</em>';
        }
        $items = array_map(
            static fn (User $user) => '<li>'.htmlspecialchars($user->getFullName(), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8').'</li>',
            $users,
        );

        return '<ul style="margin:0;padding-left:1.2em">'.implode('', $items).'</ul>';
    }
}
