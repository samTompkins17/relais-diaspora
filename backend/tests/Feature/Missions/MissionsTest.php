<?php

use App\Models\Offer;
use App\Models\ServiceRequest;
use App\Models\StoredFile;
use App\Models\Mission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

/** @return array{0: User, 1: User, 2: Mission} client, intervenant, mission (code de remise : 123456) */
function missionFixture(string $statut = 'attribuee'): array
{
    $client = User::factory()->create();
    $intervenant = User::factory()->intervenant()->create(['statut' => 'actif']);

    $req = ServiceRequest::create(['client_id' => $client->id, 'type' => 'course', 'titre' => 'Provisions',
        'description' => 'Courses du mois', 'lieu' => 'Lomé', 'delai_at' => now()->addDays(3),
        'budget_max_xof' => 30000, 'statut' => 'attribuee']);
    $offer = Offer::create(['request_id' => $req->id, 'intervenant_id' => $intervenant->id,
        'prix_xof' => 25000, 'delai_h' => 24, 'statut' => 'retenue']);
    $req->update(['offre_choisie_id' => $offer->id]);

    $mission = Mission::create(['request_id' => $req->id, 'offer_id' => $offer->id,
        'statut' => $statut, 'code_remise_hash' => Hash::make('123456')]);

    Redis::del("code:{$mission->id}");

    return [$client, $intervenant, $mission];
}

function proofFile(User $owner, string $type = 'preuve_etape'): StoredFile
{
    return StoredFile::create(['proprietaire_id' => $owner->id, 'chemin' => "files/{$owner->id}/" . uniqid() . '.jpg',
        'mime' => 'image/jpeg', 'taille' => 10, 'type' => $type]);
}

it('liste et détaille les missions pour les participants seulement', function () {
    [$client, $inter, $mission] = missionFixture();
    $autre = User::factory()->create();
    $detail = "/api/v1/missions/{$mission->id}";

    Sanctum::actingAs($client);
    $this->getJson('/api/v1/missions')->assertOk()->assertJsonPath('meta.total', 1);
    $this->getJson($detail)->assertOk()
        ->assertJsonPath('status', 'attribuee')
        ->assertJsonPath('counterpart.pseudonym', $inter->pseudonyme)
        ->assertJsonPath('payment', null)
        ->assertJsonStructure(['steps']);

    Sanctum::actingAs($inter);
    $this->getJson('/api/v1/missions')->assertJsonPath('meta.total', 1);
    $this->getJson($detail)->assertOk()->assertJsonPath('counterpart.pseudonym', $client->pseudonyme);

    Sanctum::actingAs($autre);
    $this->getJson('/api/v1/missions')->assertJsonPath('meta.total', 0);
    $this->getJson($detail)->assertForbidden();
});

it('fait avancer la mission selon la machine à états', function () {
    [, $inter, $mission] = missionFixture();
    Sanctum::actingAs($inter);
    $url = "/api/v1/missions/{$mission->id}/steps";

    $this->postJson($url, ['step' => 'en_route'])->assertStatus(409);   // saut interdit
    $this->postJson($url, ['step' => 'en_cours'])->assertCreated()->assertJsonPath('step', 'en_cours');
    $this->postJson($url, ['step' => 'preuve_deposee'])->assertUnprocessable();   // preuve obligatoire
    $this->postJson($url, ['step' => 'preuve_deposee', 'note' => 'Achats faits',
        'file_id' => proofFile($inter, 'recu_achat')->id])->assertCreated();
    $this->postJson($url, ['step' => 'en_route'])->assertCreated();

    expect($mission->fresh()->statut->value)->toBe('en_route');
});

it('réserve les étapes à l’intervenant de la mission', function () {
    [$client, , $mission] = missionFixture();
    $url = "/api/v1/missions/{$mission->id}/steps";

    Sanctum::actingAs($client);
    $this->postJson($url, ['step' => 'en_cours'])->assertForbidden();

    Sanctum::actingAs(User::factory()->intervenant()->create(['statut' => 'actif']));
    $this->postJson($url, ['step' => 'en_cours'])->assertForbidden();
});

it('refuse un fichier d’un autre intervenant ou déjà utilisé', function () {
    [, $inter, $mission] = missionFixture('en_cours');
    $autre = User::factory()->intervenant()->create(['statut' => 'actif']);
    $url = "/api/v1/missions/{$mission->id}/steps";

    Sanctum::actingAs($inter);
    $this->postJson($url, ['step' => 'preuve_deposee', 'file_id' => proofFile($autre)->id])->assertUnprocessable();

    $fichier = proofFile($inter);
    $this->postJson($url, ['step' => 'preuve_deposee', 'file_id' => $fichier->id])->assertCreated();
    $this->postJson($url, ['step' => 'en_route', 'file_id' => $fichier->id])->assertUnprocessable();   // réutilisé
});

it('valide la livraison avec le bon code, une seule fois', function () {
    [, $inter, $mission] = missionFixture('en_route');
    Sanctum::actingAs($inter);
    $url = "/api/v1/missions/{$mission->id}/deliver";

    $this->postJson($url, ['delivery_code' => '000000'])->assertUnprocessable();
    $this->postJson($url, ['delivery_code' => '123456'])->assertOk()->assertJsonPath('status', 'livree');

    expect($mission->fresh()->code_utilise_at)->not->toBeNull()
        ->and($mission->steps()->where('statut', 'livree')->exists())->toBeTrue();

    $this->postJson($url, ['delivery_code' => '123456'])->assertStatus(409);   // usage unique
});

it('bloque après 3 codes erronés puis laisse le client régénérer le code', function () {
    [$client, $inter, $mission] = missionFixture('en_route');
    $url = "/api/v1/missions/{$mission->id}/deliver";
    $regenerate = "/api/v1/missions/{$mission->id}/delivery-code/regenerate";

    Sanctum::actingAs($inter);
    foreach (range(1, 3) as $i) {
        $this->postJson($url, ['delivery_code' => '000000'])->assertUnprocessable();
    }
    $this->postJson($url, ['delivery_code' => '123456'])->assertStatus(429);   // même avec le bon code
    $this->postJson($regenerate)->assertForbidden();                            // l'intervenant ne régénère pas

    Sanctum::actingAs($client);
    $nouveau = $this->postJson($regenerate)->assertOk()->json('delivery_code');
    expect($nouveau)->toMatch('/^\d{6}$/');

    Sanctum::actingAs($inter);
    $this->postJson($url, ['delivery_code' => $nouveau])->assertOk()->assertJsonPath('status', 'livree');
});

it('refuse la livraison hors statut en_route et la régénération après livraison', function () {
    [$client, $inter, $enCours] = missionFixture('en_cours');
    Sanctum::actingAs($inter);
    $this->postJson("/api/v1/missions/{$enCours->id}/deliver", ['delivery_code' => '123456'])->assertStatus(409);

    [$client2, , $livree] = missionFixture('livree');
    Sanctum::actingAs($client2);
    $this->postJson("/api/v1/missions/{$livree->id}/delivery-code/regenerate")->assertStatus(409);
});

it('laisse les participants ouvrir les preuves, pas les autres', function () {
    Storage::fake('local');
    [$client, $inter, $mission] = missionFixture('en_cours');
    $fichier = proofFile($inter);
    Storage::disk('local')->put($fichier->chemin, 'contenu');

    Sanctum::actingAs($inter);
    $this->postJson("/api/v1/missions/{$mission->id}/steps",
        ['step' => 'preuve_deposee', 'file_id' => $fichier->id])->assertCreated();

    Sanctum::actingAs($client);
    $this->get("/api/v1/files/{$fichier->id}")->assertOk();

    Sanctum::actingAs(User::factory()->create());
    $this->getJson("/api/v1/files/{$fichier->id}")->assertForbidden();
});

it('permet au responsable de superviser les missions', function () {
    missionFixture();

    Sanctum::actingAs(User::factory()->responsable()->create());
    $this->getJson('/api/v1/moderation/missions')->assertOk()->assertJsonPath('meta.total', 1);

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/v1/moderation/missions')->assertForbidden();
});
