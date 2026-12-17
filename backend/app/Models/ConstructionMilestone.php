<?php

namespace App\Models;

use App\Domain\Requests\MilestoneStatus;
use Illuminate\Database\Eloquent\Model;

/** Porte le montant, l’ordre et le suivi de validation d’un jalon de construction. */
class ConstructionMilestone extends Model
{
    protected $fillable = ['request_id', 'libelle', 'montant_xof', 'ordre', 'statut', 'payment_id', 'valide_at'];

    protected function casts(): array
    {
        return ['statut' => MilestoneStatus::class, 'valide_at' => 'datetime'];
    }
}
