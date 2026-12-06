<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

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
