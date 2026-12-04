<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;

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

it('exige un jeton pour me et le révoque au logout', function () {
    $this->getJson('/api/v1/auth/me')->assertUnauthorized();

    $token = $this->postJson('/api/v1/auth/register', payload())->json('token');
    $h = ['Authorization' => "Bearer $token"];

    $this->getJson('/api/v1/auth/me', $h)->assertOk();
    $this->postJson('/api/v1/auth/logout', [], $h)->assertNoContent();
});
