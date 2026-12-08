<?php

require_once __DIR__.'/../../Support/PaymentFixtures.php';

use App\Models\Alert;
use App\Models\DetectionLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Redis;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

it('alerte le responsable au troisième code de remise erroné, une seule fois', function () {
    [, $inter, $mission] = payFixture('en_route');
    Redis::del("code:{$mission->id}");
    $url = "/api/v1/missions/{$mission->id}/deliver";

    Sanctum::actingAs($inter);
    foreach (range(1, 2) as $i) {
        $this->postJson($url, ['delivery_code' => '000000'])->assertUnprocessable();
    }
    expect(Alert::count())->toBe(0);

    $this->postJson($url, ['delivery_code' => '000000'])->assertUnprocessable();
    expect(Alert::count())->toBe(1);

    $alert = Alert::firstOrFail();
    $log = DetectionLog::findOrFail($alert->detection_log_id);
    expect($alert->type->value)->toBe('code_remise')
        ->and($log->source)->toBe('code')
        ->and($log->user_id)->toBe($inter->id)
        ->and($log->regles_declenchees)->toContain("mission:{$mission->id}");

    // bloqué : plus de tentative, donc plus d'autre alerte
    $this->postJson($url, ['delivery_code' => '123456'])->assertStatus(429);
    expect(Alert::count())->toBe(1);

    Sanctum::actingAs(User::factory()->responsable()->create());
    $this->getJson('/api/v1/moderation/alerts?status=ouverte')
        ->assertOk()
        ->assertJsonPath('data.0.type', 'code_remise')
        ->assertJsonPath('data.0.detection.pseudonym', $inter->pseudonyme);
});
