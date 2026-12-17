<?php

namespace App\Application\Payments;

use App\Domain\Payments\LedgerType;
use App\Domain\Payments\PaymentStatus;
use App\Models\LedgerEntry;
use App\Models\Payment;
use App\Models\WebhookEvent;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;
use Throwable;

/** Authentifie et déduplique les webhooks du prestataire avant toute transition de paiement. */
final class PaymentWebhookService
{
    /** Signature : HMAC-SHA256 du corps brut, en hexadécimal (préfixe « sha256= » toléré). */
    public function assertValidSignature(string $rawBody, ?string $header): void
    {
        $secret = (string) config('psp.webhook_secret');
        $given = strtolower((string) preg_replace('/^sha256=/i', '', (string) $header));

        $valid = $secret !== '' && $given !== ''
            && hash_equals(hash_hmac('sha256', $rawBody, $secret), $given);

        if (! $valid) {
            $this->journalRejected($rawBody);
            abort(401, 'Signature invalide.');
        }
    }

    /** @return string processed, ignored ou duplicate */
    public function process(string $rawBody, array $payload): string
    {
        $tolerance = (int) config('psp.tolerance_seconds', 300);
        if (abs(now()->timestamp - Carbon::parse($payload['occurred_at'])->timestamp) > $tolerance) {
            $this->journalRejected($rawBody);
            abort(401, 'Horodatage hors de la fenêtre autorisée.');
        }

        $eventId = $payload['event_id'];

        // un événement rejoué ne produit aucun effet : verrou Redis, puis contrainte UNIQUE en filet
        if (! Redis::set("idem:webhook:{$eventId}", 1, 'EX', 86400, 'NX')) {
            return 'duplicate';
        }

        try {
            $event = DB::transaction(fn () => WebhookEvent::create([
                'event_id' => $eventId,
                'signature_valide' => true,
                'empreinte_payload' => hash('sha256', $rawBody),
                'recu_at' => now(),
            ]));
        } catch (UniqueConstraintViolationException) {
            return 'duplicate';
        } catch (Throwable $e) {
            Redis::del("idem:webhook:{$eventId}");

            throw $e;
        }

        return DB::transaction(function () use ($payload, $event) {
            $payment = Payment::whereKey($payload['payment_id'])->lockForUpdate()->firstOrFail();
            $status = 'ignored';

            // seul un paiement en attente de fonds réagit ; tout autre état ignore l'événement
            if ($payment->etat === PaymentStatus::AttenteFonds) {
                $succeeded = $payload['event'] === 'payment_succeeded';
                $reference = $payload['provider_reference'] ?? null;

                $payment->moveTo($succeeded ? PaymentStatus::Sequestre : PaymentStatus::Echec, ['ref_prestataire' => $reference]);

                if ($succeeded) {
                    LedgerEntry::create([
                        'payment_id' => $payment->id,
                        'type' => LedgerType::Sequestre,
                        'montant_xof' => $payment->montant_xof,
                        'reference' => $reference ?? 'PSP-' . $event->event_id,
                    ]);
                }

                $status = 'processed';
            }

            $event->update(['traite_at' => now()]);

            return $status;
        });
    }

    /**
     * Notification rejetée : journalisée sous un identifiant technique, pour qu'un faux événement
     * ne « brûle » jamais l'event_id d'un vrai événement.
     */
    private function journalRejected(string $rawBody): void
    {
        WebhookEvent::create([
            'event_id' => 'invalid:' . Str::uuid(),
            'signature_valide' => false,
            'empreinte_payload' => hash('sha256', $rawBody),
            'recu_at' => now(),
        ]);
    }
}
