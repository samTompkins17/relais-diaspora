<?php

use App\Models\LedgerEntry;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\Payment;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Client, intervenant, mission (offre de 25 000 FCFA) et, si demandé, un paiement dans l'état voulu.
 *
 * @return array{0: User, 1: User, 2: Mission, 3: Payment|null}
 */
function payFixture(string $mission = 'attribuee', ?string $payment = null): array
{
    $client = User::factory()->create();
    $inter = User::factory()->intervenant()->create(['statut' => 'actif']);

    $req = ServiceRequest::create(['client_id' => $client->id, 'type' => 'course', 'titre' => 'Provisions',
        'description' => 'Courses du mois', 'lieu' => 'Lomé', 'delai_at' => now()->addDays(3),
        'budget_max_xof' => 30000, 'statut' => 'attribuee']);
    $offer = Offer::create(['request_id' => $req->id, 'intervenant_id' => $inter->id,
        'prix_xof' => 25000, 'delai_h' => 24, 'statut' => 'retenue']);
    $req->update(['offre_choisie_id' => $offer->id]);
    $m = Mission::create(['request_id' => $req->id, 'offer_id' => $offer->id,
        'statut' => $mission, 'code_remise_hash' => Hash::make('123456')]);

    $p = null;
    if ($payment !== null) {
        $p = Payment::create(['mission_id' => $m->id, 'montant_xof' => 25000, 'etat' => $payment,
            'cle_idempotence' => 'k-' . Str::uuid()]);

        if (in_array($payment, ['sequestre', 'versement_envoye', 'attente_confirmation', 'cloture', 'litige'], true)) {
            LedgerEntry::create(['payment_id' => $p->id, 'type' => 'sequestre', 'montant_xof' => 25000, 'reference' => 'PSP-TEST']);
        }
    }

    return [$client, $inter, $m, $p];
}

function webhookPayload(int $paymentId, string $event = 'payment_succeeded', array $override = []): array
{
    return array_merge([
        'event_id' => (string) Str::uuid(),
        'payment_id' => $paymentId,
        'event' => $event,
        'provider_reference' => 'PSP-TEST',
        'occurred_at' => now()->toIso8601String(),
    ], $override);
}

/** Envoie un webhook ; signé avec le secret de test, sauf si une signature est imposée. */
function postWebhook($test, array $payload, ?string $signature = null)
{
    $raw = json_encode($payload);
    $signature ??= 'sha256=' . hash_hmac('sha256', $raw, 'secret-de-test');

    return $test->call('POST', '/api/v1/webhooks/psp', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_ACCEPT' => 'application/json',
        'HTTP_X_WEBHOOK_SIGNATURE' => $signature,
    ], $raw);
}
