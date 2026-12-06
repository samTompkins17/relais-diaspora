<?php

namespace App\Application\Admin;

use App\Models\AdminAuditLog;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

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

            $changes = [];
            if (isset($d['role'])) {
                $changes['role'] = $d['role'];
            }
            if (isset($d['status'])) {
                $changes['statut'] = $d['status'];
            }

            $target->update($changes);

            // un compte suspendu perd immédiatement l'accès : ses jetons sont révoqués
            if (($d['status'] ?? null) === 'suspendu') {
                $target->tokens()->delete();
            }

            $target->refresh();
            $this->record($admin, 'user.update', "user:{$target->id}", $before,
                ['role' => $target->role->value, 'status' => $target->statut->value]);

            return $target;
        });
    }

    /** @return Collection<int, array{key: string, value: string}> */
    public function listSettings(): Collection
    {
        return Setting::orderBy('cle')->get()->map(fn (Setting $s) => ['key' => $s->cle, 'value' => $s->valeur]);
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
