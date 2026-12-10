<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('webhook_events', function (Blueprint $t) {
            $t->id();
            $t->string('event_id', 128)->unique();   // filet final contre le rejeu
            $t->boolean('signature_valide');
            $t->string('empreinte_payload', 64);     // SHA-256 du corps reçu
            $t->timestampTz('recu_at')->useCurrent();
            $t->timestampTz('traite_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('webhook_events');
    }
};
