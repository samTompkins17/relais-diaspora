<?php

require_once __DIR__ . '/../../Support/PaymentFixtures.php';

use App\Application\Moderation\MessageService;
use App\Models\AdminAuditLog;
use App\Models\User;
use Database\Seeders\DemoSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Laravel\Sanctum\PersonalAccessToken;

uses(RefreshDatabase::class);

function admin(): User
{
    return User::factory()->create(['role' => 'administrateur']);
}

it('réserve l’administration à l’administrateur', function () {
    foreach ([User::factory()->create(), User::factory()->responsable()->create(), User::factory()->intervenant()->create()] as $user) {
        Sanctum::actingAs($user);
        $this->getJson('/api/v1/admin/users')->assertForbidden();
        $this->getJson('/api/v1/admin/settings')->assertForbidden();
        $this->getJson('/api/v1/admin/audit-logs')->assertForbidden();
    }

    $this->app['auth']->forgetGuards();
    $this->getJson('/api/v1/admin/users')->assertUnauthorized();
});

it('liste les utilisateurs avec filtres, sans e-mail ni téléphone', function () {
    $admin = admin();
    User::factory()->count(2)->create();
    User::factory()->responsable()->create();

    Sanctum::actingAs($admin);
    $res = $this->getJson('/api/v1/admin/users?role=client')->assertOk()->assertJsonPath('meta.total', 2);

    expect($res->json('data.0'))->toHaveKeys(['id', 'pseudonyme', 'role', 'statut'])
        ->and($res->json('data.0'))->not->toHaveKeys(['email', 'phone', 'telephone']);

    $this->getJson('/api/v1/admin/users?role=pirate')->assertUnprocessable();
});

it('modifie un rôle ou un statut et journalise l’action', function () {
    $admin = admin();
    $cible = User::factory()->create();
    Sanctum::actingAs($admin);

    $this->patchJson("/api/v1/admin/users/{$cible->id}", ['role' => 'responsable'])
        ->assertOk()
        ->assertJsonPath('role', 'responsable');

    $log = AdminAuditLog::latest('id')->firstOrFail();
    expect($log->admin_id)->toBe($admin->id)
        ->and($log->action)->toBe('user.update')
        ->and($log->cible)->toBe("user:{$cible->id}")
        ->and($log->avant)->toBe(['role' => 'client', 'status' => 'actif'])
        ->and($log->apres)->toBe(['role' => 'responsable', 'status' => 'actif']);

    $this->patchJson("/api/v1/admin/users/{$cible->id}", [])->assertUnprocessable();
    $this->patchJson("/api/v1/admin/users/{$cible->id}", ['role' => 'dieu'])->assertUnprocessable();
    $this->patchJson('/api/v1/admin/users/999999', ['role' => 'client'])->assertNotFound();
});

it('interdit à l’administrateur de modifier son propre compte', function () {
    $admin = admin();
    Sanctum::actingAs($admin);

    $this->patchJson("/api/v1/admin/users/{$admin->id}", ['role' => 'client'])->assertForbidden();
});

it('révoque les jetons d’un compte suspendu', function () {
    $cible = User::factory()->create();
    $cible->createToken('web');
    expect(PersonalAccessToken::where('tokenable_id', $cible->id)->count())->toBe(1);

    Sanctum::actingAs(admin());
    $this->patchJson("/api/v1/admin/users/{$cible->id}", ['status' => 'suspendu'])
        ->assertOk()
        ->assertJsonPath('statut', 'suspendu');

    expect(PersonalAccessToken::where('tokenable_id', $cible->id)->count())->toBe(0);
});

it('consulte et modifie les paramètres, avec validation et journal', function () {
    Sanctum::actingAs(admin());

    $this->getJson('/api/v1/admin/settings')
        ->assertOk()
        ->assertJsonFragment(['key' => 'detection.mask_threshold', 'value' => '60'])
        ->assertJsonFragment(['key' => 'payment.dispute_delay_hours', 'value' => '72']);

    $this->patchJson('/api/v1/admin/settings', ['key' => 'detection.mask_threshold', 'value' => '80'])
        ->assertOk()
        ->assertJsonPath('value', '80');
    $this->patchJson('/api/v1/admin/settings', ['key' => 'detection.recidive_count', 'value' => 5])->assertOk();   // entier JSON accepté

    $log = AdminAuditLog::where('cible', 'setting:detection.mask_threshold')->firstOrFail();
    expect($log->action)->toBe('setting.update')
        ->and($log->avant)->toBe(['value' => '60'])
        ->and($log->apres)->toBe(['value' => '80']);

    $this->patchJson('/api/v1/admin/settings', ['key' => 'inconnu', 'value' => '1'])->assertUnprocessable();
    $this->patchJson('/api/v1/admin/settings', ['key' => 'detection.mask_threshold', 'value' => '500'])->assertUnprocessable();
    $this->patchJson('/api/v1/admin/settings', ['key' => 'detection.mask_threshold', 'value' => 'abc'])->assertUnprocessable();

    $this->getJson('/api/v1/admin/audit-logs')->assertOk()->assertJsonPath('meta.total', 2);
});

it('applique les seuils modifiés au moteur de détection', function () {
    [$client, , $mission] = payFixture();
    $svc = app(MessageService::class);

    expect($svc->send($client, $mission, 'Écris-moi sur whatsapp')->masque)->toBeTrue();   // score 60, seuil 60

    Sanctum::actingAs(admin());
    $this->patchJson('/api/v1/admin/settings', ['key' => 'detection.mask_threshold', 'value' => '80'])->assertOk();

    expect($svc->send($client, $mission, 'Écris-moi sur whatsapp')->masque)->toBeFalse();   // score 60, seuil 80
});

it('refuse toute modification du journal d’audit', function () {
    Sanctum::actingAs($admin = admin());
    $this->patchJson('/api/v1/admin/settings', ['key' => 'call.token_ttl_seconds', 'value' => '600'])->assertOk();

    expect(fn () => DB::table('admin_audit_logs')->update(['action' => 'x']))->toThrow(QueryException::class);
});

it('crée les comptes de démonstration de façon idempotente', function () {
    $this->seed(DemoSeeder::class);
    $this->seed(DemoSeeder::class);

    expect(User::where('email', 'like', '%@demo.tg')->count())->toBe(4)
        ->and(User::where('email', 'admin@demo.tg')->firstOrFail()->role->value)->toBe('administrateur');
});
