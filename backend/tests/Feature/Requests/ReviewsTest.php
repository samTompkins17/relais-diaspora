<?php

require_once __DIR__.'/../../Support/PaymentFixtures.php';

use App\Models\IntervenantProfile;
use App\Models\Review;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('laisse le client noter l’intervenant d’une mission clôturée, une seule fois', function () {
    [$client, $inter, $mission] = payFixture('confirmee');
    $url = "/api/v1/missions/{$mission->id}/reviews";

    Sanctum::actingAs($client);
    $this->postJson($url, ['rating' => 5])->assertStatus(409);   // mission pas encore clôturée

    $mission->update(['cloturee_at' => now()]);

    $this->postJson($url, ['rating' => 0])->assertUnprocessable();
    $this->postJson($url, ['rating' => 6])->assertUnprocessable();

    $this->postJson($url, ['rating' => 5, 'comment' => 'Très ponctuel, merci.'])
        ->assertCreated()
        ->assertJsonPath('rating', 5)
        ->assertJsonPath('author_id', $client->id)
        ->assertJsonPath('author_pseudonym', $client->pseudonyme)
        ->assertJsonPath('intervenant_id', $inter->id);

    $this->postJson($url, ['rating' => 4])->assertStatus(409);   // déjà noté
    expect(Review::count())->toBe(1);
});

it('réserve l’avis au client de la mission et refuse les coordonnées dans le commentaire', function () {
    [$client, $inter, $mission] = payFixture('confirmee');
    $mission->update(['cloturee_at' => now()]);
    $url = "/api/v1/missions/{$mission->id}/reviews";

    Sanctum::actingAs($inter);
    $this->postJson($url, ['rating' => 5])->assertForbidden();

    Sanctum::actingAs(User::factory()->create());
    $this->postJson($url, ['rating' => 5])->assertForbidden();

    Sanctum::actingAs($client);
    $this->postJson($url, ['rating' => 5, 'comment' => 'Appelle-moi au 90 12 34 56'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['comment']);
});

it('liste les avis d’un intervenant avec la moyenne sur tous ses avis', function () {
    [$client, $inter, $mission] = payFixture('confirmee');
    $mission->update(['cloturee_at' => now()]);
    [$client2, , $mission2] = payFixture('confirmee');
    $mission2->offer->update(['intervenant_id' => $inter->id]);
    $mission2->update(['cloturee_at' => now()]);   // même intervenant

    $file = StoredFile::create([
        'proprietaire_id' => $inter->id,
        'chemin' => "files/{$inter->id}/identity.jpg",
        'mime' => 'image/jpeg',
        'taille' => 10,
        'type' => 'piece_identite',
    ]);
    IntervenantProfile::create([
        'user_id' => $inter->id,
        'type' => 'livreur',
        'statut' => 'en_attente',
        'piece_fictive_id' => $file->id,
    ]);

    Review::create(['mission_id' => $mission->id, 'auteur_id' => $client->id, 'note' => 5]);
    Review::create(['mission_id' => $mission2->id, 'auteur_id' => $client2->id, 'note' => 4, 'commentaire' => 'Bien']);

    Sanctum::actingAs(User::factory()->create());
    $this->getJson("/api/v1/intervenants/{$inter->id}/reviews?per_page=1")
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.total', 2)
        ->assertJsonPath('summary.review_count', 2)
        ->assertJsonPath('summary.average_rating', 4.5);

    $this->getJson('/api/v1/intervenants/999999/reviews')->assertNotFound();
});
