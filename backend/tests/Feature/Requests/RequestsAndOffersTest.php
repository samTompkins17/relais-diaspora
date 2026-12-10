<?php

use App\Models\IntervenantProfile;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\ServiceRequest;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function courseBody(array $o = []): array
{
    return array_merge([
        'type' => 'course', 'title' => 'Provisions du mois', 'description' => 'Courses pour ma mère',
        'location' => 'Lomé, Bè', 'deadline' => now()->addDays(3)->toIso8601String(), 'budget_max' => 30000,
        'items' => [['label' => 'Riz 25 kg', 'quantity' => 1], ['label' => 'Huile', 'quantity' => 2]],
    ], $o);
}

function validIntervenant(string $specialty = 'livreur'): User
{
    $u = User::factory()->intervenant()->create(['statut' => 'actif']);
    $f = StoredFile::create(['proprietaire_id' => $u->id, 'chemin' => "files/{$u->id}/p.jpg",
        'mime' => 'image/jpeg', 'taille' => 10, 'type' => 'piece_identite']);
    IntervenantProfile::create(['user_id' => $u->id, 'type' => $specialty,
        'statut' => 'valide', 'piece_fictive_id' => $f->id]);

    return $u;
}

function newCourse(User $client): ServiceRequest
{
    $r = ServiceRequest::create(['client_id' => $client->id, 'type' => 'course', 'titre' => 'Provisions',
        'description' => 'Courses du mois', 'lieu' => 'Lomé', 'delai_at' => now()->addDays(3),
        'budget_max_xof' => 30000, 'statut' => 'publiee']);
    $r->items()->create(['libelle' => 'Riz', 'quantite' => 1]);

    return $r;
}

function newMaison(User $client): ServiceRequest
{
    return ServiceRequest::create(['client_id' => $client->id, 'type' => 'maison', 'titre' => 'Veiller sur la maison',
        'description' => 'Maison inoccupée', 'periode_debut' => '2026-12-20', 'periode_fin' => '2026-12-30',
        'adresse' => 'Rue 12, Kodjoviakopé', 'statut' => 'publiee']);
}

function newOffer(ServiceRequest $r, User $i, int $prix = 25000): Offer
{
    return Offer::create(['request_id' => $r->id, 'intervenant_id' => $i->id,
        'prix_xof' => $prix, 'delai_h' => 24, 'statut' => 'proposee']);
}

it('publie une demande course et refuse une course sans article', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->postJson('/api/v1/requests', courseBody())
        ->assertCreated()
        ->assertJsonPath('status', 'publiee')
        ->assertJsonCount(2, 'items');

    $this->postJson('/api/v1/requests', courseBody(['items' => []]))->assertUnprocessable();
});

it('réserve la publication aux clients', function () {
    Sanctum::actingAs(validIntervenant());
    $this->postJson('/api/v1/requests', courseBody())->assertForbidden();
});

it('valide les trois autres types de demande', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->postJson('/api/v1/requests', [
        'type' => 'service', 'title' => 'Plomberie', 'description' => 'Fuite',
        'category' => 'plomberie', 'appointment_at' => now()->addDays(2)->toIso8601String(),
    ])->assertCreated();

    $maison = ['type' => 'maison', 'title' => 'Veiller', 'description' => 'Maison vide',
        'start_date' => '2026-12-20', 'end_date' => '2026-12-30', 'address' => 'Rue 12'];
    $this->postJson('/api/v1/requests', $maison)->assertCreated();
    $this->postJson('/api/v1/requests', array_merge($maison, ['end_date' => '2026-12-10']))->assertUnprocessable();

    $chantier = ['type' => 'construction', 'title' => 'Mur', 'description' => 'Reprise du mur',
        'quote_amount' => 100000,
        'milestones' => [['label' => 'Fondations', 'amount' => 60000], ['label' => 'Finitions', 'amount' => 40000]]];
    $this->postJson('/api/v1/requests', $chantier)->assertCreated()->assertJsonCount(2, 'milestones');
    $this->postJson('/api/v1/requests', array_merge($chantier, ['quote_amount' => 90000]))->assertUnprocessable();
});

it('limite la visibilité des demandes', function () {
    $a = User::factory()->create();
    $b = User::factory()->create();
    $req = newCourse($a);

    Sanctum::actingAs($b);
    $this->getJson("/api/v1/requests/{$req->id}")->assertForbidden();
    $this->getJson('/api/v1/requests')->assertOk()->assertJsonPath('meta.total', 0);

    Sanctum::actingAs($a);
    $this->getJson('/api/v1/requests')->assertOk()->assertJsonPath('meta.total', 1);

    Sanctum::actingAs(validIntervenant());
    $this->getJson("/api/v1/requests/{$req->id}")->assertOk();

    Sanctum::actingAs(User::factory()->intervenant()->create());   // pas encore validé
    $this->getJson("/api/v1/requests/{$req->id}")->assertForbidden();
});

it('masque l’adresse d’une maison jusqu’au choix de l’offre', function () {
    $client = User::factory()->create();
    $gardien = validIntervenant('gardien');
    $autre = validIntervenant('gardien');
    $maison = newMaison($client);
    $offre = newOffer($maison, $gardien);
    newOffer($maison, $autre);

    Sanctum::actingAs($gardien);
    $this->getJson("/api/v1/requests/{$maison->id}")->assertOk()->assertJsonPath('address', null);

    Sanctum::actingAs($client);
    $this->getJson("/api/v1/requests/{$maison->id}")->assertJsonPath('address', 'Rue 12, Kodjoviakopé');
    $this->postJson("/api/v1/offers/{$offre->id}/accept")->assertCreated();

    Sanctum::actingAs($gardien);
    $this->getJson("/api/v1/requests/{$maison->id}")->assertJsonPath('address', 'Rue 12, Kodjoviakopé');

    Sanctum::actingAs($autre);
    $this->getJson("/api/v1/requests/{$maison->id}")->assertJsonPath('address', null);
});

it('modifie une demande sans offre et refuse après une offre', function () {
    $client = User::factory()->create();
    $req = newCourse($client);

    Sanctum::actingAs(User::factory()->create());
    $this->patchJson("/api/v1/requests/{$req->id}", ['title' => 'Pirate'])->assertForbidden();

    Sanctum::actingAs($client);
    $this->patchJson("/api/v1/requests/{$req->id}", ['title' => 'Nouveau titre', 'budget_max' => 40000])
        ->assertOk()
        ->assertJsonPath('title', 'Nouveau titre')
        ->assertJsonPath('budget_max', 40000);

    newOffer($req, validIntervenant());
    $this->patchJson("/api/v1/requests/{$req->id}", ['title' => 'Trop tard'])->assertStatus(409);
});

it('annule une demande publiée et clôture ses offres', function () {
    $client = User::factory()->create();
    $req = newCourse($client);
    $offre = newOffer($req, validIntervenant());

    Sanctum::actingAs($client);
    $this->postJson("/api/v1/requests/{$req->id}/cancel")->assertOk()->assertJsonPath('status', 'annulee');
    expect($offre->fresh()->statut->value)->toBe('cloturee');

    $this->postJson("/api/v1/requests/{$req->id}/cancel")->assertStatus(409);
});

it('gère les offres des intervenants', function () {
    $client = User::factory()->create();
    $req = newCourse($client);
    $livreur = validIntervenant('livreur');
    $body = ['price' => 25000, 'estimated_delay_hours' => 24];

    Sanctum::actingAs($livreur);
    $this->postJson("/api/v1/requests/{$req->id}/offers", $body)
        ->assertCreated()
        ->assertJsonPath('status', 'proposee')
        ->assertJsonPath('price', 25000);
    $this->postJson("/api/v1/requests/{$req->id}/offers", $body)->assertStatus(409);   // déjà proposé

    Sanctum::actingAs(validIntervenant('gardien'));   // mauvaise spécialité
    $this->postJson("/api/v1/requests/{$req->id}/offers", $body)->assertForbidden();

    Sanctum::actingAs(User::factory()->intervenant()->create());   // non validé
    $this->postJson("/api/v1/requests/{$req->id}/offers", $body)->assertForbidden();

    Sanctum::actingAs($client);   // un client ne propose pas d'offre
    $this->postJson("/api/v1/requests/{$req->id}/offers", $body)->assertForbidden();

    newOffer($req, validIntervenant('livreur'), 20000);

    $this->getJson("/api/v1/requests/{$req->id}/offers")->assertOk()->assertJsonCount(2, 'data');

    Sanctum::actingAs($livreur);
    $this->getJson("/api/v1/requests/{$req->id}/offers")->assertOk()->assertJsonCount(1, 'data');
});

it('accepte une offre : mission, code de remise et clôture des autres offres', function () {
    $client = User::factory()->create();
    $req = newCourse($client);
    $o1 = newOffer($req, validIntervenant());
    $o2 = newOffer($req, validIntervenant());

    Sanctum::actingAs(User::factory()->create());
    $this->postJson("/api/v1/offers/{$o1->id}/accept")->assertForbidden();

    Sanctum::actingAs($client);
    $res = $this->postJson("/api/v1/offers/{$o1->id}/accept")
        ->assertCreated()
        ->assertJsonPath('mission.status', 'attribuee')
        ->assertJsonPath('mission.request_id', $req->id);

    $code = $res->json('delivery_code');
    expect($code)->toMatch('/^\d{6}$/');

    $mission = Mission::firstOrFail();
    expect(Hash::check($code, $mission->code_remise_hash))->toBeTrue()
        ->and($mission->code_remise_hash)->not->toBe($code);

    expect($o1->fresh()->statut->value)->toBe('retenue')
        ->and($o2->fresh()->statut->value)->toBe('cloturee')
        ->and($req->fresh()->statut->value)->toBe('attribuee')
        ->and($req->fresh()->offre_choisie_id)->toBe($o1->id);

    $this->postJson("/api/v1/offers/{$o2->id}/accept")->assertStatus(409);
});
