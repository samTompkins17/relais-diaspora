<?php

namespace App\Application\Admin;

/** Paramètres que l'administrateur peut modifier : [défaut, minimum, maximum]. */
/** Décrit les réglages que l’administration peut modifier et leurs bornes de validation. */
final class SettingCatalog
{
    public const INTEGERS = [
        'detection.mask_threshold' => [60, 1, 100],
        'detection.recidive_count' => [3, 1, 20],
        'detection.recidive_days' => [7, 1, 90],
        'payment.dispute_delay_hours' => [72, 1, 720],
        'call.token_ttl_seconds' => [300, 60, 3600],
    ];
}
