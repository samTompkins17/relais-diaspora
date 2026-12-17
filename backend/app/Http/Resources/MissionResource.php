<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate les champs communs d’une mission pour les réponses de l’API. */
class MissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'request_id' => $this->request_id,
            'offer_id' => $this->offer_id,
            'status' => $this->statut,
            'code_used_at' => $this->code_utilise_at,
            'closed_at' => $this->cloturee_at,
            // Résumés ajoutés quand les relations sont chargées (liste des missions) :
            // évite à l'intervenant de rappeler les endpoints demande/offre pour « Mes offres ».
            'request' => $this->whenLoaded('serviceRequest', fn () => [
                'id' => $this->serviceRequest->id,
                'title' => $this->serviceRequest->titre,
                'type' => $this->serviceRequest->type,
                'status' => $this->serviceRequest->statut,
            ]),
            'offer' => $this->whenLoaded('offer', fn () => [
                'id' => $this->offer->id,
                'price' => $this->offer->prix_xof,
                'estimated_delay_hours' => $this->offer->delai_h,
                'status' => $this->offer->statut,
            ]),
        ];
    }
}
