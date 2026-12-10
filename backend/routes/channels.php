<?php

use App\Broadcasting\MissionChannel;
use App\Broadcasting\ModerationChannel;
use Illuminate\Support\Facades\Broadcast;

// Canaux privés : l'abonnement est autorisé par ces classes (testables sans WebSocket).
Broadcast::channel('mission.{missionId}', MissionChannel::class);
Broadcast::channel('moderation', ModerationChannel::class);
