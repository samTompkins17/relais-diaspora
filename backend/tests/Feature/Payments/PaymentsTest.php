<?php

require_once __DIR__ . '/../../Support/PaymentFixtures.php';

use App\Jobs\SimulatePspWebhook;
use App\Models\LedgerEntry;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('initie un paiement au montant de l’offre, de façon idempotente', function () {
    [$client, $inter, $mission] = payFixture();
    $key = 'idem-' . Str::uuid();
    Sanctum::actingAs($client);

    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id], ['Idempotency-Key' => $key])
        ->assertCreated()
        ->assertJsonPath('status', 'initie')
        ->assertJsonPath('amount', 25000)
        ->assertJsonPath('currency', 'XOF');

    // double clic : même clé, même paiement, aucun doublon
    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id], ['Idempotency-Key' => $key])->assertOk();
    expect(Payment::count())->toBe(1);

    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id])->assertUnprocessable();   // clé absente
    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id, 'milestone_id' => 1],
        ['Idempotency-Key' => 'jalon-' . Str::uuid()])->assertUnprocessable();                      // jalon : module S
    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'autre-' . Str::uuid()])->assertStatus(409);                          // déjà un paiement

    Sanctum::actingAs(User::factory()->create());   // un autre client
    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'etranger-' . Str::uuid()])->assertForbidden();

    Sanctum::actingAs($inter);
    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'inter-' . Str::uuid()])->assertForbidden();
});

it('crée un nouveau paiement après un échec, sans rouvrir l’ancien', function () {
    [$client, , $mission, $echec] = payFixture('attribuee', 'echec');
    Sanctum::actingAs($client);

    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'retry-' . Str::uuid()])->assertCreated();

    expect(Payment::count())->toBe(2)->and($echec->fresh()->etat->value)->toBe('echec');
});

it('exige que la mission soit encore attribuée pour payer', function () {
    [$client, , $mission] = payFixture('en_cours');
    Sanctum::actingAs($client);

    $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'tard-' . Str::uuid()])->assertStatus(409);
});

it('valide l’OTP puis attend la confirmation du prestataire', function () {
    Queue::fake();
    [$client, , $mission] = payFixture();
    Sanctum::actingAs($client);

    $id = $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'otp-' . Str::uuid()])->assertCreated()->json('id');

    $this->postJson("/api/v1/payments/{$id}/verify-otp", ['otp_code' => '000000'])->assertUnprocessable();
    $this->postJson("/api/v1/payments/{$id}/verify-otp", ['otp_code' => '123456'])
        ->assertOk()
        ->assertJsonPath('status', 'attente_fonds');

    Queue::assertPushed(SimulatePspWebhook::class);

    $this->postJson("/api/v1/payments/{$id}/verify-otp", ['otp_code' => '123456'])->assertStatus(409);
});

it('renvoie un OTP de paiement après le délai et invalide le précédent', function () {
    Queue::fake();
    [$client, , $mission] = payFixture();
    Sanctum::actingAs($client);

    $id = $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'resend-' . Str::uuid()])->assertCreated()->json('id');
    $resendKey = "otp:resend:{$client->id}:payment:{$id}";

    $this->postJson("/api/v1/payments/{$id}/resend-otp")
        ->assertStatus(429);

    Redis::del($resendKey);
    Redis::del("otp:{$client->id}:payment:{$id}"); // challenge OTP expiré, mais paiement toujours initialisé
    $this->postJson("/api/v1/payments/{$id}/resend-otp")
        ->assertStatus(202)
        ->assertJsonStructure(['expires_at']);

    $this->postJson("/api/v1/payments/{$id}/verify-otp", ['otp_code' => '123456'])
        ->assertOk()
        ->assertJsonPath('status', 'attente_fonds');
});

it('bloque l’OTP après 5 tentatives', function () {
    [$client, , $mission] = payFixture();
    Sanctum::actingAs($client);

    $id = $this->postJson('/api/v1/payments', ['mission_id' => $mission->id],
        ['Idempotency-Key' => 'lock-' . Str::uuid()])->assertCreated()->json('id');

    foreach (range(1, 5) as $i) {
        $this->postJson("/api/v1/payments/{$id}/verify-otp", ['otp_code' => '000000'])->assertUnprocessable();
    }

    $this->postJson("/api/v1/payments/{$id}/verify-otp", ['otp_code' => '123456'])->assertStatus(429);
});

it('verse après la confirmation du client, clôture après celle de l’intervenant', function () {
    [$client, $inter, $mission, $payment] = payFixture('livree', 'sequestre');
    $base = "/api/v1/payments/{$payment->id}";

    Sanctum::actingAs($inter);
    $this->postJson("{$base}/confirm-client")->assertForbidden();

    Sanctum::actingAs($client);
    $res = $this->postJson("{$base}/confirm-client")->assertOk()->assertJsonPath('status', 'attente_confirmation');
    expect($res->json('confirmed_client_at'))->not->toBeNull()
        ->and($res->json('confirmation_deadline_at'))->not->toBeNull()
        ->and($mission->fresh()->statut->value)->toBe('confirmee')
        ->and(LedgerEntry::where('payment_id', $payment->id)->where('type', 'sortie_intervenant')->exists())->toBeTrue();

    $this->getJson("{$base}/receipt")->assertStatus(409);   // pas encore clôturé

    Sanctum::actingAs($inter);
    $this->postJson("{$base}/confirm-intervenant")->assertOk()->assertJsonPath('status', 'cloture');
    expect($mission->fresh()->cloturee_at)->not->toBeNull()
        ->and($mission->serviceRequest->fresh()->statut->value)->toBe('terminee');

    $this->getJson("{$base}/receipt")
        ->assertOk()
        ->assertJsonStructure(['payment', 'ledger_entries', 'issued_at', 'reference'])
        ->assertJsonCount(2, 'ledger_entries');
});

it('refuse de verser tant que la mission n’est pas livrée ou le paiement séquestré', function () {
    [$client, $inter, , $payment] = payFixture('en_route', 'sequestre');
    Sanctum::actingAs($client);
    $this->postJson("/api/v1/payments/{$payment->id}/confirm-client")->assertStatus(409);

    // clôture impossible sans versement : le paiement reste séquestré
    Sanctum::actingAs($inter);
    $this->postJson("/api/v1/payments/{$payment->id}/confirm-intervenant")->assertStatus(409);
    expect($payment->fresh()->etat->value)->toBe('sequestre');
});

it('n’ouvre un paiement qu’à ses participants', function () {
    [$client, , , $payment] = payFixture('livree', 'sequestre');

    Sanctum::actingAs($client);
    $this->getJson("/api/v1/payments/{$payment->id}")->assertOk()->assertJsonPath('amount', 25000);

    Sanctum::actingAs(User::factory()->create());
    $this->getJson("/api/v1/payments/{$payment->id}")->assertForbidden();
});

it('affiche le paiement dans le détail de la mission', function () {
    [$client, , $mission, $payment] = payFixture('livree', 'sequestre');

    Sanctum::actingAs($client);
    $this->getJson("/api/v1/missions/{$mission->id}")->assertOk()->assertJsonPath('payment.id', $payment->id);
});

it('refuse toute modification du journal d’écritures', function () {
    [, , , $payment] = payFixture('livree', 'sequestre');

    expect(fn () => DB::table('ledger_entries')->where('payment_id', $payment->id)->update(['montant_xof' => 1]))
        ->toThrow(QueryException::class);
});
