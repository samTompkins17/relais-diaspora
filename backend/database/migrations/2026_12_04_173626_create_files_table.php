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
        Schema::create('files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('proprietaire_id')->constrained('users')->restrictOnDelete();
            $table->string('chemin');
            $table->string('mime', 100);
            $table->unsignedInteger('taille');
            $table->string('type', 20);
            $table->timestampsTz();
        });

        DB::statement("ALTER TABLE files ADD CONSTRAINT files_type_check CHECK (type IN ('piece_identite', 'preuve_etape', 'recu_achat'))");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('files');
    }
};
