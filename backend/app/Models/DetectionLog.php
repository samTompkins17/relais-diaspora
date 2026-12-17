<?php

namespace App\Models;

use App\Domain\Moderation\DetectionDecision;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Conserve la source, le score, les règles et la décision d’une analyse de modération. */
class DetectionLog extends Model
{
    public const UPDATED_AT = null;   // journal en ajout seul

    protected $fillable = ['user_id', 'source', 'regles_declenchees', 'score', 'decision'];

    protected function casts(): array
    {
        return ['regles_declenchees' => 'array', 'decision' => DetectionDecision::class];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
}
