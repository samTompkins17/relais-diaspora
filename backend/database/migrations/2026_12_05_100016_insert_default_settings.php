<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Données initiales : seuils de détection, délai de litige (72 h), durée du jeton d'appel. */
return new class extends Migration
{
    private const DEFAULTS = [
        'detection.mask_threshold' => '60',
        'detection.recidive_count' => '3',
        'detection.recidive_days' => '7',
        'payment.dispute_delay_hours' => '72',
        'call.token_ttl_seconds' => '300',
    ];

    public function up(): void
    {
        foreach (self::DEFAULTS as $cle => $valeur) {
            DB::table('settings')->insertOrIgnore(['cle' => $cle, 'valeur' => $valeur]);
        }
    }

    public function down(): void
    {
        DB::table('settings')->whereIn('cle', array_keys(self::DEFAULTS))->delete();
    }
};
