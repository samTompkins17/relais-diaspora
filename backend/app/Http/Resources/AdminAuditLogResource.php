<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate les traces d’audit exposées aux administrateurs. */
class AdminAuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'admin_id' => $this->admin_id,
            'action' => $this->action,
            'target' => $this->cible,
            'before' => $this->avant,
            'after' => $this->apres,
            'created_at' => $this->created_at,
        ];
    }
}
