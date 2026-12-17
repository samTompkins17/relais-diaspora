<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Moderation\MessageService;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreateMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Message;
use App\Models\Mission;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/** Expose les messages d’une mission et transmet les nouveaux textes au filtre de modération. */
class MessageController extends Controller
{
    public function index(Mission $mission): JsonResponse
    {
        Gate::authorize('view', $mission);

        $messages = Message::with('sender')->where('mission_id', $mission->id)->orderBy('id')->get();

        return response()->json(['data' => MessageResource::collection($messages)]);
    }

    public function store(CreateMessageRequest $r, Mission $mission, MessageService $svc): JsonResponse
    {
        Gate::authorize('view', $mission);

        return response()->json(
            new MessageResource($svc->send($r->user(), $mission, $r->input('content'))),
            201,
        );
    }
}
