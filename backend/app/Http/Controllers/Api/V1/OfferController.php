<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Requests\OfferService;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreateOfferRequest;
use App\Http\Resources\MissionResource;
use App\Http\Resources\OfferResource;
use App\Models\Offer;
use App\Models\ServiceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/** Permet de proposer, consulter et accepter les offres liées à une demande. */
class OfferController extends Controller
{
    public function index(Request $r, ServiceRequest $serviceRequest, OfferService $svc): JsonResponse
    {
        Gate::authorize('view', $serviceRequest);

        return response()->json([
            'data' => OfferResource::collection($svc->listFor($r->user(), $serviceRequest)),
        ]);
    }

    public function store(CreateOfferRequest $r, ServiceRequest $serviceRequest, OfferService $svc): JsonResponse
    {
        return response()->json(
            new OfferResource($svc->create($r->user(), $serviceRequest, $r->validated())),
            201,
        );
    }

    public function accept(Offer $offer, OfferService $svc): JsonResponse
    {
        Gate::authorize('manage', $offer->serviceRequest);

        [$mission, $code] = $svc->accept($offer);

        return response()->json([
            'mission' => new MissionResource($mission),
            'delivery_code' => $code,
        ], 201);
    }
}
