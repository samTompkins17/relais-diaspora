<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('construction_milestones', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained('requests')->cascadeOnDelete();
            $t->string('libelle', 150);
            $t->unsignedBigInteger('montant_xof');
            $t->unsignedInteger('ordre');
            $t->string('statut', 20)->default('a_payer');
            $t->unsignedBigInteger('payment_id')->nullable()->unique(); // FK ajoutée avec le module paiement
            $t->timestampTz('valide_at')->nullable();
            $t->timestampsTz();
            $t->unique(['request_id', 'ordre']);
        });

        DB::statement("ALTER TABLE construction_milestones ADD CONSTRAINT milestones_statut_check
            CHECK (statut IN ('a_payer','sequestre','valide'))");
        DB::statement('ALTER TABLE construction_milestones ADD CONSTRAINT milestones_montant_check CHECK (montant_xof > 0)');
    }

    public function down(): void
    {
        Schema::dropIfExists('construction_milestones');
    }
};
