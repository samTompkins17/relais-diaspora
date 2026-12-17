<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Admin\AdminService;
use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateSettingRequest;
use Illuminate\Http\JsonResponse;

/** Fournit la lecture et la mise à jour des réglages administrables. */
class AdminSettingController extends Controller
{
    public function index(AdminService $svc): JsonResponse
    {
        return response()->json(['data' => $svc->listSettings()]);
    }

    public function update(UpdateSettingRequest $r, AdminService $svc): JsonResponse
    {
        return response()->json($svc->updateSetting($r->user(), $r->input('key'), $r->input('value')));
    }
}
