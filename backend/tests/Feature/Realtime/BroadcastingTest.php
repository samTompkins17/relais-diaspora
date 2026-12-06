<?php

require_once __DIR__.'/../../Support/PaymentFixtures.php';

use App\Broadcasting\MissionChannel;
use App\Broadcasting\ModerationChannel;
use App\Events\AlertRaised;
use App\Events\MessageSent;
use App\Events\MissionStepDeclared;
use App\Events\PaymentUpdated;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Redis;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(fn () => config(['psp.webhook_secret' => 'secret-de-test']));

it('réserve les canaux privés aux participants et aux responsables', function () {
    [$client, $inter, $mission] = payFixture();
    $channel = new MissionChannel;

    expect($channel->join($client, $mission->id))->toBeTrue()
        ->and($channel->join($inter, $mission->id))->toBeTrue()
        ->and($channel->join(User::factory()->create(), $mission->id))->toBeFalse()
        ->and($channel->join($client, 999999))->toBeFalse();

    $moderation = new ModerationChannel;
    expect($moderation->join(User::factory()->responsable()->create()))->toBeTrue()
        ->and($moderation->join($client))->toBeFalse();
});

it('diffuse les messages filtrés sur le canal privé de la mission, sans contact', function () {
    [, $inter, $mission] = payFixture();
    Redis::del("detect:{$inter->id}:{$mission->id}");
    Event::fake([MessageSent::class]);

    Sanctum::actingAs($inter);
    $this->postJson("/api/v1/missions/{$mission->id}/messages", ['content' => 'Appelle-moi au 90 12 34 56'])
        ->assertCreated();

    Event::assertDispatched(MessageSent::class, function (MessageSent $e) use ($mission, $inter) {
        $payload = json_encode($e->broadcastWith());

        return $e->broadcastOn()[0]->name === "private-mission.{$mission->id}"
            && $e->broadcastAs() === 'message.sent'
            && $e->broadcastWith()['masked'] === true
            && ! str_contains($payload, '90 12')
            && ! str_contains($payload, $inter->telephone)
            && ! str_contains($payload, $inter->email);
    });
});

it('diffuse chaque étape déclarée avec le nouveau statut de la mission', function () {
    [, $inter, $mission] = payFixture();
    Event::fake([MissionStepDeclared::class]);

    Sanctum::actingAs($inter);
    $this->postJson("/api/v1/missions/{$mission->id}/steps", ['step' => 'en_cours'])->assertCreated();

    Event::assertDispatched(MissionStepDeclared::class, fn (MissionStepDeclared $e) => $e->broadcastOn()[0]->name === "private-mission.{$mission->id}"
        && $e->broadcastAs() === 'mission.step'
        && $e->broadcastWith()['step'] === 'en_cours'
        && $e->broadcastWith()['mission_status'] === 'en_cours');
});

it('diffuse chaque changement d’état d’un paiement', function () {
    [, , $mission, $payment] = payFixture('attribuee', 'attente_fonds');
    Event::fake([PaymentUpdated::class]);

    postWebhook($this, webhookPayload($payment->id))->assertOk();

    Event::assertDispatched(PaymentUpdated::class, fn (PaymentUpdated $e) => $e->broadcastOn()[0]->name === "private-mission.{$mission->id}"
        && $e->broadcastAs() === 'payment.updated'
        && $e->broadcastWith()['status'] === 'sequestre');
});

it('prévient les responsables d’une nouvelle alerte', function () {
    [$client, , $mission] = payFixture();
    Event::fake([AlertRaised::class]);

    Sanctum::actingAs($client);
    $this->postJson("/api/v1/missions/{$mission->id}/messages", ['content' => 'Donne-moi le numéro du responsable'])
        ->assertCreated();

    Event::assertDispatched(AlertRaised::class, fn (AlertRaised $e) => $e->broadcastOn()[0]->name === 'private-moderation'
        && $e->broadcastAs() === 'alert.raised'
        && $e->broadcastWith()['type'] === 'contact_responsable'
        && ! str_contains(json_encode($e->broadcastWith()), $client->email));
});
