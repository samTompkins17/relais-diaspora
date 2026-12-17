<?php

namespace App\Application\Moderation;

use App\Models\Setting;

/** Lit les réglages de modération avec leurs valeurs de repli lorsque la base n’en contient pas. */
final class SettingService
{
    /** Paramètre modifiable par l'administrateur, avec valeur par défaut. */
    public function int(string $key, int $default): int
    {
        $value = Setting::query()->whereKey($key)->value('valeur');

        return is_numeric($value) ? (int) $value : $default;
    }
}
