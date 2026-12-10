<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('offers', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained('requests')->cascadeOnDelete();
            $t->foreignId('intervenant_id')->constrained('users')->restrictOnDelete();
            $t->unsignedBigInteger('prix_xof');
            $t->unsignedInteger('delai_h');
            $t->string('statut', 20)->default('proposee');
            $t->timestampsTz();
            $t->unique(['request_id', 'intervenant_id']);
        });

        DB::statement("ALTER TABLE offers ADD CONSTRAINT offers_statut_check
            CHECK (statut IN ('proposee','retenue','cloturee'))");
        DB::statement('ALTER TABLE offers ADD CONSTRAINT offers_valeurs_check
            CHECK (prix_xof > 0 AND delai_h >= 1)');

        Schema::table('requests', function (Blueprint $t) {
            $t->foreign('offre_choisie_id')->references('id')->on('offers')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('requests', fn (Blueprint $t) => $t->dropForeign(['offre_choisie_id']));
        Schema::dropIfExists('offers');
    }
};
