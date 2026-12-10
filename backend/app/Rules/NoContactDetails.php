<?php

namespace App\Rules;

use App\Application\Moderation\ContactDetector;
use App\Application\Moderation\SettingService;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Refuse un texte qui contient des coordonnées (numéro, e-mail, réseau social, lien…). */
final class NoContactDetails implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $score = app(ContactDetector::class)->analyze((string) $value)->score;

        if ($score >= app(SettingService::class)->int('detection.mask_threshold', 60)) {
            $fail('Le champ :attribute ne doit contenir aucune coordonnée personnelle.');
        }
    }
}
