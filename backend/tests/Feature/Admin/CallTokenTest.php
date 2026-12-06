<?php

require_once __DIR__ . '/../../Support/PaymentFixtures.php';

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(fn () => config([
    'livekit.api_key' => 'devkey-test',
    'livekit.api_secret' => 'secret-livekit-de-test-assez-long-32',
]));

/** Vérifie la signature HS256 puis renvoie les revendications du jeton. */
function decodeCallToken(string $jwt): array
{
    [$header, $payload, $signature] = explode('.', $jwt);
    $decode = fn (string $part): string => base64_decode(strtr($part, '-_', '+/'));

    $expected = hash_hmac('sha256', "{$header}.{$payload}", 'secret-livekit-de-test-assez-long-32', true);
    expect(hash_equals($expected, $decode($signature)))->toBeTrue();

    return json_decode($decode($payload), true);
}

it('délivre aux participants un jeton court, signé, sous pseudonyme et sans droit d’enregistrement', function () {
    [$client, $inter, $mission] = payFixture();

    foreach ([$client, $inter] as $user) {
        Sanctum::actingAs($user);

        $res = $this->postJson("/api/v1/missions/{$mission->id}/call-token")
            ->assertOk()
            ->assertJsonStructure(['token', 'expires_at', 'identity'])
            ->assertJsonPath('identity', $user->pseudonyme);

        $claims = decodeCallToken($res->json('token'));

        expect($claims['iss'])->toBe('devkey-test')
            ->and($claims['sub'])->toBe("user-{$user->id}")
            ->and($claims['name'])->toBe($user->pseudonyme)
            ->and($claims['video']['room'])->toBe("mission-{$mission->id}")
            ->and($claims['video']['roomJoin'])->toBeTrue()
            ->and($claims['video']['canPublishSources'])->toBe(['microphone'])
            ->and($claims['video'])->not->toHaveKey('roomRecord')
            ->and($claims['exp'] - time())->toBeLessThanOrEqual(305);

        // aucun numéro ni e-mail dans le jeton ni dans la réponse
        foreach ([$user->telephone, $user->email] as $secret) {
            expect(json_encode($claims))->not->toContain($secret)
                ->and($res->getContent())->not->toContain($secret);
        }
    }
});

it('refuse le jeton aux non-participants, sans authentification et sur une mission annulée', function () {
    [$client, , $mission] = payFixture();
    $url = "/api/v1/missions/{$mission->id}/call-token";

    $this->postJson($url)->assertUnauthorized();

    Sanctum::actingAs(User::factory()->create());
    $this->postJson($url)->assertForbidden();

    $mission->update(['statut' => 'annulee']);
    Sanctum::actingAs($client);
    $this->postJson($url)->assertForbidden();
});

it('répond 503 quand LiveKit n’est pas configuré', function () {
    config(['livekit.api_key' => null]);
    [$client, , $mission] = payFixture();

    Sanctum::actingAs($client);
    $this->postJson("/api/v1/missions/{$mission->id}/call-token")->assertStatus(503);
});
