<?php

namespace App\Policies;

use App\Domain\Files\FileType;
use App\Domain\Identity\UserRole;
use App\Models\MissionStep;
use App\Models\StoredFile;
use App\Models\User;

class StoredFilePolicy
{
    public function view(User $user, StoredFile $file): bool
    {
        if ((int) $file->proprietaire_id === $user->id) {
            return true;
        }

        // pièces justificatives : le responsable
        if ($file->type === FileType::PieceIdentite) {
            return $user->role === UserRole::Responsable;
        }

        // preuves d'étape et reçus : les participants de la mission concernée
        return MissionStep::where('fichier_id', $file->id)
            ->whereHas('mission', fn ($m) => $m
                ->whereHas('serviceRequest', fn ($r) => $r->where('client_id', $user->id))
                ->orWhereHas('offer', fn ($o) => $o->where('intervenant_id', $user->id)))
            ->exists();
    }
}
