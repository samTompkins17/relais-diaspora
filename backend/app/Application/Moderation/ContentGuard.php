<?php

namespace App\Application\Moderation;

use App\Domain\Moderation\AlertStatus;
use App\Domain\Moderation\AlertType;
use App\Domain\Moderation\DetectionDecision;
use App\Models\Alert;
use App\Models\DetectionLog;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Analyse côté serveur les textes publiés (demandes, commentaires) avant leur diffusion. */
final class ContentGuard
{
    public function __construct(
        private readonly ContactDetector $detector,
        private readonly SettingService $settings,
    ) {}

    /** @param array<string, mixed> $fields nom du champ => texte */
    public function assertClean(User $user, string $source, array $fields): void
    {
        $threshold = $this->settings->int('detection.mask_threshold', 60);
        $errors = [];
        $rules = [];
        $score = 0;

        foreach ($fields as $name => $text) {
            if (! is_string($text) || trim($text) === '') {
                continue;
            }

            $result = $this->detector->analyze($text);
            if ($result->score >= $threshold) {
                $errors[$name] = ['Les coordonnées personnelles (numéro, e-mail, réseau social, lien) sont interdites sur la plateforme.'];
                $rules = array_values(array_unique([...$rules, ...$result->rules]));
                $score = max($score, $result->score);
            }
        }

        if ($errors === []) {
            return;
        }

        DB::transaction(function () use ($user, $source, $rules, $score) {
            $log = DetectionLog::create([
                'user_id' => $user->id,
                'source' => $source,
                'regles_declenchees' => $rules,
                'score' => $score,
                'decision' => DetectionDecision::Masque,
            ]);

            $type = match (true) {
                in_array('contact_responsable', $rules, true) => AlertType::ContactResponsable,
                in_array('contournement', $rules, true) => AlertType::Contournement,
                default => null,
            };

            if ($type) {
                Alert::create(['type' => $type, 'detection_log_id' => $log->id, 'statut' => AlertStatus::Ouverte]);
            }
        });

        throw ValidationException::withMessages($errors);
    }
}
