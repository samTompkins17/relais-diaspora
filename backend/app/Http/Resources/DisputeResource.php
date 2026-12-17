<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate les informations de suivi d’un litige sans son dossier détaillé. */
class DisputeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'payment_id' => $this->payment_id,
            'opened_by' => $this->ouvert_par,
            'reason' => $this->motif,
            'status' => $this->etat,
            'decided_by' => $this->decide_par,
            'decision' => $this->decision,
            'decided_at' => $this->decide_at,
        ];
    }
}
