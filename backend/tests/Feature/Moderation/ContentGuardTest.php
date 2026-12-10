<?php

use App\Models\Alert;
use App\Models\DetectionLog;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function guardCourse(array $override = []): array
{
    return array_merge([
        'type' => 'course', 'title' => 'Provisions du mois', 'description' => 'Courses pour ma mère',
        'location' => 'Lomé, Bè', 'deadline' => now()->addDays(3)->toIso8601String(), 'budget_max' => 30000,
        'items' => [['label' => 'Riz 25 kg', 'quantity' => 1]],
    ], $override);
}

it('refuse une demande dont la description contient un numéro, et journalise la détection', function () {
    $client = User::factory()->create();
    Sanctum::actingAs($client);

    $this->postJson('/api/v1/requests', guardCourse(['description' => 'Appelle-moi au 90 12 34 56 pour les détails']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['description']);

    expect(ServiceRequest::count())->toBe(0);

    $log = DetectionLog::firstOrFail();
    expect($log->source)->toBe('description')
        ->and($log->user_id)->toBe($client->id)
        ->and($log->decision->value)->toBe('masque')
        ->and($log->regles_declenchees)->toContain('numero');
});

it('refuse un titre qui renvoie vers un réseau social, et laisse passer une demande légitime', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->postJson('/api/v1/requests', guardCourse(['title' => 'Écris-moi sur whatsapp']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title']);

    $this->postJson('/api/v1/requests', guardCourse())->assertCreated();
    expect(ServiceRequest::count())->toBe(1);
});

it('refuse aussi la modification d’une demande avec des coordonnées', function () {
    Sanctum::actingAs(User::factory()->create());
    $id = $this->postJson('/api/v1/requests', guardCourse())->assertCreated()->json('id');

    $this->patchJson("/api/v1/requests/{$id}", ['description' => 'Mon mail : kofi@gmail.com'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['description']);

    expect(ServiceRequest::findOrFail($id)->description)->toBe('Courses pour ma mère');
});

it('crée une alerte quand la description demande le contact du responsable', function () {
    Sanctum::actingAs(User::factory()->create());

    $this->postJson('/api/v1/requests', guardCourse(['description' => 'Donne-moi le numéro du responsable']))
        ->assertUnprocessable();

    expect(Alert::firstOrFail()->type->value)->toBe('contact_responsable');
});

it('refuse un pseudonyme qui contient des coordonnées', function () {
    $body = ['email' => 'nouveau@test.tg', 'phone' => '90123456', 'password' => 'motdepasse1',
        'role' => 'client', 'consent' => true];

    $this->postJson('/api/v1/auth/register', $body + ['pseudonym' => 'Koffi 90 12 34 56'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['pseudonym']);

    $this->postJson('/api/v1/auth/register', $body + ['pseudonym' => 'Koffi'])->assertCreated();
});
