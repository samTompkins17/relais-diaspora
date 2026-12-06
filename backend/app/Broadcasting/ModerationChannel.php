<?php

namespace App\Broadcasting;

use App\Domain\Identity\UserRole;
use App\Models\User;

/** Canal privé de supervision : les responsables uniquement. */
class ModerationChannel
{
    public function join(User $user): bool
    {
        return $user->role === UserRole::Responsable;
    }
}
