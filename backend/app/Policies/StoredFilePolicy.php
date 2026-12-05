<?php

namespace App\Policies;

use App\Models\User;
use App\Models\StoredFile;
use App\Domain\Files\FileType;
use App\Domain\Identity\UserRole;

class StoredFilePolicy
{
    /**
     * Create a new policy instance.
     */
    public function view(User $user, StoredFile $file): bool
    {
        if ((int) $file->proprietaire_id === $user->id) return true;

        //Le responsable ne voit que les pièces justificatives
        //les preuves d'etape s'ouvriront aux participants de la mission plus tard
        return $file->type ===FileType::PieceIdentite && $user->role ===UserRole::Responsable;
    }
}