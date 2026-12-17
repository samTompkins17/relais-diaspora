<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Moderation\AlertService;
use App\Domain\Moderation\AlertDecision;
use App\Domain\Moderation\AlertStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\AlertDecisionRequest;
use App\Http\Resources\AlertResource;
use App\Models\Alert;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Permet aux responsables de consulter les alertes et d’enregistrer leur décision. */
class ModerationAlertController extends Controller
{
    public function index(Request $r): JsonResponse
    {
        $r->validate([
            'status' => ['nullable', Rule::enum(AlertStatus::class)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = Alert::with('detectionLog.user')
            ->when($r->input('status'), fn ($q, $s) => $q->where('statut', $s))
            ->orderByDesc('id')
            ->paginate((int) $r->input('per_page', 15));

        return response()->json([
            'data' => AlertResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function decide(AlertDecisionRequest $r, Alert $alert, AlertService $svc): JsonResponse
    {
        $result = $svc->decide($r->user(), $alert, AlertDecision::from($r->input('decision')));

        return response()->json(new AlertResource($result));
    }
}
