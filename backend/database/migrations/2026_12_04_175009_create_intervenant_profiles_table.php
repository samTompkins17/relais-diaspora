<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void

    {

        Schema::create('intervenant_profiles', function (Blueprint $t) {
            $t->foreignId('user_id')->primary()->constrained('users')->cascadeOnDelete();
            $t->string('type', 20);
            $t->string('statut', 20)->default('en_attente');
            $t->text('motif_rejet')->nullable();
            $t->foreignId('piece_fictive_id')->unique()->constrained('files')->restrictOnDelete();
            $t->foreignId('valide_par')->nullable()->constrained('users');
            $t->timestampTz('valide_at')->nullable();
            $t->timestampsTz();
        });

        DB::statement("ALTER TABLE intervenant_profiles ADD CONSTRAINT ip_type_check CHECK (type IN ('livreur','prestataire','gardien'))");
        DB::statement("ALTER TABLE intervenant_profiles ADD CONSTRAINT ip_statut_check CHECK (statut IN ('en_attente','valide','rejete'))");
        DB::statement("ALTER TABLE intervenant_profiles ADD CONSTRAINT ip_motif_check CHECK (statut <> 'rejete' OR motif_rejet IS NOT NULL)");


    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('intervenant_profiles');
    }
};
