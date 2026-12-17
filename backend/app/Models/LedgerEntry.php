<?php

namespace App\Models;

use App\Domain\Payments\LedgerType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Enregistre un mouvement financier rattaché à un paiement, avec montant et référence. */
class LedgerEntry extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['payment_id', 'type', 'montant_xof', 'reference'];

    protected function casts(): array
    {
        return [
            'type' => LedgerType::class,
            'montant_xof' => 'integer',
        ];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }
}
