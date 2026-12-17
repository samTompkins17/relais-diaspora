<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Payments\DisputeService;
use App\Domain\Payments\DisputeDecision;
use App\Domain\Payments\DisputeStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreateDisputeRequest;
use App\Http\Requests\ResolveDisputeRequest;
use App\Http\Resources\DisputeDetailResource;
use App\Http\Resources\DisputeResource;
use App\Models\Dispute;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/** Gère l’ouverture, la consultation et la résolution administrative des litiges de paiement. */
class DisputeController extends Controller
{
    public function store(CreateDisputeRequest $r, Payment $payment, DisputeService $svc): JsonResponse
    {
        Gate::authorize('view', $payment);

        return response()->json(new DisputeResource($svc->open($r->user(), $payment, $r->input('reason'))), 201);
    }

    public function index(Request $r): JsonResponse
    {
        $r->validate([
            'status' => ['nullable', Rule::enum(DisputeStatus::class)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = Dispute::orderByDesc('id')
            ->when($r->input('status'), fn ($q, $s) => $q->where('etat', $s))
            ->paginate((int) $r->input('per_page', 15));

        return response()->json([
            'data' => DisputeResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function show(Dispute $dispute): JsonResponse
    {
        return response()->json(new DisputeDetailResource($dispute->load('payment')));
    }

    public function resolve(ResolveDisputeRequest $r, Dispute $dispute, DisputeService $svc): JsonResponse
    {
        $result = $svc->resolve($r->user(), $dispute, DisputeDecision::from($r->input('decision')));

        return response()->json(new DisputeResource($result));
    }
}
