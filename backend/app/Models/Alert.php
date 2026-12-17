<?php

namespace App\Models;

use App\Domain\Moderation\AlertDecision;
use App\Domain\Moderation\AlertStatus;
use App\Domain\Moderation\AlertType;
use App\Events\AlertRaised;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Représente une alerte de modération et son attribution à un responsable pour traitement. */
class Alert extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['type', 'detection_log_id', 'statut', 'traite_par', 'decision', 'traite_at'];

    protected function casts(): array
    {
        return [
            'type' => AlertType::class,
            'statut' => AlertStatus::class,
            'decision' => AlertDecision::class,
            'traite_at' => 'datetime',
        ];
    }

    public function detectionLog(): BelongsTo
    {
        return $this->belongsTo(DetectionLog::class, 'detection_log_id');
    }

    protected static function booted(): void
    {
        static::created(fn (Alert $alert) => event(new AlertRaised($alert)));
    }
}
