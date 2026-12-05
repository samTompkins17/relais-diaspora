<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\FileController;
use App\Http\Controllers\Api\V1\IntervenantController;
use App\Http\Controllers\Api\V1\ModerationIntervenantController;
use App\Http\Controllers\Api\V1\OfferController;
use App\Http\Controllers\Api\V1\RequestController;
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
    // Fichiers et vérification des intervenants
    Route::post('files', [FileController::class, 'store'])->middleware('role:intervenant');
    Route::get('files/{file}', [FileController::class, 'show']);

    Route::post('intervenants/verification-document',
        [IntervenantController::class, 'submitDocument'])->middleware('role:intervenant');

    Route::prefix('moderation')->middleware('role:responsable')->group(function () {
        Route::get('intervenants', [ModerationIntervenantController::class, 'index']);
        Route::post('intervenants/{profile}/decision', [ModerationIntervenantController::class, 'decide']);
    });

    // Demandes et offres
    Route::middleware('role:client,intervenant')->group(function () {
        Route::get('requests', [RequestController::class, 'index']);
        Route::get('requests/{serviceRequest}', [RequestController::class, 'show']);
        Route::get('requests/{serviceRequest}/offers', [OfferController::class, 'index']);
    });

    Route::middleware('role:client')->group(function () {
        Route::post('requests', [RequestController::class, 'store']);
        Route::patch('requests/{serviceRequest}', [RequestController::class, 'update']);
        Route::post('requests/{serviceRequest}/cancel', [RequestController::class, 'cancel']);
        Route::post('offers/{offer}/accept', [OfferController::class, 'accept']);
    });

    Route::post('requests/{serviceRequest}/offers', [OfferController::class, 'store'])
        ->middleware('role:intervenant');
});
