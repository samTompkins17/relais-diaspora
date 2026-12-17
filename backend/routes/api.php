<?php

use App\Http\Controllers\Api\V1\AdminAuditLogController;
use App\Http\Controllers\Api\V1\AdminSettingController;
use App\Http\Controllers\Api\V1\AdminUserController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CallController;
use App\Http\Controllers\Api\V1\DisputeController;
use App\Http\Controllers\Api\V1\FileController;
use App\Http\Controllers\Api\V1\IntervenantController;
use App\Http\Controllers\Api\V1\MessageController;
use App\Http\Controllers\Api\V1\MissionController;
use App\Http\Controllers\Api\V1\ModerationAlertController;
use App\Http\Controllers\Api\V1\ModerationIntervenantController;
use App\Http\Controllers\Api\V1\ModerationMissionController;
use App\Http\Controllers\Api\V1\OfferController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\RequestController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Controllers\Api\V1\WebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::middleware('throttle:auth')->group(function () {
        Route::post('register', [AuthController::class, 'register']);
        Route::post('login', [AuthController::class, 'login']);
        Route::post('resend-otp', [AuthController::class, 'resendOtp']);
        Route::post('verify-otp', [AuthController::class, 'verifyOtp']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
    });
});

// Notification serveur à serveur du prestataire simulé : pas de jeton, la signature fait foi.
Route::post('webhooks/psp', WebhookController::class)->middleware('throttle:120,1,psp');

// Fichiers et vérification des intervenants : accessibles avant activation du compte
// (dépôt de la pièce d'identité, suivi du dossier de vérification).
Route::middleware('auth:sanctum')->group(function () {
    Route::post('files', [FileController::class, 'store'])->middleware('role:intervenant');
    Route::get('files/{file}', [FileController::class, 'show']);

    Route::post('intervenants/verification-document',
        [IntervenantController::class, 'submitDocument'])->middleware('role:intervenant');
    Route::get('intervenants/me',
        [IntervenantController::class, 'me'])->middleware('role:intervenant');
});

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    // Avis sur un intervenant : consultables par tout utilisateur connecté
    Route::get('intervenants/{profile}/reviews', [ReviewController::class, 'index']);

    // Administration (administrateur)
    Route::prefix('admin')->middleware('role:administrateur')->group(function () {
        Route::get('users', [AdminUserController::class, 'index']);
        Route::patch('users/{user}', [AdminUserController::class, 'update']);
        Route::get('settings', [AdminSettingController::class, 'index']);
        Route::patch('settings', [AdminSettingController::class, 'update']);
        Route::get('audit-logs', [AdminAuditLogController::class, 'index']);
    });

    // Modération (responsable)
    Route::prefix('moderation')->middleware('role:responsable')->group(function () {
        Route::get('intervenants', [ModerationIntervenantController::class, 'index']);
        Route::post('intervenants/{profile}/decision', [ModerationIntervenantController::class, 'decide']);
        Route::get('missions', [ModerationMissionController::class, 'index']);
        Route::get('alerts', [ModerationAlertController::class, 'index']);
        Route::post('alerts/{alert}/decision', [ModerationAlertController::class, 'decide']);
    });

    // Litiges (responsable)
    Route::middleware('role:responsable')->group(function () {
        Route::get('disputes', [DisputeController::class, 'index']);
        Route::get('disputes/{dispute}', [DisputeController::class, 'show']);
        Route::post('disputes/{dispute}/resolve', [DisputeController::class, 'resolve']);
    });

    // Demandes, offres, missions, chat, appels, paiements : client et intervenant
    Route::middleware('role:client,intervenant')->group(function () {
        Route::get('requests', [RequestController::class, 'index']);
        Route::get('requests/{serviceRequest}', [RequestController::class, 'show']);
        Route::get('requests/{serviceRequest}/offers', [OfferController::class, 'index']);

        Route::get('missions', [MissionController::class, 'index']);
        Route::get('missions/{mission}', [MissionController::class, 'show']);

        Route::get('missions/{mission}/messages', [MessageController::class, 'index']);
        Route::post('missions/{mission}/messages', [MessageController::class, 'store'])
            ->middleware('throttle:30,1,chat');

        Route::post('missions/{mission}/call-token', [CallController::class, 'token'])
            ->middleware('throttle:10,1,call');

        Route::get('payments/{payment}', [PaymentController::class, 'show']);
        Route::get('payments/{payment}/receipt', [PaymentController::class, 'receipt']);
        Route::post('payments/{payment}/disputes', [DisputeController::class, 'store']);
    });

    Route::middleware('role:client')->group(function () {
        Route::post('missions/{mission}/reviews', [ReviewController::class, 'store']);
        Route::post('requests', [RequestController::class, 'store']);
        Route::patch('requests/{serviceRequest}', [RequestController::class, 'update']);
        Route::post('requests/{serviceRequest}/cancel', [RequestController::class, 'cancel']);
        Route::post('offers/{offer}/accept', [OfferController::class, 'accept']);
        Route::post('missions/{mission}/delivery-code/regenerate', [MissionController::class, 'regenerateCode']);
        Route::post('missions/{mission}/cancel', [MissionController::class, 'cancel']);

        Route::post('payments', [PaymentController::class, 'store'])->middleware('throttle:20,1,payments');
        Route::post('payments/{payment}/verify-otp', [PaymentController::class, 'verifyOtp'])
            ->middleware('throttle:20,1,payments');
        Route::post('payments/{payment}/resend-otp', [PaymentController::class, 'resendOtp'])
            ->middleware('throttle:20,1,payments');
        Route::post('payments/{payment}/confirm-client', [PaymentController::class, 'confirmClient']);
    });

    Route::middleware('role:intervenant')->group(function () {
        Route::post('requests/{serviceRequest}/offers', [OfferController::class, 'store']);
        Route::post('missions/{mission}/steps', [MissionController::class, 'storeStep']);
        Route::post('missions/{mission}/deliver', [MissionController::class, 'deliver']);
        Route::post('payments/{payment}/confirm-intervenant', [PaymentController::class, 'confirmIntervenant']);
    });
});
