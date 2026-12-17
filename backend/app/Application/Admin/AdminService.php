<?php

namespace App\Application\Admin;

use App\Models\AdminAuditLog;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/** Centralise les réglages et opérations de compte réservés à l’administration, avec audit des changements. */
final class AdminService
{
    /** Attribue ou modifie un rôle ou un statut ; l'action est journalisée (qui, quoi, avant, après, quand). */
    public function updateUser(User $admin, User $target, array $d): User
    {
        if ($admin->id === $target->id) {
            abort(403, 'Vous ne pouvez pas modifier votre propre compte.');
        }

        return DB::transaction(function () use ($admin, $target, $d) {
            $before = ['role' => $target->role->value, 'status' => $target->statut->value];

            // Valider les transitions de rôle/statut
            $this->validateRoleStatusTransition($target, $d);

            $changes = [];
            if (isset($d['role'])) {
                $changes['role'] = $d['role'];
            }
            if (isset($d['status'])) {
                $changes['statut'] = $d['status'];
            }

            $target->update($changes);

            // Synchroniser le profil intervenant si le rôle change
            if (isset($d['role']) && $d['role'] !== 'intervenant' && $target->role->value === 'intervenant') {
                // L'utilisateur n'est plus intervenant, marquer son profil comme inactif
                \App\Models\IntervenantProfile::where('user_id', $target->id)
                    ->update(['statut' => 'rejete']);
            }

            // Révoquer les tokens pour tout statut non actif (suspendu, restreint, rejete)
            // Les comptes en_attente sont gérés par le workflow de vérification
            if (isset($d['status']) && in_array($d['status'], ['suspendu', 'restreint', 'rejete'], true)) {
                $target->tokens()->delete();
            }

            $target->refresh();
            $this->record($admin, 'user.update', "user:{$target->id}", $before,
                ['role' => $target->role->value, 'status' => $target->statut->value]);

            return $target;
        });
    }

    /** Valide les transitions de rôle/statut pour éviter les états incohérents */
    private function validateRoleStatusTransition(User $target, array $d): void
    {
        $newRole = $d['role'] ?? $target->role->value;
        $newStatus = $d['status'] ?? $target->statut->value;

        // Si le rôle devient intervenant, le statut doit être cohérent avec le profil
        if ($newRole === 'intervenant') {
            $profile = \App\Models\IntervenantProfile::find($target->id);
            if ($profile) {
                // Si le profil est validé, le statut doit être actif
                if ($profile->statut === 'valide' && $newStatus !== 'actif') {
                    abort(422, 'Un intervenant validé doit avoir le statut actif.');
                }
                // Si le profil est en attente, le statut doit être en_attente
                if ($profile->statut === 'en_attente' && $newStatus !== 'en_attente') {
                    abort(422, 'Un intervenant en attente de vérification doit avoir le statut en_attente.');
                }
            }
        }

        // Les statuts en_attente/rejete sont réservés au workflow de vérification des intervenants
        if (in_array($newRole, ['client', 'responsable', 'administrateur'], true)) {
            if (in_array($newStatus, ['en_attente', 'rejete'], true)) {
                abort(422, 'Les statuts en_attente/rejete sont réservés au workflow de vérification des intervenants.');
            }
        }
    }

    /** @return Collection<int, array{key: string, value: string}> */
    public function listSettings(): Collection
    {
        // Lecture limitée au catalogue modifiable (même périmètre que PATCH /admin/settings) :
        // une clé interne ajoutée en base ne fuite plus dans la réponse.
        $stored = Setting::whereIn('cle', array_keys(SettingCatalog::INTEGERS))->pluck('valeur', 'cle');

        return collect(SettingCatalog::INTEGERS)
            ->map(fn (array $meta, string $key) => [
                'key' => $key,
                'value' => $stored->get($key, (string) $meta[0]),
            ])
            ->values();
    }

    /** @return array{key: string, value: string} */
    public function updateSetting(User $admin, string $key, string $value): array
    {
        return DB::transaction(function () use ($admin, $key, $value) {
            $before = Setting::find($key)?->valeur;

            Setting::updateOrCreate(['cle' => $key], ['valeur' => $value]);
            $this->record($admin, 'setting.update', "setting:{$key}", ['value' => $before], ['value' => $value]);

            return ['key' => $key, 'value' => $value];
        });
    }

    private function record(User $admin, string $action, string $target, ?array $before, ?array $after): void
    {
        AdminAuditLog::create([
            'admin_id' => $admin->id,
            'action' => $action,
            'cible' => $target,
            'avant' => $before,
            'apres' => $after,
        ]);
    }
}
