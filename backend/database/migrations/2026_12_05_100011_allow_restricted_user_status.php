<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS user_statut_check');
        DB::statement("ALTER TABLE users ADD CONSTRAINT user_statut_check CHECK (statut IN ('actif', 'en_attente', 'rejete', 'restreint', 'suspendu'))");
    }

    public function down(): void
    {
        if (DB::table('users')->where('statut', 'restreint')->exists()) {
            throw new RuntimeException(
                'Cannot remove the restricted user status while restricted accounts exist. Restore those accounts first.'
            );
        }

        DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS user_statut_check');
        DB::statement("ALTER TABLE users ADD CONSTRAINT user_statut_check CHECK (statut IN ('actif', 'en_attente', 'rejete', 'suspendu'))");
    }
};
