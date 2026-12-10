<?php

namespace App\Application\Payments;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/** Prestataire de paiement simulé : envoie des webhooks signés (HMAC-SHA256) à l'API. */
final class PspSimulator
{
    public function send(int $paymentId, string $event, ?string $eventId = null): void
    {
        $body = json_encode([
            'event_id' => $eventId ?? (string) Str::uuid(),
            'payment_id' => $paymentId,
            'event' => $event,
            'provider_reference' => 'PSP-' . Str::upper(Str::random(10)),
            'occurred_at' => now()->toIso8601String(),
        ], JSON_THROW_ON_ERROR);

        $signature = hash_hmac('sha256', $body, (string) config('psp.webhook_secret'));

        Http::withHeaders(['Content-Type' => 'application/json', 'X-Webhook-Signature' => 'sha256=' . $signature])
            ->send('POST', (string) config('psp.webhook_url'), ['body' => $body])
            ->throw();
    }

    public function payoutReference(): string
    {
        return 'PSP-OUT-' . Str::upper(Str::random(10));
    }

    public function refundReference(): string
    {
        return 'PSP-REF-' . Str::upper(Str::random(10));
    }
}
