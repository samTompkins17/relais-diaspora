<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Trace les webhooks reçus, leur empreinte et leur état de traitement ou de rejet. */
class WebhookEvent extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'event_id',
        'signature_valide',
        'empreinte_payload',
        'recu_at',
        'traite_at',
    ];

    protected function casts(): array
    {
        return [
            'signature_valide' => 'boolean',
            'recu_at' => 'datetime',
            'traite_at' => 'datetime',
        ];
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class, 'payment_id');
    }
}
