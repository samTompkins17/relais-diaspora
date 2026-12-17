<?php

namespace App\Policies;

use App\Domain\Identity\UserRole;
use App\Models\Mission;
use App\Models\User;

/** Limite la consultation et les actions métier aux participants de la mission concernés. */
class MissionPolicy
{
    /** Consulter : le client ou l'intervenant de la mission. */
    public function view(User $user, Mission $mission): bool
    {
        return $this->isClient($user, $mission) || $this->isIntervenant($user, $mission);
    }

    /** Déclarer une étape, valider la livraison : l'intervenant de la mission. */
    public function work(User $user, Mission $mission): bool
    {
        return $this->isIntervenant($user, $mission);
    }

    /** Régénérer le code de remise : le client de la mission. */
    public function owner(User $user, Mission $mission): bool
    {
        return $this->isClient($user, $mission);
    }

    private function isClient(User $user, Mission $mission): bool
    {
        return $user->role === UserRole::Client
            && (int) $mission->serviceRequest->client_id === $user->id;
    }

    private function isIntervenant(User $user, Mission $mission): bool
    {
        return $user->role === UserRole::Intervenant
            && (int) $mission->offer->intervenant_id === $user->id;
    }
}
