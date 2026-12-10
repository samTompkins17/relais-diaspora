<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('mission_id')->constrained('missions')->cascadeOnDelete();
            $t->foreignId('expediteur_id')->constrained('users')->restrictOnDelete();
            $t->text('texte_filtre');
            $t->boolean('masque')->default(false);
            $t->unsignedSmallInteger('score')->default(0);
            $t->timestampTz('created_at')->useCurrent();
            $t->index(['mission_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
    }
};
