<?php

use App\Models\IntervenantProfile;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(fn () => Storage::fake('local'));

function piece(User $owner, string $type = 'piece_identite'): StoredFile {
    return StoredFile::create(['proprietaire_id' => $owner->id, 'chemin' => "files/{$owner->id}/x.jpg",
        'mime' => 'image/jpeg', 'taille' => 10, 'type' => $type]);
}

function pendingProfile(): IntervenantProfile {
    $u = User::factory()->intervenant()->create();
    return IntervenantProfile::create(['user_id' => $u->id, 'type' => 'livreur',
        'statut' => 'en_attente', 'piece_fictive_id' => piece($u)->id]);
}

it('laisse un intervenant téléverser une pièce et la stocke en privé', function () {
    Sanctum::actingAs(User::factory()->intervenant()->create());

    $res = $this->postJson('/api/v1/files', [
        'type' => 'piece_identite',
        'file' => UploadedFile::fake()->image('cni.jpg'),
    ])->assertCreated()->assertJsonStructure(['id', 'type', 'mime', 'size', 'created_at']);

    Storage::disk('local')->assertExists(StoredFile::find($res->json('id'))->chemin);
});

it('refuse l’upload à un client et les types non autorisés', function () {
    Sanctum::actingAs(User::factory()->create());
    $this->postJson('/api/v1/files', ['type' => 'piece_identite',
        'file' => UploadedFile::fake()->image('a.jpg')])->assertForbidden();

    Sanctum::actingAs(User::factory()->intervenant()->create());
    $this->postJson('/api/v1/files', ['type' => 'piece_identite',
        'file' => UploadedFile::fake()->create('virus.exe', 10, 'application/x-msdownload')])
        ->assertUnprocessable();
});

it('contrôle les droits au téléchargement', function () {
    $owner = User::factory()->intervenant()->create();
    $f = piece($owner);
    Storage::disk('local')->put($f->chemin, 'contenu');

    $this->getJson("/api/v1/files/{$f->id}")->assertUnauthorized();

    Sanctum::actingAs(User::factory()->intervenant()->create());
    $this->getJson("/api/v1/files/{$f->id}")->assertForbidden();

    Sanctum::actingAs($owner);
    $this->get("/api/v1/files/{$f->id}")->assertOk();

    Sanctum::actingAs(User::factory()->responsable()->create());
    $this->get("/api/v1/files/{$f->id}")->assertOk();

    $preuve = piece($owner, 'preuve_etape');   // le responsable ne voit pas les preuves
    $this->getJson("/api/v1/files/{$preuve->id}")->assertForbidden();
});

it('dépose la pièce justificative', function () {
    $u = User::factory()->intervenant()->create();
    Sanctum::actingAs($u);

    $this->postJson('/api/v1/intervenants/verification-document',
        ['specialty_type' => 'livreur', 'file_id' => piece($u)->id])
        ->assertOk()->assertJsonPath('status', 'en_attente')
        ->assertJsonPath('specialty_type', 'livreur');

    $autre = piece(User::factory()->intervenant()->create());   // pièce d'un autre
    $this->postJson('/api/v1/intervenants/verification-document',
        ['specialty_type' => 'livreur', 'file_id' => $autre->id])->assertUnprocessable();
});

it('réserve la modération au responsable', function () {
    Sanctum::actingAs(User::factory()->intervenant()->create());
    $this->getJson('/api/v1/moderation/intervenants')->assertForbidden();
});

it('valide, rejette avec motif, puis laisse redéposer', function () {
    $profile = pendingProfile();
    $resp = User::factory()->responsable()->create();
    Sanctum::actingAs($resp);

    $this->getJson('/api/v1/moderation/intervenants?status=en_attente')
        ->assertOk()->assertJsonPath('meta.total', 1);

    $this->postJson("/api/v1/moderation/intervenants/{$profile->user_id}/decision",
        ['decision' => 'reject'])->assertUnprocessable();   // motif obligatoire

    $this->postJson("/api/v1/moderation/intervenants/{$profile->user_id}/decision",
        ['decision' => 'reject', 'reason' => 'Photo floue'])
        ->assertOk()->assertJsonPath('status', 'rejete')
        ->assertJsonPath('rejection_reason', 'Photo floue');
    expect($profile->user->fresh()->statut->value)->toBe('rejete');

    // l'intervenant redépose
    $u = $profile->user->fresh();
    Sanctum::actingAs($u);
    $this->postJson('/api/v1/intervenants/verification-document',
        ['specialty_type' => 'livreur', 'file_id' => piece($u)->id])
        ->assertOk()->assertJsonPath('status', 'en_attente')->assertJsonPath('rejection_reason', null);

    Sanctum::actingAs($resp);
    $this->postJson("/api/v1/moderation/intervenants/{$profile->user_id}/decision",
        ['decision' => 'approve'])->assertOk()->assertJsonPath('status', 'valide');
    expect($u->fresh()->statut->value)->toBe('actif');

    // déjà traité
    $this->postJson("/api/v1/moderation/intervenants/{$profile->user_id}/decision",
        ['decision' => 'approve'])->assertUnprocessable();
});