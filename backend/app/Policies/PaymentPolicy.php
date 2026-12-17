<?php

namespace App\Policies;

use App\Domain\Identity\UserRole;
use App\Models\Payment;
use App\Models\User;

/** Réserve chaque opération de paiement au client ou à l’intervenant de la mission payée. */
class PaymentPolicy
{
    /** Consulter : le client ou l'intervenant de la mission payée. */
    public function view(User $user, Payment $payment): bool
    {
        return $this->client($user, $payment) || $this->intervenant($user, $payment);
    }

    /** Payer et confirmer la remise : le client de la mission. */
    public function client(User $user, Payment $payment): bool
    {
        return $user->role === UserRole::Client
            && (int) $payment->mission->serviceRequest->client_id === $user->id;
    }

    /** Confirmer la réception du versement : l'intervenant de la mission. */
    public function intervenant(User $user, Payment $payment): bool
    {
        return $user->role === UserRole::Intervenant
            && (int) $payment->mission->offer->intervenant_id === $user->id;
    }
}
