<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('requests', function (Blueprint $t) {
            $t->id();
            $t->foreignId('client_id')->constrained('users')->restrictOnDelete();
            $t->string('type', 20);
            $t->string('titre', 150);
            $t->text('description');
            $t->string('lieu', 255)->nullable();
            $t->timestampTz('delai_at')->nullable();
            $t->unsignedBigInteger('budget_max_xof')->nullable();
            $t->string('statut', 20)->default('publiee');
            $t->unsignedBigInteger('offre_choisie_id')->nullable(); // FK ajoutée avec la table offers
            $t->string('categorie', 100)->nullable();
            $t->timestampTz('rendez_vous_at')->nullable();
            $t->date('periode_debut')->nullable();
            $t->date('periode_fin')->nullable();
            $t->string('adresse', 255)->nullable();
            $t->unsignedBigInteger('devis_xof')->nullable();
            $t->timestampsTz();
            $t->index(['client_id', 'statut']);
            $t->index(['statut', 'type']);
        });

        DB::statement("ALTER TABLE requests ADD CONSTRAINT requests_type_check
            CHECK (type IN ('course','service','maison','construction'))");
        DB::statement("ALTER TABLE requests ADD CONSTRAINT requests_statut_check
            CHECK (statut IN ('publiee','attribuee','terminee','annulee'))");
        DB::statement("ALTER TABLE requests ADD CONSTRAINT requests_type_fields_check CHECK (
            (type = 'course' AND categorie IS NULL AND rendez_vous_at IS NULL AND periode_debut IS NULL
                AND periode_fin IS NULL AND adresse IS NULL AND devis_xof IS NULL)
            OR (type = 'service' AND categorie IS NOT NULL AND rendez_vous_at IS NOT NULL AND periode_debut IS NULL
                AND periode_fin IS NULL AND adresse IS NULL AND devis_xof IS NULL)
            OR (type = 'maison' AND periode_debut IS NOT NULL AND periode_fin IS NOT NULL
                AND periode_fin > periode_debut AND adresse IS NOT NULL AND categorie IS NULL
                AND rendez_vous_at IS NULL AND devis_xof IS NULL)
            OR (type = 'construction' AND devis_xof IS NOT NULL AND devis_xof > 0 AND categorie IS NULL
                AND rendez_vous_at IS NULL AND periode_debut IS NULL AND periode_fin IS NULL AND adresse IS NULL)
        )");
    }

    public function down(): void
    {
        Schema::dropIfExists('requests');
    }
};
