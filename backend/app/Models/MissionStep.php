<?php

namespace App\Models;

use App\Domain\Missions\MissionStatus;
use App\Events\MissionStepDeclared;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Historise une étape de mission, son auteur et la preuve éventuellement jointe. */
class MissionStep extends Model
{
    public const UPDATED_AT = null;   // seule created_at existe

    protected $fillable = ['mission_id', 'statut', 'note', 'fichier_id', 'cree_par'];

    protected function casts(): array
    {
        return ['statut' => MissionStatus::class];
    }

    public function mission(): BelongsTo
    {
        return $this->belongsTo(Mission::class, 'mission_id');
    }

    protected static function booted(): void
    {
        static::created(fn (MissionStep $step) => event(new MissionStepDeclared($step)));
    }
}
