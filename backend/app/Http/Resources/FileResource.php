<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Expose les métadonnées d’un fichier sans révéler son chemin de stockage privé. */
class FileResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id, 'type' => $this->type, 'mime' => $this->mime,
            'size' => $this->taille, 'created_at' => $this->created_at
        ];

    }
}
