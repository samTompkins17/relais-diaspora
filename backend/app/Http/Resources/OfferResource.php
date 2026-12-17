<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate une offre et, si elle est chargée, les informations publiques de l’intervenant. */
class OfferResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'request_id' => $this->request_id,
            'intervenant_id' => $this->intervenant_id,
            'intervenant_pseudonym' => $this->intervenant?->pseudonyme,
            'price' => $this->prix_xof,
            'estimated_delay_hours' => $this->delai_h,
            'status' => $this->statut,
            'created_at' => $this->created_at,
        ];
    }
}
