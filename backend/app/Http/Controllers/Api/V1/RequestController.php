<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Moderation\ContentGuard;
use App\Application\Requests\RequestService;
use App\Domain\Requests\RequestStatus;
use App\Domain\Requests\RequestType;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreateRequestRequest;
use App\Http\Requests\UpdateRequestRequest;
use App\Http\Resources\RequestResource;
use App\Models\ServiceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

/** Expose la création et le suivi des demandes de service publiées par les clients. */
class RequestController extends Controller
{
    public function index(Request $r, RequestService $svc): JsonResponse
    {
        $r->validate([
            'type' => ['nullable', Rule::enum(RequestType::class)],
            'status' => ['nullable', Rule::enum(RequestStatus::class)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = $svc->listFor($r->user(), $r->only('type', 'status'), (int) $r->input('per_page', 15));

        return response()->json([
            'data' => RequestResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function store(CreateRequestRequest $r, RequestService $svc, ContentGuard $guard): JsonResponse
    {
        $guard->assertClean($r->user(), 'description', $r->only(['title', 'description', 'location']));

        return response()->json(new RequestResource($svc->create($r->user(), $r->validated())), 201);
    }

    public function show(ServiceRequest $serviceRequest): JsonResponse
    {
        Gate::authorize('view', $serviceRequest);

        return response()->json(new RequestResource($serviceRequest->load('items', 'milestones', 'chosenOffer')));
    }

    public function update(UpdateRequestRequest $r, ServiceRequest $serviceRequest, RequestService $svc, ContentGuard $guard): JsonResponse
    {
        Gate::authorize('manage', $serviceRequest);

        $guard->assertClean($r->user(), 'description', $r->only(['title', 'description', 'location']));

        return response()->json(new RequestResource($svc->update($serviceRequest, $r->validated())));
    }

    public function cancel(ServiceRequest $serviceRequest, RequestService $svc): JsonResponse
    {
        Gate::authorize('manage', $serviceRequest);

        return response()->json(new RequestResource($svc->cancel($serviceRequest)));
    }
}
