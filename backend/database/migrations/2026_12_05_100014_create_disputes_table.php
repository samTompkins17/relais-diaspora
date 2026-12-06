<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('disputes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('payment_id')->constrained('payments')->restrictOnDelete();
            $t->foreignId('ouvert_par')->constrained('users')->restrictOnDelete();
            $t->text('motif');
            $t->string('etat', 10)->default('ouvert');
            $t->foreignId('decide_par')->nullable()->constrained('users');
            $t->string('decision', 15)->nullable();
            $t->timestampTz('decide_at')->nullable();
            $t->timestampTz('created_at')->useCurrent();
        });

        DB::statement("ALTER TABLE disputes ADD CONSTRAINT disputes_etat_check CHECK (etat IN ('ouvert','tranche'))");
        DB::statement("ALTER TABLE disputes ADD CONSTRAINT disputes_decision_check
            CHECK (decision IS NULL OR decision IN ('versement','remboursement'))");
        DB::statement("ALTER TABLE disputes ADD CONSTRAINT disputes_coherence_check CHECK (
            (etat = 'ouvert' AND decision IS NULL)
            OR (etat = 'tranche' AND decision IS NOT NULL AND decide_par IS NOT NULL))");
        DB::statement("CREATE UNIQUE INDEX disputes_un_ouvert_par_paiement ON disputes (payment_id) WHERE etat = 'ouvert'");
    }

    public function down(): void
    {
        Schema::dropIfExists('disputes');
    }
};
