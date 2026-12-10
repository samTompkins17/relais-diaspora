<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('missions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->unique()->constrained('requests')->restrictOnDelete();
            $t->foreignId('offer_id')->unique()->constrained('offers')->restrictOnDelete();
            $t->string('statut', 20)->default('attribuee');
            $t->string('code_remise_hash');
            $t->timestampTz('code_utilise_at')->nullable();
            $t->timestampTz('cloturee_at')->nullable();
            $t->timestampsTz();
        });

        DB::statement("ALTER TABLE missions ADD CONSTRAINT missions_statut_check CHECK (statut IN
            ('attribuee','en_cours','preuve_deposee','en_route','livree','confirmee','annulee'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('missions');
    }
};
