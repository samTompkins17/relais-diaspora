<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate un avis et son auteur selon les relations déjà chargées. */
class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'mission_id' => $this->mission_id,
            'author_id' => $this->auteur_id,
            'author_pseudonym' => $this->author->pseudonyme,
            'intervenant_id' => $this->getAttribute('intervenant_id'),
            'rating' => $this->note,
            'comment' => $this->commentaire,
            'created_at' => $this->created_at,
        ];
    }
}
