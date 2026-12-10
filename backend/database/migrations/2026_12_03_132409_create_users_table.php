<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasTable('users')) {
            Schema::create('users', function (Blueprint $table) {
                $table->id();
                $table->string('role', 15)->default('client');
                $table->string('pseudonyme', 30);
                $table->string('email', 50)->unique();
                $table->string('telephone', 15);
                $table->string('mot_de_passe_hash');
                $table->string('statut', 20)->default('actif');
                $table->timestampTz('consentment_at')->nullable();
                $table->timestampsTz();
            });
        } else {
            Schema::table('users', function (Blueprint $table) {
                if (! Schema::hasColumn('users', 'role')) {
                    $table->string('role', 15)->default('client');
                }
                if (! Schema::hasColumn('users', 'pseudonyme')) {
                    $table->string('pseudonyme', 30)->nullable();
                }
                if (! Schema::hasColumn('users', 'telephone')) {
                    $table->string('telephone', 15)->nullable();
                }
                if (! Schema::hasColumn('users', 'mot_de_passe_hash')) {
                    $table->string('mot_de_passe_hash')->nullable();
                }
                if (! Schema::hasColumn('users', 'statut')) {
                    $table->string('statut', 20)->default('actif');
                }
                if (! Schema::hasColumn('users', 'consentment_at')) {
                    $table->timestampTz('consentment_at')->nullable();
                }
            });
        }

        if (! $this->constraintExists('user_role_check')) {
            DB::statement("ALTER TABLE users ADD CONSTRAINT user_role_check CHECK (role IN ('client', 'intervenant', 'responsable', 'administrateur'))");
        }
        if (! $this->constraintExists('user_statut_check')) {
            DB::statement("ALTER TABLE users ADD CONSTRAINT user_statut_check CHECK (statut IN ('actif', 'en_attente', 'rejete', 'suspendu'))");
        }
    }

    private function constraintExists(string $name): bool
    {
        return DB::selectOne(
            'SELECT 1 FROM pg_constraint WHERE conname = ? AND conrelid = ?::regclass',
            [$name, 'users']
        ) !== null;
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
