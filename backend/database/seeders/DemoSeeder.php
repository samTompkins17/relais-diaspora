<?php

namespace Database\Seeders;

use App\Models\IntervenantProfile;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Database\Seeder;

/** Comptes de démonstration, fictifs. Ne jamais utiliser en production. */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $password = env('DEMO_PASSWORD', 'Demo#2026-ChangeMe');

        $make = fn (string $email, string $role, string $pseudonym, string $phone) => User::updateOrCreate(
            ['email' => $email],
            ['role' => $role, 'pseudonyme' => $pseudonym, 'telephone' => $phone,
                'mot_de_passe_hash' => $password, 'statut' => 'actif', 'consentement_at' => now()],
        );

        $make('admin@demo.tg', 'administrateur', 'Admin Demo', '90000001');
        $make('responsable@demo.tg', 'responsable', 'Responsable Demo', '90000002');
        $make('client@demo.tg', 'client', 'Akouvi', '90000003');
        $livreur = $make('livreur@demo.tg', 'intervenant', 'Koffi', '90000004');

        // intervenant déjà validé, pour tester sans repasser par la vérification
        $piece = StoredFile::firstOrCreate(
            ['proprietaire_id' => $livreur->id, 'type' => 'piece_identite'],
            ['chemin' => "files/{$livreur->id}/demo.jpg", 'mime' => 'image/jpeg', 'taille' => 1],
        );

        IntervenantProfile::updateOrCreate(
            ['user_id' => $livreur->id],
            ['type' => 'livreur', 'statut' => 'valide', 'piece_fictive_id' => $piece->id],
        );
    }
}
