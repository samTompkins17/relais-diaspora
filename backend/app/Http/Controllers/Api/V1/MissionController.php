<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Missions\MissionService;
use App\Application\Moderation\ContentGuard;
use App\Domain\Missions\MissionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreateMissionStepRequest;
use App\Http\Requests\DeliverMissionRequest;
use App\Http\Resources\MissionDetailResource;
use App\Http\Resources\MissionResource;
use App\Http\Resources\MissionStepResource;
use App\Models\Mission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/** Expose le suivi des missions, leurs étapes et la validation par code de remise. */
class MissionController extends Controller
{
    public function index(Request $r, MissionService $svc): JsonResponse
    {
        $r->validate([
            'status' => ['nullable', Rule::enum(MissionStatus::class)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = $svc->listFor($r->user(), $r->input('status'), (int) $r->input('per_page', 15));

        return response()->json([
            'data' => MissionResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function show(Mission $mission): JsonResponse
    {
        Gate::authorize('view', $mission);

        return response()->json(new MissionDetailResource(
            $mission->load('steps', 'serviceRequest.client', 'offer.intervenant'),
        ));
    }

    public function storeStep(CreateMissionStepRequest $r, Mission $mission, MissionService $svc, ContentGuard $guard): JsonResponse
    {
        Gate::authorize('work', $mission);

        $step = $svc->declareStep(
            $r->user(), $mission, $r->input('step'), $r->input('note'),
            $r->filled('file_id') ? (int) $r->input('file_id') : null,
            $guard,
        );

        return response()->json(new MissionStepResource($step), 201);
    }

    public function deliver(DeliverMissionRequest $r, Mission $mission, MissionService $svc): JsonResponse
    {
        Gate::authorize('work', $mission);

        return response()->json(new MissionResource($svc->deliver($r->user(), $mission, $r->input('delivery_code'))));
    }

    public function regenerateCode(Mission $mission, MissionService $svc): JsonResponse
    {
        Gate::authorize('owner', $mission);

        return response()->json(['delivery_code' => $svc->regenerateCode($mission)]);
    }

    public function cancel(Request $r, Mission $mission, MissionService $svc): JsonResponse
    {
        Gate::authorize('owner', $mission);

        return response()->json(new MissionResource($svc->cancel($r->user(), $mission)));
    }
}
