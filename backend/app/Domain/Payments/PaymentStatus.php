<?php

namespace App\Domain\Payments;

enum PaymentStatus: string
{
    case Initie = 'initie';
    case AttenteFonds = 'attente_fonds';
    case Echec = 'echec';
    case Sequestre = 'sequestre';
    case VersementEnvoye = 'versement_envoye';
    case AttenteConfirmation = 'attente_confirmation';
    case Cloture = 'cloture';
    case Litige = 'litige';
    case Rembourse = 'rembourse';

    /** @return list<self> Transitions autorisées depuis cet état (machine à états contrôlée côté serveur). */
    public function allowedNext(): array
    {
        return match ($this) {
            self::Initie => [self::AttenteFonds],
            self::AttenteFonds => [self::Sequestre, self::Echec],
            self::Sequestre => [self::VersementEnvoye, self::Litige],
            self::VersementEnvoye => [self::AttenteConfirmation],
            self::AttenteConfirmation => [self::Cloture, self::Litige],
            self::Litige => [self::VersementEnvoye, self::Rembourse],
            // un paiement échoué n'est jamais rouvert : une nouvelle tentative crée un nouveau paiement
            self::Echec, self::Cloture, self::Rembourse => [],
        };
    }

    public function canTransitionTo(self $to): bool
    {
        return in_array($to, $this->allowedNext(), true);
    }
}
