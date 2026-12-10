<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('admin_audit_logs', function (Blueprint $t) {
            $t->id();
            $t->foreignId('admin_id')->constrained('users')->restrictOnDelete();   // qui
            $t->string('action', 50);                                              // quoi
            $t->string('cible', 100);
            $t->jsonb('avant')->nullable();                                        // avant
            $t->jsonb('apres')->nullable();                                        // après
            $t->timestampTz('created_at')->useCurrent();                           // quand
            $t->index('created_at');
        });

        // Journal en ajout seul, comme detection_logs et ledger_entries.
        DB::unprepared(<<<'SQL'
CREATE OR REPLACE FUNCTION forbid_modification() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Table en ajout seul : % interdit', TG_OP;
END;
$$ LANGUAGE plpgsql;
SQL);
        DB::unprepared('CREATE TRIGGER admin_audit_logs_append_only BEFORE UPDATE OR DELETE ON admin_audit_logs
            FOR EACH ROW EXECUTE FUNCTION forbid_modification()');
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_audit_logs');
    }
};
