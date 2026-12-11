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
        $password = env('DEMO_PASSWORD', 'demo1234');

        $make = fn (string $email, string $role, string $pseudonym, string $phone) => User::updateOrCreate(
            ['email' => $email],
            ['role' => $role, 'pseudonyme' => $pseudonym, 'telephone' => $phone,
                'mot_de_passe_hash' => $password, 'statut' => 'actif', 'consentement_at' => now()],
        );

        $make('admin@demo.tg', 'administrateur', 'Admin Demo', '90000001');
        $make('responsable@demo.tg', 'responsable', 'Responsable Demo', '90000002');
        $make('client@demo.tg', 'client', 'Akouvi', '90000003');
        $livreur = $make('livreur@demo.tg', 'intervenant', 'Koffi', '90000004');
        $make('ama@exemple.com', 'client', 'Ama', '90000005');
        $koffi = $make('koffi@exemple.com', 'intervenant', 'Koffi Demo', '90000006');
        $make('responsable@exemple.com', 'responsable', 'Responsable 1', '90000007');
        $make('admin@exemple.com', 'administrateur', 'Admin', '90000008');

        foreach ([$livreur, $koffi] as $intervenant) {
            $piece = StoredFile::firstOrCreate(
                ['proprietaire_id' => $intervenant->id, 'type' => 'piece_identite'],
                ['chemin' => "files/{$intervenant->id}/demo.jpg", 'mime' => 'image/jpeg', 'taille' => 1],
            );

            IntervenantProfile::updateOrCreate(
                ['user_id' => $intervenant->id],
                ['type' => 'livreur', 'statut' => 'valide', 'piece_fictive_id' => $piece->id],
            );
        }
    }
}
