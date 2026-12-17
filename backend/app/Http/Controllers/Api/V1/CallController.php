<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Calls\CallTokenService;
use App\Http\Controllers\Controller;
use App\Models\Mission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/** Fournit un jeton d’accès à l’appel associé à une mission. */
class CallController extends Controller
{
    public function token(Request $request, Mission $mission, CallTokenService $svc): JsonResponse
    {
        Gate::authorize('view', $mission);   // seuls le client et l'intervenant de la mission

        return response()->json($svc->issue($request->user(), $mission));
    }
}
