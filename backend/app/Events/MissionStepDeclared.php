<?php

namespace App\Events;

use App\Http\Resources\MissionStepResource;
use App\Models\MissionStep;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/** Notifie les participants qu’une étape de mission a été enregistrée. */
class MissionStepDeclared implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public MissionStep $step) {}

    /** @return list<PrivateChannel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel("mission.{$this->step->mission_id}")];
    }

    public function broadcastAs(): string
    {
        return 'mission.step';
    }

    public function broadcastWith(): array
    {
        $this->step->loadMissing('mission');

        $payload = (new MissionStepResource($this->step))->resolve()
            + ['mission_status' => $this->step->mission->statut];

        return json_decode(json_encode($payload), true);
    }
}
