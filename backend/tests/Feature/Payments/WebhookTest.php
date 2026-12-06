<?php

require_once __DIR__ . '/../../Support/PaymentFixtures.php';

use App\Models\LedgerEntry;
use App\Models\WebhookEvent;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(fn () => config(['psp.webhook_secret' => 'secret-de-test']));

it('séquestre le paiement sur payment_succeeded et ignore le rejeu', function () {
    [, , , $payment] = payFixture('attribuee', 'attente_fonds');
    $payload = webhookPayload($payment->id);

    postWebhook($this, $payload)->assertOk()->assertJsonPath('status', 'processed');
    expect($payment->fresh()->etat->value)->toBe('sequestre')
        ->and($payment->fresh()->ref_prestataire)->toBe('PSP-TEST')
        ->and(LedgerEntry::where('payment_id', $payment->id)->where('type', 'sequestre')->count())->toBe(1);

    // même événement rejoué : aucun effet de plus
    postWebhook($this, $payload)->assertOk()->assertJsonPath('status', 'duplicate');
    expect(LedgerEntry::count())->toBe(1)->and(WebhookEvent::count())->toBe(1);
});

it('passe le paiement à echec sur payment_failed et ne le rouvre jamais', function () {
    [, , , $payment] = payFixture('attribuee', 'attente_fonds');

    postWebhook($this, webhookPayload($payment->id, 'payment_failed'))->assertOk()->assertJsonPath('status', 'processed');
    expect($payment->fresh()->etat->value)->toBe('echec');

    postWebhook($this, webhookPayload($payment->id, 'payment_succeeded'))->assertOk()->assertJsonPath('status', 'ignored');
    expect($payment->fresh()->etat->value)->toBe('echec')->and(LedgerEntry::count())->toBe(0);
});

it('rejette une signature absente ou invalide et la journalise sans brûler l’event_id', function () {
    [, , , $payment] = payFixture('attribuee', 'attente_fonds');
    $payload = webhookPayload($payment->id);

    postWebhook($this, $payload, 'sha256=' . str_repeat('0', 64))->assertUnauthorized();
    postWebhook($this, $payload, '')->assertUnauthorized();

    expect($payment->fresh()->etat->value)->toBe('attente_fonds')
        ->and(WebhookEvent::where('signature_valide', false)->count())->toBe(2)
        ->and(WebhookEvent::where('event_id', $payload['event_id'])->exists())->toBeFalse();

    // le vrai événement, signé correctement, passe toujours
    postWebhook($this, $payload)->assertOk()->assertJsonPath('status', 'processed');
});

it('rejette un horodatage hors de la fenêtre autorisée', function () {
    [, , , $payment] = payFixture('attribuee', 'attente_fonds');

    postWebhook($this, webhookPayload($payment->id, 'payment_succeeded', [
        'occurred_at' => now()->subHour()->toIso8601String(),
    ]))->assertUnauthorized();

    expect($payment->fresh()->etat->value)->toBe('attente_fonds');
});

it('refuse un événement sur un paiement inconnu', function () {
    postWebhook($this, webhookPayload(999999))->assertUnprocessable();
});
