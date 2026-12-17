<?php

namespace App\Application\Moderation;

use App\Domain\Identity\UserStatus;
use App\Domain\Moderation\AlertStatus;
use App\Domain\Moderation\AlertType;
use App\Domain\Moderation\DetectionDecision;
use App\Models\Alert;
use App\Models\DetectionLog;
use App\Models\Message;
use App\Models\Mission;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

/** Filtre les messages avant stockage et diffuse uniquement le texte conservé par la modération. */
final class MessageService
{
    public const MASKED_TEXT = '[message masqué : coordonnées détectées]';

    public function __construct(
        private readonly ContactDetector $detector,
        private readonly SettingService $settings,
    ) {
    }

    public function send(User $sender, Mission $mission, string $content): Message
    {
        if ($sender->statut === UserStatus::Restreint) {
            abort(403, 'Votre compte est restreint : l’envoi de messages est suspendu.');
        }

        $result = $this->detector->analyze($content);
        [$rules, $score] = $this->checkSplitNumber($sender, $mission, $content, $result->rules, $result->score);

        $masked = $score >= $this->settings->int('detection.mask_threshold', 60);

        return DB::transaction(function () use ($sender, $mission, $content, $rules, $score, $masked) {
            // Créer d'abord le message pour avoir son ID
            $message = Message::create([
                'mission_id' => $mission->id,
                'expediteur_id' => $sender->id,
                'texte_filtre' => $masked ? self::MASKED_TEXT : $content,
                'masque' => $masked,
                'score' => $score,
            ])->load('sender');

            $log = DetectionLog::create([
                'user_id' => $sender->id,
                'source' => 'chat',
                'regles_declenchees' => array_merge($rules, ['message_id' => $message->id]),
                'score' => $score,
                'decision' => $masked ? DetectionDecision::Masque : DetectionDecision::Autorise,
            ]);

            $alertType = $this->alertType($rules, $masked && $this->isRecidivist($sender));
            if ($alertType) {
                Alert::create([
                    'type' => $alertType,
                    'detection_log_id' => $log->id,
                    'statut' => AlertStatus::Ouverte,
                ]);
            }

            // le texte d'origine n'est jamais stocké ni diffusé lorsqu'il est masqué
            return $message;
        });
    }

    /**
     * Numéro coupé en plusieurs messages : les chiffres des derniers messages sont gardés
     * dans Redis (detect:{user_id}:{mission_id}, 10 minutes).
     *
     * @return array{0: list<string>, 1: int}
     */
    private function checkSplitNumber(User $sender, Mission $mission, string $content, array $rules, int $score): array
    {
        $digits = $this->detector->digitsOf($content);
        if ($digits === '' || strlen($digits) > 10) {
            return [$rules, $score];
        }

        $key = "detect:{$sender->id}:{$mission->id}";
        $previous = implode('', Redis::lrange($key, 0, -1));

        if ($this->detector->completesSplitNumber($previous, $digits)) {
            $rules[] = 'numero_fragmente';
            $score = min(100, $score + 100);
        }

        Redis::rpush($key, $digits);
        Redis::ltrim($key, -4, -1);
        Redis::expire($key, 600);

        return [$rules, $score];
    }

    /** Récidive : N détections masquées sur D jours (paramétrables), une alerte ouverte à la fois. */
    private function isRecidivist(User $sender): bool
    {
        $limit = $this->settings->int('detection.recidive_count', 3);
        $days = $this->settings->int('detection.recidive_days', 7);

        $count = DetectionLog::where('user_id', $sender->id)
            ->where('decision', DetectionDecision::Masque->value)
            ->where('created_at', '>=', now()->subDays($days))
            ->count();

        if ($count < $limit) {
            return false;
        }

        return ! Alert::where('type', AlertType::Recidive->value)
            ->where('statut', AlertStatus::Ouverte->value)
            ->whereHas('detectionLog', fn ($q) => $q->where('user_id', $sender->id))
            ->exists();
    }

    /** Une seule alerte par détection : on garde la plus grave. */
    private function alertType(array $rules, bool $recidive): ?AlertType
    {
        return match (true) {
            $recidive => AlertType::Recidive,
            in_array('numero_fragmente', $rules, true) => AlertType::NumeroFragmente,
            in_array('contact_responsable', $rules, true) => AlertType::ContactResponsable,
            in_array('contournement', $rules, true) => AlertType::Contournement,
            default => null,
        };
    }
}
