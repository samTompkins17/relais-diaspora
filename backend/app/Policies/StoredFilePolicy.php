<?php

namespace App\Policies;

use App\Domain\Files\FileType;
use App\Domain\Identity\UserRole;
use App\Models\MissionStep;
use App\Models\StoredFile;
use App\Models\User;

/** Autorise l’accès aux fichiers selon leur type et le lien de l’utilisateur avec leur dossier ou mission. */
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

        // preuves d'étape et reçus : les participants de la mission concernée OU le responsable si la mission est en litige
        return MissionStep::where('fichier_id', $file->id)
            ->whereHas('mission', function ($m) use ($user) {
                // Participants de la mission (client ou intervenant)
                $isParticipant = $m
                    ->whereHas('serviceRequest', fn ($r) => $r->where('client_id', $user->id))
                    ->orWhereHas('offer', fn ($o) => $o->where('intervenant_id', $user->id));
                
                if ($user->role === UserRole::Responsable) {
                    // Le responsable peut voir les preuves si la mission a un paiement en litige
                    return $isParticipant->orWhereHas('payments', fn ($p) => $p->where('etat', 'litige'));
                }
                
                return $isParticipant;
            })
            ->exists();
    }
}
