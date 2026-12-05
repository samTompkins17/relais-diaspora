<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mission_steps', function (Blueprint $t) {
            $t->id();
            $t->foreignId('mission_id')->constrained('missions')->cascadeOnDelete();
            $t->string('statut', 20);
            $t->text('note')->nullable();
            $t->foreignId('fichier_id')->nullable()->unique()->constrained('files')->restrictOnDelete();
            $t->foreignId('cree_par')->constrained('users')->restrictOnDelete();
            $t->timestampTz('created_at')->useCurrent();
            $t->index(['mission_id', 'id']);
        });

        DB::statement("ALTER TABLE mission_steps ADD CONSTRAINT mission_steps_statut_check
            CHECK (statut IN ('en_cours','preuve_deposee','en_route','livree'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('mission_steps');
    }
};
