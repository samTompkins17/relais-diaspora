<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate l’état et les références publiques d’un paiement. */
class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'mission_id' => $this->mission_id,
            'milestone_id' => null,   // paiement par jalon : module S
            'amount' => $this->montant_xof,
            'currency' => 'XOF',
            'status' => $this->etat,
            'provider_reference' => $this->ref_prestataire,
            'confirmed_client_at' => $this->confirme_client_at,
            'confirmed_intervenant_at' => $this->confirme_intervenant_at,
            'confirmation_deadline_at' => $this->delai_litige_at,
        ];
    }
}
