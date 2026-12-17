<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate l’état du dossier intervenant et ses métadonnées de validation. */
class IntervenantProfileResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'user_id' => $this->user_id,
            'pseudonym' => $this->whenLoaded('user', fn () => $this->user->pseudonyme),
            'specialty_type' => $this->type,
            'document_file_id' => $this->piece_fictive_id,
            'status' => $this->statut,
            'rejection_reason' => $this->motif_rejet,
            'validated_by' => $this->valide_par,
            'validated_at' => $this->valide_at,
        ];
    }
}
