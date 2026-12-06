<?php

namespace App\Application\Moderation;

use App\Models\Setting;

final class SettingService
{
    /** Paramètre modifiable par l'administrateur, avec valeur par défaut. */
    public function int(string $key, int $default): int
    {
        $value = Setting::query()->whereKey($key)->value('valeur');

        return is_numeric($value) ? (int) $value : $default;
    }
}
