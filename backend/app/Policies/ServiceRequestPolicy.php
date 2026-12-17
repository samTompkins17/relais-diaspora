<?php

namespace App\Policies;

use App\Domain\Identity\UserRole;
use App\Domain\Identity\UserStatus;
use App\Domain\Requests\RequestStatus;
use App\Models\ServiceRequest;
use App\Models\User;

/** Définit la visibilité des demandes selon le rôle, la validation et la participation de l’utilisateur. */
class ServiceRequestPolicy
{
    /** Client : ses demandes. Intervenant validé : demandes publiées ou où il a une offre. */
    public function view(User $user, ServiceRequest $req): bool
    {
        if ($user->role === UserRole::Client) {
            return (int) $req->client_id === $user->id;
        }

        if ($user->role === UserRole::Intervenant && $user->statut === UserStatus::Actif) {
            return $req->statut === RequestStatus::Publiee
                || $req->offers()->where('intervenant_id', $user->id)->exists();
        }

        return false;
    }

    /** Modifier, annuler, accepter une offre : le client propriétaire uniquement. */
    public function manage(User $user, ServiceRequest $req): bool
    {
        return $user->role === UserRole::Client && (int) $req->client_id === $user->id;
    }
}
