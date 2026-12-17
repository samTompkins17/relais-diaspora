<?php
namespace App\Application\Identity;
use App\Models\User;
use App\Models\IntervenantProfile;
use App\Domain\Identity\UserStatus;
use App\Domain\Identity\SpecialtyType;
use App\Models\StoredFile;
use  App\Application\Files\FileService;
use App\Domain\Files\FileType;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Domain\Identity\VerificationStatus;

/** Service historique de dépôt et de validation des dossiers d’intervenant. */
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
                ['type' => $type, 'piece_fictive_id' => $file->id,
                 'statut' => VerificationStatus::EnAttente,
                 'motif_rejet' => null, 'valide_par' => null, 'valide_at' => null],
            );
            $user->update(['statut' => UserStatus::EnAttente]);

            return $profile->load('user');
        });
    }

    public function decide(User $responsable, IntervenantProfile $profile,
                           string $decision, ?string $reason): IntervenantProfile
    {
        if ($profile->statut !== VerificationStatus::EnAttente) {
            throw ValidationException::withMessages(['decision' => ['Ce dossier a déjà été traité.']]);
        }

        $approve = $decision === 'approve';

        return DB::transaction(function () use ($responsable, $profile, $approve, $reason) {
            $profile->update([
                'statut' => $approve ? VerificationStatus::Valide : VerificationStatus::Rejete,
                'motif_rejet' => $approve ? null : $reason,
                'valide_par' => $responsable->id,
                'valide_at' => now(),
            ]);
            $profile->user->update([
                'statut' => $approve ? UserStatus::Actif : UserStatus::Rejete,
            ]);

            return $profile->load('user');
        });
    }
}