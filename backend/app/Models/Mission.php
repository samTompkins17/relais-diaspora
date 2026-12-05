<?php

namespace App\Models;

use App\Domain\Missions\MissionStatus;
use Illuminate\Database\Eloquent\Model;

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
}
