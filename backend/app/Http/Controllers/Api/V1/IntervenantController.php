<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Application\Identity\VerificationService;
use App\Http\Requests\SubmitVerificationDocumentRequest;
use App\Http\Resources\IntervenantProfileResource;
use App\Models\IntervenantProfile;
use Illuminate\Http\JsonResponse;
use App\Domain\Identity\SpecialtyType;

/** Reçoit les pièces justificatives nécessaires à la vérification d’un intervenant. */
class IntervenantController extends Controller
{
    /** Profil de vérification de l'intervenant connecté (null si aucun dossier). */
    public function me(Request $r): JsonResponse
    {
        $profile = IntervenantProfile::where('user_id', $r->user()->id)->with('user')->first();

        return response()->json($profile ? new IntervenantProfileResource($profile) : null);
    }

    public function submitDocument(SubmitVerificationDocumentRequest $r, VerificationService $svc): JsonResponse
    {
        $profile = $svc->submit($r->user(), SpecialtyType::from($r->specialty_type), (int) $r->file_id);
        return response()->json(new IntervenantProfileResource($profile));
    }
}
