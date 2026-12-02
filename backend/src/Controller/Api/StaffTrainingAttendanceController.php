<?php

namespace App\Controller\Api;

use App\Entity\TrainingAttendance;
use App\Entity\User;
use App\Service\Training\TrainingAttendanceService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Nombre de personnes présentes à chaque créneau d'entraînement, saisi depuis l'espace « Staff » de l'appli (onglet
 * Entraînements › Effectifs) par les entraîneurs et encadrants : un nombre, éventuellement « approximatif », à partir
 * du début du créneau. La liste renvoie aussi, pour chaque créneau, le total calculé des adhérents de ses groupes
 * d'entraînement. Le back-office permet de corriger ces nombres (page « Créneaux de la semaine »).
 *
 * Un créneau se désigne par un jeton `occ` : « t12.2026-10-12 » (semaine type) ou « s5 » (occasionnel).
 */
#[IsGranted('ROLE_USER')]
class StaffTrainingAttendanceController extends AbstractController
{
    use StaffOnlyTrait;

    private const OCC_REQUIREMENT = '[ts]\d+(?:\.\d{4}-\d{2}-\d{2})?';

    public function __construct(
        private readonly TrainingAttendanceService $attendance,
    ) {
    }

    /** Créneaux des deux dernières semaines (commencés, non annulés), du plus récent au plus ancien. */
    #[Route('/api/staff/training-attendance', methods: ['GET'])]
    public function list(): JsonResponse
    {
        /** @var User $viewer */
        $viewer = $this->getUser();
        $this->denyUnlessStaff($viewer);

        return new JsonResponse([
            'data' => $this->attendance->recentSessions(new \DateTimeImmutable()),
            'maxCount' => TrainingAttendance::MAX_COUNT,
            'windowDays' => TrainingAttendanceService::WINDOW_DAYS,
        ]);
    }

    /** Saisit ou corrige le nombre de présents. Body : { count: int, approximate?: bool }. */
    #[Route('/api/staff/training-attendance/{occ}', methods: ['PUT'], requirements: ['occ' => self::OCC_REQUIREMENT])]
    public function set(string $occ, Request $request): JsonResponse
    {
        /** @var User $viewer */
        $viewer = $this->getUser();
        $this->denyUnlessStaff($viewer);
        $target = $this->attendance->resolve($occ);
        if ($target === null) {
            return $this->error('Créneau introuvable.', Response::HTTP_NOT_FOUND);
        }
        $now = new \DateTimeImmutable();
        $start = new \DateTimeImmutable($target['row']['date'].' '.$target['row']['startTime']);
        if ($target['row']['isCancelled']) {
            return $this->error('Ce créneau est annulé.', Response::HTTP_CONFLICT);
        }
        if ($start > $now) {
            return $this->error('Ce créneau n\'a pas encore commencé : le nombre de présents se saisit à partir de son début.', Response::HTTP_CONFLICT);
        }

        $payload = json_decode($request->getContent(), true);
        $payload = is_array($payload) ? $payload : [];
        $count = $payload['count'] ?? null;
        if (is_string($count) && preg_match('/^\d{1,4}$/', trim($count)) === 1) {
            $count = (int) trim($count);
        }
        if (!is_int($count) || $count < 0 || $count > TrainingAttendance::MAX_COUNT) {
            return $this->error(sprintf('Indiquez un nombre de présents entre 0 et %d.', TrainingAttendance::MAX_COUNT), Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $this->attendance->record($target, $count, ($payload['approximate'] ?? false) === true, $viewer);

        return new JsonResponse($this->attendance->describeTarget($target, $now));
    }

    /** Efface le nombre de présents du créneau (il redevient « non renseigné »). */
    #[Route('/api/staff/training-attendance/{occ}', methods: ['DELETE'], requirements: ['occ' => self::OCC_REQUIREMENT])]
    public function clear(string $occ): JsonResponse
    {
        /** @var User $viewer */
        $viewer = $this->getUser();
        $this->denyUnlessStaff($viewer);
        $target = $this->attendance->resolve($occ);
        if ($target === null) {
            return $this->error('Créneau introuvable.', Response::HTTP_NOT_FOUND);
        }

        $this->attendance->clear($target);

        return new JsonResponse($this->attendance->describeTarget($target, new \DateTimeImmutable()));
    }

    private function error(string $message, int $status): JsonResponse
    {
        return new JsonResponse(['error' => $message], $status);
    }
}
