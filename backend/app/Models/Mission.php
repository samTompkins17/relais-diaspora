<?php

namespace App\Models;

use App\Domain\Missions\MissionStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Relie la demande à l’offre retenue et porte l’avancement ainsi que le hash du code de remise. */
class Mission extends Model
{
    protected $fillable = ['request_id', 'offer_id', 'statut', 'code_remise_hash', 'code_utilise_at', 'cloturee_at'];

    protected $hidden = ['code_remise_hash'];

    protected function casts(): array
    {
        return [
            'statut' => MissionStatus::class,
            'code_utilise_at' => 'datetime',
            'cloturee_at' => 'datetime',
        ];
    }

    public function serviceRequest(): BelongsTo { return $this->belongsTo(ServiceRequest::class, 'request_id'); }

    public function offer(): BelongsTo { return $this->belongsTo(Offer::class, 'offer_id'); }

    public function steps(): HasMany { return $this->hasMany(MissionStep::class, 'mission_id')->orderBy('id'); }
}
