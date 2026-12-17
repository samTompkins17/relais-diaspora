<?php

namespace App\Models;

use App\Domain\Payments\DisputeDecision;
use App\Domain\Payments\DisputeStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Relie un paiement contesté à son motif, son ouverture et la décision du responsable. */
class Dispute extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'payment_id',
        'ouvert_par',
        'motif',
        'etat',
        'decide_par',
        'decision',
        'decide_at',
    ];

    protected function casts(): array
    {
        return [
            'etat' => DisputeStatus::class,
            'decision' => DisputeDecision::class,
            'decide_at' => 'datetime',
        ];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    public function opener(): BelongsTo
    {
        return $this->belongsTo(User::class, 'ouvert_par');
    }

    public function decider(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decide_par');
    }
}
