<?php

namespace App\Application\Moderation;

use App\Domain\Identity\UserStatus;
use App\Domain\Moderation\AlertDecision;
use App\Domain\Moderation\AlertStatus;
use App\Models\Alert;
use App\Models\User;
use Illuminate\Support\Facades\DB;

final class AlertService
{
    public function decide(User $responsable, Alert $alert, AlertDecision $decision): Alert
    {
        return DB::transaction(function () use ($responsable, $alert, $decision) {
            $a = Alert::whereKey($alert->id)->lockForUpdate()->firstOrFail();

            if ($a->statut !== AlertStatus::Ouverte) {
                abort(409, 'Cette alerte a déjà été traitée.');
            }

            $a->update([
                'statut' => AlertStatus::Traitee,
                'traite_par' => $responsable->id,
                'decision' => $decision,
                'traite_at' => now(),
            ]);

            // « restreindre » : un humain décide, le compte visé passe à restreint
            if ($decision === AlertDecision::Restreindre) {
                User::whereKey($a->detectionLog->user_id)->update(['statut' => UserStatus::Restreint->value]);
            }

            return $a->load('detectionLog.user');
        });
    }
}
