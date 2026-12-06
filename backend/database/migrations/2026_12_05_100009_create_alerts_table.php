<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('alerts', function (Blueprint $t) {
            $t->id();
            $t->string('type', 30);
            $t->foreignId('detection_log_id')->unique()->constrained('detection_logs')->restrictOnDelete();
            $t->string('statut', 20)->default('ouverte');
            $t->foreignId('traite_par')->nullable()->constrained('users');
            $t->string('decision', 20)->nullable();
            $t->timestampTz('traite_at')->nullable();
            $t->timestampTz('created_at')->useCurrent();
        });

        DB::statement("ALTER TABLE alerts ADD CONSTRAINT alerts_type_check
            CHECK (type IN ('contact_responsable','contournement','numero_fragmente','recidive'))");
        DB::statement("ALTER TABLE alerts ADD CONSTRAINT alerts_statut_check
            CHECK (statut IN ('ouverte','traitee'))");
        DB::statement("ALTER TABLE alerts ADD CONSTRAINT alerts_decision_check
            CHECK (decision IS NULL OR decision IN ('ignorer','avertir','restreindre'))");
        DB::statement("ALTER TABLE alerts ADD CONSTRAINT alerts_coherence_check CHECK (
            (statut = 'ouverte' AND decision IS NULL)
            OR (statut = 'traitee' AND decision IS NOT NULL AND traite_par IS NOT NULL))");
    }

    public function down(): void
    {
        Schema::dropIfExists('alerts');
    }
};
