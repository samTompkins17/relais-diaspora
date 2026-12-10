<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ledger_entries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payment_id')->constrained('payments')->restrictOnDelete();
            $t->string('type', 20);
            $t->unsignedBigInteger('montant_xof');
            $t->string('reference', 100);
            $t->timestampTz('created_at')->useCurrent();
            $t->unique(['payment_id', 'type']);   // une écriture de chaque type par paiement
        });

        DB::statement("ALTER TABLE ledger_entries ADD CONSTRAINT ledger_type_check
            CHECK (type IN ('sequestre','sortie_intervenant','remboursement'))");
        DB::statement('ALTER TABLE ledger_entries ADD CONSTRAINT ledger_montant_check CHECK (montant_xof > 0)');

        // Journal d'écritures jamais modifié ni supprimé.
        DB::unprepared(<<<'SQL'
CREATE OR REPLACE FUNCTION forbid_modification() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'Table en ajout seul : % interdit', TG_OP;
END;
$$ LANGUAGE plpgsql;
SQL);
        DB::unprepared('CREATE TRIGGER ledger_entries_append_only BEFORE UPDATE OR DELETE ON ledger_entries
            FOR EACH ROW EXECUTE FUNCTION forbid_modification()');
    }

    public function down(): void
    {
        Schema::dropIfExists('ledger_entries');
    }
};
