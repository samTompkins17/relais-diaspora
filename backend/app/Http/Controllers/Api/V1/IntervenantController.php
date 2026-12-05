<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Application\Identity\VerificationService;
use App\Http\Requests\SubmitVerificationDocumentRequest;
use App\Http\Resources\IntervenantProfileResource;
use Illuminate\Http\JsonResponse;
use App\Domain\Identity\SpecialtyType;

class IntervenantController extends Controller
{
    
    public function submitDocument(SubmitVerificationDocumentRequest $r, VerificationService $svc): JsonResponse
    {
        $profile = $svc->submit($r->user(), SpecialtyType::from($r->specialty_type), (int) $r->file_id);
        return response()->json(new IntervenantProfileResource($profile));
    }
}
