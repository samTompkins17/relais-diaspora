<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('detection_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $t->string('source', 20);
            $t->jsonb('regles_declenchees');
            $t->unsignedSmallInteger('score');
            $t->string('decision', 20);
            $t->timestampTz('created_at')->useCurrent();
            $t->index(['user_id', 'created_at']);
        });

        DB::statement("ALTER TABLE detection_logs ADD CONSTRAINT detection_logs_source_check
            CHECK (source IN ('chat','description','profil'))");
        DB::statement("ALTER TABLE detection_logs ADD CONSTRAINT detection_logs_decision_check
            CHECK (decision IN ('autorise','masque'))");
        DB::statement('ALTER TABLE detection_logs ADD CONSTRAINT detection_logs_score_check
            CHECK (score BETWEEN 0 AND 100)');

        // Journal en ajout seul : aucune modification ni suppression possible.
        DB::unprepared(<<<'SQL'
CREATE OR REPLACE FUNCTION forbid_modification() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Table en ajout seul : % interdit', TG_OP;
END;
$$ LANGUAGE plpgsql;
SQL);
        DB::unprepared('CREATE TRIGGER detection_logs_append_only BEFORE UPDATE OR DELETE ON detection_logs
            FOR EACH ROW EXECUTE FUNCTION forbid_modification()');
    }

    public function down(): void
    {
        // la fonction forbid_modification() est conservée : elle servira à ledger_entries
        Schema::dropIfExists('detection_logs');
    }
};
