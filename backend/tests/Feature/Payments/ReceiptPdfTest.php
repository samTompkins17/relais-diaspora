<?php

require_once __DIR__.'/../../Support/PaymentFixtures.php';

use App\Models\LedgerEntry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('délivre le reçu d’un paiement clôturé en PDF ou en JSON', function () {
    [$client, , , $payment] = payFixture('confirmee', 'cloture');
    $payment->update(['confirme_intervenant_at' => now()]);
    LedgerEntry::create(['payment_id' => $payment->id, 'type' => 'sortie_intervenant',
        'montant_xof' => 25000, 'reference' => 'PSP-OUT-TEST']);

    Sanctum::actingAs($client);
    $url = "/api/v1/payments/{$payment->id}/receipt";
    $reference = 'REC-'.str_pad((string) $payment->id, 8, '0', STR_PAD_LEFT);

    $pdf = $this->get($url, ['Accept' => 'application/pdf'])->assertOk();
    expect($pdf->headers->get('Content-Type'))->toBe('application/pdf')
        ->and($pdf->getContent())->toStartWith('%PDF-1.4')
        ->and($pdf->getContent())->toContain($reference)
        ->and($pdf->getContent())->toContain('%%EOF');

    $this->getJson($url)->assertOk()->assertJsonPath('reference', $reference)->assertJsonCount(2, 'ledger_entries');
});
