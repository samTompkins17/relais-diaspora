<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Expose le texte filtré du message et ses métadonnées de modération. */
class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'mission_id' => $this->mission_id,
            'content' => $this->texte_filtre,
            'masked' => $this->masque,
            'sender' => ['id' => $this->sender->id, 'pseudonym' => $this->sender->pseudonyme],
            'created_at' => $this->created_at,
        ];
    }
}
