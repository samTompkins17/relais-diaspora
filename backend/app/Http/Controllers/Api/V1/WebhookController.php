<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Payments\PaymentWebhookService;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Vérifie le webhook brut du prestataire avant de transmettre son événement au service de paiement. */
class WebhookController extends Controller
{
    public function __invoke(Request $request, PaymentWebhookService $svc): JsonResponse
    {
        $raw = $request->getContent();

        // la signature d'abord : tant qu'elle n'est pas prouvée, rien du contenu n'est digne de confiance
        $svc->assertValidSignature($raw, $request->header('X-Webhook-Signature'));

        $payload = $request->validate([
            'event_id' => ['required', 'string', 'max:128'],
            'payment_id' => ['required', 'integer', 'exists:payments,id'],
            'event' => ['required', 'in:payment_succeeded,payment_failed'],
            'provider_reference' => ['nullable', 'string', 'max:100'],
            'occurred_at' => ['required', 'date'],
        ]);

        return response()->json(['status' => $svc->process($raw, $payload)]);
    }
}
