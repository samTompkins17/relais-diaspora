<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Missions\MissionService;
use App\Domain\Missions\MissionStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\MissionResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Fournit aux responsables la liste des missions pour leur suivi de modération. */
class ModerationMissionController extends Controller
{
    public function index(Request $r, MissionService $svc): JsonResponse
    {
        $r->validate([
            'status' => ['nullable', Rule::enum(MissionStatus::class)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = $svc->listAll($r->input('status'), (int) $r->input('per_page', 15));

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
}
