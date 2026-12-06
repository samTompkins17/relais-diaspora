<?php

use App\Models\Alert;
use App\Models\DetectionLog;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Redis;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

/** @return array{0: User, 1: User, 2: Mission} client, intervenant, mission */
function chatFixture(): array
{
    $client = User::factory()->create(['telephone' => '91234567', 'email' => 'client@test.tg']);
    $intervenant = User::factory()->intervenant()->create(
        ['statut' => 'actif', 'telephone' => '92345678', 'email' => 'inter@test.tg'],
    );

    $req = ServiceRequest::create(['client_id' => $client->id, 'type' => 'course', 'titre' => 'Provisions',
        'description' => 'Courses du mois', 'lieu' => 'Lomé', 'delai_at' => now()->addDays(3),
        'budget_max_xof' => 30000, 'statut' => 'attribuee']);
    $offer = Offer::create(['request_id' => $req->id, 'intervenant_id' => $intervenant->id,
        'prix_xof' => 25000, 'delai_h' => 24, 'statut' => 'retenue']);
    $req->update(['offre_choisie_id' => $offer->id]);
    $mission = Mission::create(['request_id' => $req->id, 'offer_id' => $offer->id,
        'statut' => 'attribuee', 'code_remise_hash' => Hash::make('123456')]);

    // les identifiants se répètent d'une exécution à l'autre : on repart d'un tampon Redis vide
    foreach ([$client, $intervenant] as $u) {
        Redis::del("detect:{$u->id}:{$mission->id}");
    }

    return [$client, $intervenant, $mission];
}

function say(User $user, Mission $mission, string $content)
{
    Sanctum::actingAs($user);

    return test()->postJson("/api/v1/missions/{$mission->id}/messages", ['content' => $content]);
}

it('laisse les participants discuter, pas les autres', function () {
    [$client, $inter, $mission] = chatFixture();

    say($client, $mission, 'Bonjour, tout est prêt pour demain.')
        ->assertCreated()
        ->assertJsonPath('masked', false)
        ->assertJsonPath('content', 'Bonjour, tout est prêt pour demain.')
        ->assertJsonPath('sender.pseudonym', $client->pseudonyme);

    Sanctum::actingAs($inter);
    $this->getJson("/api/v1/missions/{$mission->id}/messages")->assertOk()->assertJsonCount(1, 'data');

    $autre = User::factory()->create();
    Sanctum::actingAs($autre);
    $this->getJson("/api/v1/missions/{$mission->id}/messages")->assertForbidden();
    say($autre, $mission, 'Je m’incruste')->assertForbidden();
});

it('masque un numéro, ne stocke pas le texte d’origine et journalise la détection', function () {
    [, $inter, $mission] = chatFixture();

    say($inter, $mission, 'Appelle-moi au 90 12 34 56')
        ->assertCreated()
        ->assertJsonPath('masked', true)
        ->assertJsonPath('content', '[message masqué : coordonnées détectées]');

    expect(DB::table('messages')->where('texte_filtre', 'like', '%90 12%')->exists())->toBeFalse();

    $log = DetectionLog::firstOrFail();
    expect($log->decision->value)->toBe('masque')
        ->and($log->regles_declenchees)->toContain('numero')
        ->and($log->score)->toBe(100);
});

it('n’expose jamais le téléphone ni l’e-mail d’un autre utilisateur', function () {
    [$client, $inter, $mission] = chatFixture();
    say($client, $mission, 'Bonjour, tout est prêt.')->assertCreated();

    $bodies = [];
    foreach ([$client, $inter] as $user) {
        Sanctum::actingAs($user);
        $bodies[] = $this->getJson("/api/v1/missions/{$mission->id}/messages")->assertOk()->getContent();
        $bodies[] = $this->getJson("/api/v1/missions/{$mission->id}")->assertOk()->getContent();
        $bodies[] = $this->getJson('/api/v1/missions')->assertOk()->getContent();
    }

    foreach ($bodies as $body) {
        foreach (['91234567', '92345678', 'client@test.tg', 'inter@test.tg'] as $secret) {
            expect($body)->not->toContain($secret);
        }
    }
});

it('crée une alerte quand on demande le contact du responsable', function () {
    [$client, , $mission] = chatFixture();

    say($client, $mission, 'Donne-moi le numéro du responsable')->assertCreated()->assertJsonPath('masked', true);

    $alert = Alert::firstOrFail();
    expect($alert->type->value)->toBe('contact_responsable')
        ->and($alert->statut->value)->toBe('ouverte');
});

it('détecte un numéro coupé en plusieurs messages', function () {
    [, $inter, $mission] = chatFixture();

    say($inter, $mission, 'Voici 90 12')->assertCreated()->assertJsonPath('masked', false);
    expect(Alert::count())->toBe(0);

    say($inter, $mission, '34 56')->assertCreated()->assertJsonPath('masked', true);
    expect(Alert::firstOrFail()->type->value)->toBe('numero_fragmente');
});

it('signale la récidive à la troisième détection', function () {
    [$client, , $mission] = chatFixture();

    say($client, $mission, 'Appelle-moi au 90 12 34 56')->assertCreated();
    say($client, $mission, 'Appelle-moi au 90 12 34 56')->assertCreated();
    expect(Alert::count())->toBe(0);

    say($client, $mission, 'Appelle-moi au 90 12 34 56')->assertCreated();
    expect(Alert::count())->toBe(1)
        ->and(Alert::firstOrFail()->type->value)->toBe('recidive');

    say($client, $mission, 'Appelle-moi au 90 12 34 56')->assertCreated();
    expect(Alert::count())->toBe(1);   // une seule alerte de récidive ouverte à la fois
});

it('refuse les messages d’un compte restreint', function () {
    [, $inter, $mission] = chatFixture();
    $inter->update(['statut' => 'restreint']);

    say($inter->fresh(), $mission, 'Bonjour')->assertForbidden();
});

it('limite le débit du chat à 30 messages par minute', function () {
    [$client, , $mission] = chatFixture();

    foreach (range(1, 30) as $i) {
        say($client, $mission, 'ok')->assertCreated();
    }

    say($client, $mission, 'ok')->assertStatus(429);
});

it('laisse le responsable traiter les alertes', function () {
    [, $inter, $mission] = chatFixture();
    say($inter, $mission, 'Donne-moi le numéro du responsable')->assertCreated();
    $alert = Alert::firstOrFail();

    Sanctum::actingAs(User::factory()->create());
    $this->getJson('/api/v1/moderation/alerts')->assertForbidden();

    Sanctum::actingAs(User::factory()->responsable()->create());
    $this->getJson('/api/v1/moderation/alerts?status=ouverte')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.detection.pseudonym', $inter->pseudonyme);

    $this->postJson("/api/v1/moderation/alerts/{$alert->id}/decision", ['decision' => 'nimporte'])
        ->assertUnprocessable();

    $this->postJson("/api/v1/moderation/alerts/{$alert->id}/decision", ['decision' => 'restreindre'])
        ->assertOk()
        ->assertJsonPath('status', 'traitee')
        ->assertJsonPath('decision', 'restreindre');

    expect($inter->fresh()->statut->value)->toBe('restreint');

    $this->postJson("/api/v1/moderation/alerts/{$alert->id}/decision", ['decision' => 'ignorer'])
        ->assertStatus(409);
});

it('refuse toute modification du journal de détection', function () {
    [$client, , $mission] = chatFixture();
    say($client, $mission, 'Bonjour')->assertCreated();

    expect(fn () => DB::table('detection_logs')->update(['score' => 0]))->toThrow(QueryException::class);
});
