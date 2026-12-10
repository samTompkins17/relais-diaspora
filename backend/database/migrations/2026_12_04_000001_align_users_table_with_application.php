<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('users')) {
            throw new RuntimeException('The users table must exist before it can be aligned.');
        }

        $legacyColumns = ['name', 'email_verified_at', 'password', 'remember_token'];
        $hasLegacyColumns = collect($legacyColumns)->contains(
            fn (string $column): bool => Schema::hasColumn('users', $column)
        );

        if ($hasLegacyColumns && DB::table('users')->exists()) {
            throw new RuntimeException(
                'The users table contains records and legacy columns. Back up and map those records before dropping legacy columns.'
            );
        }

        if (Schema::hasColumn('users', 'consentment_at')) {
            if (Schema::hasColumn('users', 'consentement_at')) {
                DB::table('users')
                    ->whereNull('consentement_at')
                    ->update(['consentement_at' => DB::raw('consentment_at')]);

                Schema::table('users', function (Blueprint $table): void {
                    $table->dropColumn('consentment_at');
                });
            } else {
                Schema::table('users', function (Blueprint $table): void {
                    $table->renameColumn('consentment_at', 'consentement_at');
                });
            }
        } elseif (! Schema::hasColumn('users', 'consentement_at')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->timestampTz('consentement_at')->nullable();
            });
        }

        foreach ($legacyColumns as $column) {
            if (Schema::hasColumn('users', $column)) {
                Schema::table('users', function (Blueprint $table) use ($column): void {
                    $table->dropColumn($column);
                });
            }
        }

        foreach ([
            'role' => fn (Blueprint $table) => $table->string('role', 15)->default('client'),
            'pseudonyme' => fn (Blueprint $table) => $table->string('pseudonyme', 30)->nullable(),
            'telephone' => fn (Blueprint $table) => $table->string('telephone', 15)->nullable(),
            'mot_de_passe_hash' => fn (Blueprint $table) => $table->string('mot_de_passe_hash')->nullable(),
            'statut' => fn (Blueprint $table) => $table->string('statut', 20)->default('actif'),
        ] as $column => $definition) {
            if (! Schema::hasColumn('users', $column)) {
                Schema::table('users', function (Blueprint $table) use ($definition): void {
                    $definition($table);
                });
            }
        }

        if (DB::table('users')->whereNull('pseudonyme')->orWhereNull('telephone')->orWhereNull('mot_de_passe_hash')->exists()) {
            throw new RuntimeException(
                'Cannot require pseudonyme, telephone, and mot_de_passe_hash while existing users have null values. Backfill them first.'
            );
        }

        DB::statement('ALTER TABLE users ALTER COLUMN pseudonyme SET NOT NULL');
        DB::statement('ALTER TABLE users ALTER COLUMN telephone SET NOT NULL');
        DB::statement('ALTER TABLE users ALTER COLUMN mot_de_passe_hash SET NOT NULL');

        $this->addUniqueIndexIfMissing('users_pseudonyme_unique', 'pseudonyme');
        $this->addUniqueIndexIfMissing('users_telephone_unique', 'telephone');

        if (! $this->constraintExists('user_role_check')) {
            DB::statement("ALTER TABLE users ADD CONSTRAINT user_role_check CHECK (role IN ('client', 'intervenant', 'responsable', 'administrateur'))");
        }

        if (! $this->constraintExists('user_statut_check')) {
            DB::statement("ALTER TABLE users ADD CONSTRAINT user_statut_check CHECK (statut IN ('actif', 'en_attente', 'rejete', 'suspendu'))");
        }
    }

    public function down(): void
    {
        // Restore legacy columns as nullable; their former values cannot be recovered after removal.
        foreach ([
            'name' => fn (Blueprint $table) => $table->string('name')->nullable(),
            'email_verified_at' => fn (Blueprint $table) => $table->timestamp('email_verified_at')->nullable(),
            'password' => fn (Blueprint $table) => $table->string('password')->nullable(),
            'remember_token' => fn (Blueprint $table) => $table->rememberToken()->nullable(),
        ] as $column => $definition) {
            if (! Schema::hasColumn('users', $column)) {
                Schema::table('users', function (Blueprint $table) use ($definition): void {
                    $definition($table);
                });
            }
        }

        if (Schema::hasColumn('users', 'consentement_at') && ! Schema::hasColumn('users', 'consentment_at')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->renameColumn('consentement_at', 'consentment_at');
            });
        }
    }

    private function addUniqueIndexIfMissing(string $index, string $column): void
    {
        $exists = DB::selectOne(
            'SELECT 1 FROM pg_indexes WHERE schemaname = current_schema() AND indexname = ?',
            [$index]
        ) !== null;

        if (! $exists) {
            Schema::table('users', function (Blueprint $table) use ($column, $index): void {
                $table->unique($column, $index);
            });
        }
    }

    private function constraintExists(string $name): bool
    {
        return DB::selectOne(
            'SELECT 1 FROM pg_constraint WHERE conname = ? AND conrelid = ?::regclass',
            [$name, 'users']
        ) !== null;
    }
};
