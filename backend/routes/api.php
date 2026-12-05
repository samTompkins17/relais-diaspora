<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\FileController;
use App\Http\Controllers\Api\V1\IntervenantController;
use App\Http\Controllers\Api\V1\ModerationIntervenantController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::middleware('throttle:auth')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
        Route::post('verify-otp', [AuthController::class, 'verifyOtp']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('files', [FileController::class, 'store'])->middleware('role:intervenant');
    Route::get('files/{file}', [FileController::class, 'show']);

    Route::post('intervenants/verification-document',
        [IntervenantController::class, 'submitDocument'])->middleware('role:intervenant');

    Route::prefix('moderation')->middleware('role:responsable')->group(function () {
        Route::get('intervenants', [ModerationIntervenantController::class, 'index']);
        Route::post('intervenants/{profile}/decision', [ModerationIntervenantController::class, 'decide']);
    });
});