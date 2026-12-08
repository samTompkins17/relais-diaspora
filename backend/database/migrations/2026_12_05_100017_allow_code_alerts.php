<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Alerte après 3 codes de remise erronés : nouvelle source de détection et nouveau type d'alerte. */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE detection_logs DROP CONSTRAINT detection_logs_source_check');
        DB::statement("ALTER TABLE detection_logs ADD CONSTRAINT detection_logs_source_check
            CHECK (source IN ('chat','description','profil','code'))");

        DB::statement('ALTER TABLE alerts DROP CONSTRAINT alerts_type_check');
        DB::statement("ALTER TABLE alerts ADD CONSTRAINT alerts_type_check
            CHECK (type IN ('contact_responsable','contournement','numero_fragmente','recidive','code_remise'))");
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE alerts DROP CONSTRAINT alerts_type_check');
        DB::statement("ALTER TABLE alerts ADD CONSTRAINT alerts_type_check
            CHECK (type IN ('contact_responsable','contournement','numero_fragmente','recidive'))");

        DB::statement('ALTER TABLE detection_logs DROP CONSTRAINT detection_logs_source_check');
        DB::statement("ALTER TABLE detection_logs ADD CONSTRAINT detection_logs_source_check
            CHECK (source IN ('chat','description','profil'))");
    }
};
