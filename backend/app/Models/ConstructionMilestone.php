<?php

namespace App\Models;

use App\Domain\Requests\MilestoneStatus;
use Illuminate\Database\Eloquent\Model;

class ConstructionMilestone extends Model
{
    protected $fillable = ['request_id', 'libelle', 'montant_xof', 'ordre', 'statut', 'payment_id', 'valide_at'];

    protected function casts(): array
    {
        return ['statut' => MilestoneStatus::class, 'valide_at' => 'datetime'];
    }
}
