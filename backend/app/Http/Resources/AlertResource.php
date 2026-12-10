<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AlertResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'detection_log_id' => $this->detection_log_id,
            'status' => $this->statut,
            'handled_by' => $this->traite_par,
            'decision' => $this->decision,
            'handled_at' => $this->traite_at,
            // extension du contrat : de quoi examiner la détection liée (pseudonyme seulement)
            'detection' => $this->whenLoaded('detectionLog', fn () => [
                'user_id' => $this->detectionLog->user_id,
                'pseudonym' => $this->detectionLog->user->pseudonyme,
                'source' => $this->detectionLog->source,
                'rules' => $this->detectionLog->regles_declenchees,
                'score' => $this->detectionLog->score,
                'decision' => $this->detectionLog->decision,
                'created_at' => $this->detectionLog->created_at,
            ]),
        ];
    }
}
