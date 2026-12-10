<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('refuse un pseudonyme déjà pris avec une 422, pas une erreur serveur', function () {
    $body = ['pseudonym' => 'Akouvi', 'phone' => '90123456', 'password' => 'motdepasse1',
        'role' => 'client', 'consent' => true];

    $this->postJson('/api/v1/auth/register', $body + ['email' => 'premier@test.tg'])->assertCreated();

    $this->postJson('/api/v1/auth/register', $body + ['email' => 'second@test.tg'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['pseudonym']);
});
