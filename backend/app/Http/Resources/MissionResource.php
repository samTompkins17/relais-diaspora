<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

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
        ];
    }
}
