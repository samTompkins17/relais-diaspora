<?php

namespace App\Broadcasting;

use App\Models\Mission;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

/** Canal privé d'une mission : son client et son intervenant, personne d'autre. */
class MissionChannel
{
    public function join(User $user, int $missionId): bool
    {
        $mission = Mission::with('serviceRequest', 'offer')->find($missionId);

        return $mission !== null && Gate::forUser($user)->allows('view', $mission);
    }
}
