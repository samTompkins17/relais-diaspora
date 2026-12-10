<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('request_items', function (Blueprint $t) {
            $t->foreignId('request_id')->constrained('requests')->cascadeOnDelete();
            $t->string('libelle', 150);
            $t->unsignedInteger('quantite');
            $t->primary(['request_id', 'libelle']);
        });

        DB::statement('ALTER TABLE request_items ADD CONSTRAINT request_items_quantite_check CHECK (quantite >= 1)');
    }

    public function down(): void
    {
        Schema::dropIfExists('request_items');
    }
};
