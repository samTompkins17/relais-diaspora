<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Moderation\ContentGuard;
use App\Application\Requests\ReviewService;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreateReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\IntervenantProfile;
use App\Models\Mission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/** Expose la création d’avis après mission et leur consultation par profil intervenant. */
class ReviewController extends Controller
{
    public function store(CreateReviewRequest $r, Mission $mission, ReviewService $svc, ContentGuard $guard): JsonResponse
    {
        Gate::authorize('owner', $mission);   // le client de la mission uniquement

        $guard->assertClean($r->user(), 'description', ['comment' => $r->input('comment')]);

        return response()->json(
            new ReviewResource($svc->create($r->user(), $mission, (int) $r->input('rating'), $r->input('comment'))),
            201,
        );
    }

    public function index(Request $r, IntervenantProfile $profile, ReviewService $svc): JsonResponse
    {
        $r->validate(['per_page' => ['nullable', 'integer', 'min:1', 'max:100']]);

        [$page, $summary] = $svc->listFor($profile->user_id, (int) $r->input('per_page', 15));

        return response()->json([
            'data' => ReviewResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
            'summary' => $summary,
        ]);
    }
}
