<?php

namespace App\Models;

use App\Domain\Payments\PaymentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use LogicException;

class Payment extends Model
{
    protected $fillable = [
        'mission_id',
        'montant_xof',
        'etat',
        'cle_idempotence',
        'ref_prestataire',
        'delai_litige_at',
        'confirme_client_at',
        'confirme_intervenant_at',
    ];

    protected function casts(): array
    {
        return [
            'etat' => PaymentStatus::class,
            'montant_xof' => 'integer',
            'delai_litige_at' => 'datetime',
            'confirme_client_at' => 'datetime',
            'confirme_intervenant_at' => 'datetime',
        ];
    }

    public function mission(): BelongsTo
    {
        return $this->belongsTo(Mission::class);
    }

    public function ledgerEntries(): HasMany
    {
        return $this->hasMany(LedgerEntry::class)->orderBy('id');
    }

    public function disputes(): HasMany
    {
        return $this->hasMany(Dispute::class);
    }

    public function moveTo(PaymentStatus $next, array $attributes = []): void
    {
        if (! $this->etat->canTransitionTo($next)) {
            throw new LogicException("Transition de paiement interdite : {$this->etat->value} -> {$next->value}.");
        }

        $this->fill($attributes + ['etat' => $next]);
        $this->save();
    }
}
