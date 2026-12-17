<?php

namespace App\Models;

use App\Domain\Payments\PaymentStatus;
use App\Events\PaymentUpdated;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Porte l’état du paiement et contrôle ses transitions métier avant leur persistance. */
class Payment extends Model
{
    protected $fillable = [
        'mission_id', 'montant_xof', 'etat', 'cle_idempotence', 'ref_prestataire',
        'delai_litige_at', 'confirme_client_at', 'confirme_intervenant_at',
    ];

    protected function casts(): array
    {
        return [
            'etat' => PaymentStatus::class,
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
        return $this->hasMany(LedgerEntry::class);
    }

    /** Seul point de passage pour changer d'état : une transition non prévue est refusée (409). */
    public function moveTo(PaymentStatus $to, array $extra = []): void
    {
        if (! $this->etat->canTransitionTo($to)) {
            abort(409, "Transition de paiement interdite : {$this->etat->value} vers {$to->value}.");
        }

        $this->forceFill($extra + ['etat' => $to])->save();
    }

    protected static function booted(): void
    {
        // création, puis chaque changement d'état : les deux parties de la mission sont prévenues
        static::saved(function (Payment $payment) {
            if ($payment->wasRecentlyCreated || $payment->wasChanged('etat')) {
                event(new PaymentUpdated($payment));
            }
        });
    }
}
