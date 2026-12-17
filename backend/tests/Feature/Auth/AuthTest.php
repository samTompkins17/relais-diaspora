<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Redis;

uses(RefreshDatabase::class);

beforeEach(fn () => RateLimiter::clear('127.0.0.1'));

function payload(array $o = []): array
{
    return array_merge([
        'pseudonym' => 'Akouvi', 'email' => 'a@test.tg', 'phone' => '90123456',
        'password' => 'motdepasse1', 'role' => 'client', 'consent' => true,
    ], $o);
}

it('inscrit un client actif sans exposer e-mail ni téléphone', function () {
    $res = $this->postJson('/api/v1/auth/register', payload())->assertCreated();

    expect($res->json('user.statut'))->toBe('actif')
        ->and($res->json('user'))->not->toHaveKeys(['email', 'phone', 'telephone']);
});

it('met un intervenant en attente de validation', function () {
    $this->postJson('/api/v1/auth/register', payload(['role' => 'intervenant']))
        ->assertCreated()
        ->assertJsonPath('user.statut', 'en_attente');
});

it('refuse sans consentement ou avec e-mail déjà pris', function () {
    $this->postJson('/api/v1/auth/register', payload(['consent' => false]))->assertUnprocessable();
    $this->postJson('/api/v1/auth/register', payload());
    $this->postJson('/api/v1/auth/register', payload())->assertUnprocessable();
});

it('connecte en deux étapes avec OTP', function () {
    $this->postJson('/api/v1/auth/register', payload());

    $this->postJson('/api/v1/auth/login', ['email' => 'a@test.tg', 'password' => 'faux'])
        ->assertUnauthorized();

    $c = $this->postJson('/api/v1/auth/login', ['email' => 'a@test.tg', 'password' => 'motdepasse1'])
        ->assertStatus(202)->json('challenge_id');

    $this->postJson('/api/v1/auth/verify-otp', ['challenge_id' => $c, 'otp_code' => '000000'])
        ->assertUnauthorized();

    $this->postJson('/api/v1/auth/verify-otp', ['challenge_id' => $c, 'otp_code' => '123456'])
        ->assertOk()
        ->assertJsonStructure(['user', 'token', 'token_type']);

    // code à usage unique
    $this->postJson('/api/v1/auth/verify-otp', ['challenge_id' => $c, 'otp_code' => '123456'])
        ->assertUnauthorized();
});

it('affiche et accepte un code OTP propre à chaque authentification en environnement local', function () {
    app()->instance('env', 'local');

    $this->postJson('/api/v1/auth/register', payload());
    $login = $this->postJson('/api/v1/auth/login', [
        'email' => 'a@test.tg',
        'password' => 'motdepasse1',
    ])->assertStatus(202)
        ->assertJsonStructure(['challenge_id', 'expires_at', 'otp_code']);

    $challengeId = $login->json('challenge_id');
    $otpCode = $login->json('otp_code');

    expect($otpCode)->toMatch('/^\d{6}$/');

    $this->postJson('/api/v1/auth/verify-otp', [
        'challenge_id' => $challengeId,
        'otp_code' => $otpCode,
    ])->assertOk();
});

it('permet aux comptes de démonstration du frontend de se connecter à l’API réelle', function () {
    $this->seed(\Database\Seeders\DemoSeeder::class);

    foreach (['ama@exemple.com', 'koffi@exemple.com', 'responsable@exemple.com', 'admin@exemple.com'] as $email) {
        $this->postJson('/api/v1/auth/login', [
            'email' => $email,
            'password' => 'demo1234',
        ])->assertStatus(202);
    }
});

it('renvoie un OTP sans redemander le mot de passe et limite les renvois', function () {
    $this->postJson('/api/v1/auth/register', payload());
    $challengeId = $this->postJson('/api/v1/auth/login', [
        'email' => 'a@test.tg',
        'password' => 'motdepasse1',
    ])->assertStatus(202)->json('challenge_id');

    $this->postJson('/api/v1/auth/resend-otp', ['challenge_id' => $challengeId])
        ->assertStatus(429);

    Redis::del("otp:login:resend:{$challengeId}");
    $this->postJson('/api/v1/auth/resend-otp', ['challenge_id' => $challengeId])
        ->assertStatus(202)
        ->assertJsonPath('challenge_id', $challengeId);

    $this->postJson('/api/v1/auth/resend-otp', ['challenge_id' => $challengeId])
        ->assertStatus(429);

    $this->postJson('/api/v1/auth/verify-otp', ['challenge_id' => $challengeId, 'otp_code' => '123456'])
        ->assertOk();
});

it('exige un jeton pour me et le révoque au logout', function () {
    $this->getJson('/api/v1/auth/me')->assertUnauthorized();

    $this->postJson('/api/v1/auth/register', payload())->assertCreated();
    $challengeId = $this->postJson('/api/v1/auth/login', [
        'email' => 'a@test.tg',
        'password' => 'motdepasse1',
    ])->assertStatus(202)->json('challenge_id');
    $token = $this->postJson('/api/v1/auth/verify-otp', [
        'challenge_id' => $challengeId,
        'otp_code' => '123456',
    ])->assertOk()->json('token');
    $h = ['Authorization' => "Bearer $token"];

    $this->getJson('/api/v1/auth/me', $h)->assertOk();
    $this->postJson('/api/v1/auth/logout', [], $h)->assertNoContent();
});
