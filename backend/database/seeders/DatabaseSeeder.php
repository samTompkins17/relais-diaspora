<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/** Point d’entrée des seeders ; orchestre le jeu de données de démonstration. */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->isProduction()) {
            $this->call(DemoSeeder::class);
        }
    }
}
