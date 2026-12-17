<?php

namespace App\Events;

use App\Http\Resources\AlertResource;
use App\Models\Alert;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/** Signale après validation transactionnelle l’ouverture d’une alerte aux abonnés autorisés. */
class AlertRaised implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Alert $alert) {}

    /** @return list<PrivateChannel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('moderation')];
    }

    public function broadcastAs(): string
    {
        return 'alert.raised';
    }

    public function broadcastWith(): array
    {
        $this->alert->loadMissing('detectionLog.user');

        return json_decode(json_encode((new AlertResource($this->alert))->resolve()), true);
    }
}
