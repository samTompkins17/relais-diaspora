<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('mission_id')->constrained('missions')->restrictOnDelete();
            $t->unsignedBigInteger('montant_xof');
            $t->string('etat', 25)->default('initie');
            $t->string('cle_idempotence', 128)->unique();   // filet final contre le double paiement
            $t->string('ref_prestataire', 100)->nullable();
            $t->timestampTz('delai_litige_at')->nullable();
            $t->timestampTz('confirme_client_at')->nullable();
            $t->timestampTz('confirme_intervenant_at')->nullable();
            $t->timestampsTz();
            $t->index(['mission_id', 'etat']);
        });

        DB::statement("ALTER TABLE payments ADD CONSTRAINT payments_etat_check CHECK (etat IN
            ('initie','attente_fonds','echec','sequestre','versement_envoye','attente_confirmation','cloture','litige','rembourse'))");
        DB::statement('ALTER TABLE payments ADD CONSTRAINT payments_montant_check CHECK (montant_xof > 0)');

        // jalons de construction : un jalon, un paiement (clé étrangère promise au module précédent)
        Schema::table('construction_milestones', function (Blueprint $t) {
            $t->foreign('payment_id')->references('id')->on('payments')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('construction_milestones', fn (Blueprint $t) => $t->dropForeign(['payment_id']));
        Schema::dropIfExists('payments');
    }
};
