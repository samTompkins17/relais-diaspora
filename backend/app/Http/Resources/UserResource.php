<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

//Le UserResource decide ce que l'API renvoie pour un utilisateur. Il transforme les données de l'utilisateur en un format JSON approprié pour la réponse de l'API.
class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            // Définir les champs à inclure dans la réponse JSON pour l'utilisateur
            'id' => $this->id,
            'role' => $this->role,
            'pseudonyme' => $this->pseudonyme,
            'statut' => $this->statut,
            'consentement_at' => $this->consentement_at,
        ];
    }
}
