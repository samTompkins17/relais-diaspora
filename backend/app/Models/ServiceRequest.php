<?php

namespace App\Models;

use App\Domain\Requests\RequestStatus;
use App\Domain\Requests\RequestType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Demande typée du client, reliée à ses offres et aux éléments propres à son type. */
class ServiceRequest extends Model
{
    protected $table = 'requests';

    protected $fillable = [
        'client_id', 'type', 'titre', 'description', 'lieu', 'delai_at', 'budget_max_xof',
        'statut', 'offre_choisie_id', 'categorie', 'rendez_vous_at', 'periode_debut',
        'periode_fin', 'adresse', 'devis_xof',
    ];

    protected function casts(): array
    {
        return [
            'type' => RequestType::class,
            'statut' => RequestStatus::class,
            'delai_at' => 'datetime',
            'rendez_vous_at' => 'datetime',
            'periode_debut' => 'date',
            'periode_fin' => 'date',
        ];
    }

    public function client(): BelongsTo { return $this->belongsTo(User::class, 'client_id'); }

    public function items(): HasMany { return $this->hasMany(RequestItem::class, 'request_id'); }

    public function offers(): HasMany { return $this->hasMany(Offer::class, 'request_id'); }

    public function chosenOffer(): BelongsTo { return $this->belongsTo(Offer::class, 'offre_choisie_id'); }

    public function milestones(): HasMany
    {
        return $this->hasMany(ConstructionMilestone::class, 'request_id')->orderBy('ordre');
    }
}
