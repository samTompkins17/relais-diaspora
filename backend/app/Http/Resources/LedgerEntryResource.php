<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate une écriture du journal des mouvements liés à un paiement. */
class LedgerEntryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'payment_id' => $this->payment_id,
            'type' => $this->type,
            'amount' => $this->montant_xof,
            'reference' => $this->reference,
            'created_at' => $this->created_at,
        ];
    }
}
