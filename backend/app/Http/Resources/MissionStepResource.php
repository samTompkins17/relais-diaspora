<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate une étape d’historique de mission et sa preuve éventuelle. */
class MissionStepResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'mission_id' => $this->mission_id,
            'step' => $this->statut,
            'note' => $this->note,
            'file_id' => $this->fichier_id,
            'created_by' => $this->cree_par,
            'created_at' => $this->created_at,
        ];
    }
}
