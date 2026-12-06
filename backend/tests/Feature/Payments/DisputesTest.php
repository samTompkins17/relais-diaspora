<?php

require_once __DIR__ . '/../../Support/PaymentFixtures.php';

use App\Models\LedgerEntry;
use App\Models\Message;
use App\Models\MissionStep;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('ouvre un litige client tant que les fonds sont séquestrés', function () {
    [$client, , , $payment] = payFixture('livree', 'sequestre');
    $url = "/api/v1/payments/{$payment->id}/disputes";
    Sanctum::actingAs($client);

    $this->postJson($url, ['reason' => 'court'])->assertUnprocessable();
    $this->postJson($url, ['reason' => 'Les provisions livrées sont incomplètes.'])
        ->assertCreated()
        ->assertJsonPath('status', 'ouvert')
        ->assertJsonPath('opened_by', $client->id);

    expect($payment->fresh()->etat->value)->toBe('litige');
    $this->postJson($url, ['reason' => 'Les provisions livrées sont incomplètes.'])->assertStatus(409);   // déjà gelé

    Sanctum::actingAs(User::factory()->create());
    $this->postJson($url, ['reason' => 'Je ne suis pas concerné par ce paiement.'])->assertForbidden();
});

it('n’autorise le non-reçu de l’intervenant qu’après le délai de confirmation', function () {
    [, $inter, , $payment] = payFixture('confirmee', 'attente_confirmation');
    $url = "/api/v1/payments/{$payment->id}/disputes";
    Sanctum::actingAs($inter);

    $payment->update(['delai_litige_at' => now()->addHours(10)]);
    $this->postJson($url, ['reason' => 'Je n’ai pas reçu le versement.'])->assertStatus(409);

    $payment->update(['delai_litige_at' => now()->subMinute()]);
    $this->postJson($url, ['reason' => 'Je n’ai pas reçu le versement.'])->assertCreated();
    expect($payment->fresh()->etat->value)->toBe('litige');
});

it('laisse le responsable rembourser le client', function () {
    [$client, , $mission, $payment] = payFixture('livree', 'sequestre');
    Sanctum::actingAs($client);
    $id = $this->postJson("/api/v1/payments/{$payment->id}/disputes", ['reason' => 'Les articles sont absents.'])
        ->assertCreated()->json('id');

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/v1/disputes')->assertForbidden();
    $this->postJson("/api/v1/disputes/{$id}/resolve", ['decision' => 'remboursement'])->assertForbidden();

    Sanctum::actingAs(User::factory()->responsable()->create());
    $this->postJson("/api/v1/disputes/{$id}/resolve", ['decision' => 'peut-etre'])->assertUnprocessable();
    $this->postJson("/api/v1/disputes/{$id}/resolve", ['decision' => 'remboursement'])
        ->assertOk()
        ->assertJsonPath('status', 'tranche')
        ->assertJsonPath('decision', 'remboursement');

    expect($payment->fresh()->etat->value)->toBe('rembourse')
        ->and(LedgerEntry::where('payment_id', $payment->id)->where('type', 'remboursement')->exists())->toBeTrue()
        ->and($mission->fresh()->statut->value)->toBe('annulee')
        ->and($mission->serviceRequest->fresh()->statut->value)->toBe('annulee');

    $this->postJson("/api/v1/disputes/{$id}/resolve", ['decision' => 'versement'])->assertStatus(409);   // déjà tranché
});

it('laisse le responsable verser l’intervenant', function () {
    [$client, , $mission, $payment] = payFixture('livree', 'sequestre');
    Sanctum::actingAs($client);
    $id = $this->postJson("/api/v1/payments/{$payment->id}/disputes", ['reason' => 'Je conteste la qualité du travail.'])
        ->assertCreated()->json('id');

    Sanctum::actingAs(User::factory()->responsable()->create());
    $this->postJson("/api/v1/disputes/{$id}/resolve", ['decision' => 'versement'])
        ->assertOk()->assertJsonPath('decision', 'versement');

    expect($payment->fresh()->etat->value)->toBe('attente_confirmation')
        ->and($payment->fresh()->delai_litige_at)->not->toBeNull()
        ->and(LedgerEntry::where('payment_id', $payment->id)->where('type', 'sortie_intervenant')->exists())->toBeTrue()
        ->and($mission->fresh()->statut->value)->toBe('confirmee');
});

it('montre au responsable le paiement, les étapes, les fichiers et les messages', function () {
    [$client, $inter, $mission, $payment] = payFixture('livree', 'sequestre');

    $fichier = StoredFile::create(['proprietaire_id' => $inter->id, 'chemin' => "files/{$inter->id}/preuve.jpg",
        'mime' => 'image/jpeg', 'taille' => 10, 'type' => 'preuve_etape']);
    MissionStep::create(['mission_id' => $mission->id, 'statut' => 'preuve_deposee',
        'fichier_id' => $fichier->id, 'cree_par' => $inter->id]);
    Message::create(['mission_id' => $mission->id, 'expediteur_id' => $client->id,
        'texte_filtre' => 'Bonjour', 'masque' => false, 'score' => 0]);

    Sanctum::actingAs($client);
    $id = $this->postJson("/api/v1/payments/{$payment->id}/disputes", ['reason' => 'Preuve de livraison douteuse.'])
        ->assertCreated()->json('id');

    Sanctum::actingAs(User::factory()->responsable()->create());
    $this->getJson('/api/v1/disputes?status=ouvert')->assertOk()->assertJsonPath('meta.total', 1);
    $this->getJson("/api/v1/disputes/{$id}")
        ->assertOk()
        ->assertJsonPath('payment.id', $payment->id)
        ->assertJsonCount(1, 'mission_steps')
        ->assertJsonCount(1, 'files')
        ->assertJsonCount(1, 'messages');
});
