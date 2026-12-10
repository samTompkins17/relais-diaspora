<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $t) {
            $t->id();
            $t->foreignId('mission_id')->constrained('missions')->restrictOnDelete();
            $t->foreignId('auteur_id')->constrained('users')->restrictOnDelete();
            $t->unsignedSmallInteger('note');
            $t->text('commentaire')->nullable();
            $t->timestampTz('created_at')->useCurrent();
            $t->unique(['mission_id', 'auteur_id']);   // un avis par auteur et par mission
        });

        DB::statement('ALTER TABLE reviews ADD CONSTRAINT reviews_note_check CHECK (note BETWEEN 1 AND 5)');
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};
