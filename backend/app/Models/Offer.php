<?php

namespace App\Models;

use App\Domain\Requests\OfferStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Représente la proposition tarifaire et de délai d’un intervenant sur une demande. */
class Offer extends Model
{
    protected $fillable = ['request_id', 'intervenant_id', 'prix_xof', 'delai_h', 'statut'];

    protected function casts(): array { return ['statut' => OfferStatus::class]; }

    public function serviceRequest(): BelongsTo { return $this->belongsTo(ServiceRequest::class, 'request_id'); }

    public function intervenant(): BelongsTo { return $this->belongsTo(User::class, 'intervenant_id'); }
}
