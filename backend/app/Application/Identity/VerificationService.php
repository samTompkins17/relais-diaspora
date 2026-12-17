<?php

namespace App\Application\Identity;

use App\Domain\Files\FileType;
use App\Domain\Identity\SpecialtyType;
use App\Domain\Identity\UserStatus;
use App\Domain\Identity\VerificationStatus;
use App\Models\IntervenantProfile;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Gère le dépôt d’une pièce d’identité et la décision humaine de validation des intervenants. */
final class VerificationService
{
    public function submit(User $user, SpecialtyType $type, int $fileId): IntervenantProfile
    {
        if (! in_array($user->statut, [UserStatus::EnAttente, UserStatus::Rejete], true)) {
            abort(403, 'Votre dossier est déjà validé ou votre compte restreint.');
        }

        $file = StoredFile::find($fileId);
        if (! $file || (int) $file->proprietaire_id !== $user->id
            || $file->type !== FileType::PieceIdentite) {
            throw ValidationException::withMessages(['file_id' => ['Pièce invalide.']]);
        }

        return DB::transaction(function () use ($user, $type, $file) {
            $profile = IntervenantProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'type' => $type,
                    'piece_fictive_id' => $file->id,
                    'statut' => VerificationStatus::EnAttente,
                    'motif_rejet' => null,
                    'valide_par' => null,
                    'valide_at' => null,
                ],
            );
            $user->update(['statut' => UserStatus::EnAttente]);

            return $profile->load('user');
        });
    }

    public function decide(User $responsable, IntervenantProfile $profile,
                           string $decision, ?string $reason): IntervenantProfile
    {
        return DB::transaction(function () use ($responsable, $profile, $decision, $reason) {
            // Verrouiller le profil pour éviter les doubles décisions concurrentes
            $lockedProfile = IntervenantProfile::where('user_id', $profile->user_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedProfile->statut !== VerificationStatus::EnAttente) {
                abort(409, 'Ce dossier a déjà été traité.');
            }

            $approve = $decision === 'approve';

            $lockedProfile->update([
                'statut' => $approve ? VerificationStatus::Valide : VerificationStatus::Rejete,
                'motif_rejet' => $approve ? null : $reason,
                'valide_par' => $responsable->id,
                'valide_at' => now(),
            ]);

            // Vérifier que l'utilisateur n'a pas été suspendu entre-temps
            $user = User::whereKey($lockedProfile->user_id)->lockForUpdate()->firstOrFail();
            if ($user->statut === UserStatus::Suspendu) {
                abort(409, 'Le compte utilisateur a été suspendu entre-temps.');
            }

            $user->update([
                'statut' => $approve ? UserStatus::Actif : UserStatus::Rejete,
            ]);

            return $lockedProfile->load('user');
        });
    }
}
