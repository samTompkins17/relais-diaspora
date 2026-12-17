<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Application\Identity\VerificationService;
use App\Http\Requests\IntervenantDecisionRequest;
use App\Http\Resources\IntervenantProfileResource;
use Illuminate\Http\JsonResponse;
use App\Models\IntervenantProfile ;

/** Expose aux responsables les dossiers de vérification des intervenants à traiter. */
class ModerationIntervenantController extends Controller
{
    public function index(Request $r): JsonResponse
    {
        $r->validate([
            'status' => ['nullable', 'in:en_attente,valide,rejete'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = IntervenantProfile::with('user')
            ->when($r->status, fn ($q, $s) => $q->where('statut', $s))
            ->orderBy('created_at')
            ->paginate((int) $r->input('per_page', 15));

        return response()->json([
            'data' => IntervenantProfileResource::collection($page->items()),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(),
                    'per_page' => $page->perPage(), 'total' => $page->total()],
        ]);
    }

    public function decide(IntervenantDecisionRequest $r, IntervenantProfile $profile,
                        VerificationService $svc): JsonResponse
    {
        $result = $svc->decide($r->user(), $profile, $r->decision, $r->reason);
        return response()->json(new IntervenantProfileResource($result));
    }
}
