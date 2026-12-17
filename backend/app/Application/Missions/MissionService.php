<?php

namespace App\Application\Missions;

use App\Application\Moderation\ContentGuard;
use App\Domain\Files\FileType;
use App\Domain\Identity\UserRole;
use App\Domain\Missions\MissionStatus;
use App\Domain\Moderation\AlertStatus;
use App\Domain\Moderation\AlertType;
use App\Domain\Moderation\DetectionDecision;
use App\Models\Alert;
use App\Models\DetectionLog;
use App\Models\Mission;
use App\Models\MissionStep;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Redis;
use Illuminate\Validation\ValidationException;

/** Applique les transitions de mission et contrôle les preuves ainsi que le code de remise. */
final class MissionService
{
    private const MAX_CODE_ATTEMPTS = 3;

    private const CODE_TTL = 3600;   // 1 heure, comme code:{mission_id} dans le DDD

    /** Machine à états : transitions autorisées par déclaration d'étape. */
    private const TRANSITIONS = [
        'attribuee' => ['en_cours'],
        'en_cours' => ['preuve_deposee'],
        'preuve_deposee' => ['en_route'],
        // en_route -> livree : uniquement par deliver() avec le code de remise
    ];

    public function listFor(User $user, ?string $status, int $perPage): LengthAwarePaginator
    {
        $q = Mission::with('serviceRequest', 'offer')->orderByDesc('id');

        if ($user->role === UserRole::Client) {
            $q->whereHas('serviceRequest', fn ($r) => $r->where('client_id', $user->id));
        } else {
            $q->whereHas('offer', fn ($o) => $o->where('intervenant_id', $user->id));
        }

        return $q->when($status, fn ($x, $s) => $x->where('statut', $s))->paginate($perPage);
    }

    public function listAll(?string $status, int $perPage): LengthAwarePaginator
    {
        return Mission::orderByDesc('id')
            ->when($status, fn ($x, $s) => $x->where('statut', $s))
            ->paginate($perPage);
    }

    public function declareStep(User $intervenant, Mission $mission, string $step, ?string $note, ?int $fileId, ContentGuard $guard): MissionStep
    {
        // Modérer la note si fournie
        if ($note) {
            $guard->assertClean($intervenant, 'note', ['note' => $note]);
        }

        return DB::transaction(function () use ($intervenant, $mission, $step, $note, $fileId) {
            $m = Mission::whereKey($mission->id)->lockForUpdate()->firstOrFail();

            if (! in_array($step, self::TRANSITIONS[$m->statut->value] ?? [], true)) {
                abort(409, 'Cette étape n’est pas autorisée à ce stade de la mission.');
            }

            if ($step === MissionStatus::PreuveDeposee->value && ! $fileId) {
                throw ValidationException::withMessages(['file_id' => ['Une preuve est obligatoire pour cette étape.']]);
            }

            if ($fileId) {
                $this->assertUsableProof($intervenant, $fileId);
            }

            $created = MissionStep::create([
                'mission_id' => $m->id,
                'statut' => $step,
                'note' => $note,
                'fichier_id' => $fileId,
                'cree_par' => $intervenant->id,
            ]);

            $m->update(['statut' => $step]);

            return $created;
        });
    }

    /** L'intervenant saisit le code remis sur place : en_route -> livree, code à usage unique. */
    public function deliver(User $intervenant, Mission $mission, string $code): Mission
    {
        $key = "code:{$mission->id}";

        if ((int) Redis::get($key) >= self::MAX_CODE_ATTEMPTS) {
            abort(429, 'Trop de tentatives. Le client peut régénérer le code de remise.');
        }

        $wrongCode = false;

        $result = DB::transaction(function () use ($intervenant, $mission, $code, $key, &$wrongCode) {
            $m = Mission::whereKey($mission->id)->lockForUpdate()->firstOrFail();

            if ($m->statut !== MissionStatus::EnRoute || $m->code_utilise_at !== null) {
                abort(409, 'La livraison ne peut être validée que lorsque la mission est en route.');
            }

            if (! Hash::check($code, $m->code_remise_hash)) {
                $wrongCode = true;

                return $m;
            }

            $m->update(['statut' => MissionStatus::Livree, 'code_utilise_at' => now()]);

            MissionStep::create([
                'mission_id' => $m->id,
                'statut' => MissionStatus::Livree,
                'cree_par' => $intervenant->id,
            ]);

            Redis::del($key);

            return $m;
        });

        if ($wrongCode) {
            $this->recordWrongCode($intervenant, $mission, $key);

            throw ValidationException::withMessages(['delivery_code' => ['Code de remise incorrect.']]);
        }

        return $result;
    }

    /** Annule une mission par le client si elle n'est pas encore démarrée ou si l'intervenant est inactif */
    public function cancel(User $client, Mission $mission): Mission
    {
        return DB::transaction(function () use ($client, $mission) {
            $m = Mission::whereKey($mission->id)->lockForUpdate()->firstOrFail();

            // Vérifier que le client est bien le propriétaire de la demande
            $request = $m->serviceRequest;
            if ($request->client_id !== $client->id) {
                abort(403, 'Vous n\'êtes pas le propriétaire de cette mission.');
            }

            // Ne peut annuler que si la mission n'est pas encore démarrée ou en cours
            $cancellableStatuses = ['attribuee'];
            if (!in_array($m->statut->value, $cancellableStatuses, true)) {
                abort(409, 'Cette mission ne peut plus être annulée.');
            }

            // Vérifier s'il y a un paiement
            $payment = \App\Models\Payment::where('mission_id', $m->id)->first();
            if ($payment && $payment->etat !== 'initie') {
                abort(409, 'Un paiement a déjà été effectué pour cette mission.');
            }

            // Annuler la mission
            $m->update(['statut' => 'annulee']);

            // Annuler la demande associée
            $request->update(['statut' => 'annulee']);

            // Clôturer les offres
            \App\Models\Offer::where('request_id', $request->id)
                ->where('statut', 'proposee')
                ->update(['statut' => 'cloturee']);

            return $m->fresh();
        });
    }

    /** Nouveau code en clair (une seule fois) ; l'ancien est invalidé immédiatement. */
    public function regenerateCode(Mission $mission): string
    {
        return DB::transaction(function () use ($mission) {
            $m = Mission::whereKey($mission->id)->lockForUpdate()->firstOrFail();

            $open = [MissionStatus::Attribuee, MissionStatus::EnCours, MissionStatus::PreuveDeposee, MissionStatus::EnRoute];
            if (! in_array($m->statut, $open, true)) {
                abort(409, 'Le code ne peut plus être régénéré pour cette mission.');
            }

            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $m->update(['code_remise_hash' => Hash::make($code)]);
            Redis::del("code:{$m->id}");   // le compteur d'essais repart à zéro

            return $code;
        });
    }

    /** Compte l'échec ; au 3e essai erroné, une alerte est adressée au responsable. */
    private function recordWrongCode(User $intervenant, Mission $mission, string $key): void
    {
        $attempts = (int) Redis::incr($key);

        if ($attempts === 1) {
            Redis::expire($key, self::CODE_TTL);
        }

        if ($attempts === self::MAX_CODE_ATTEMPTS) {
            DB::transaction(function () use ($intervenant, $mission) {
                $log = DetectionLog::create([
                    'user_id' => $intervenant->id,
                    'source' => 'code',
                    'regles_declenchees' => ['code_remise_3_essais', "mission:{$mission->id}"],
                    'score' => 0,
                    'decision' => DetectionDecision::Autorise,
                ]);

                Alert::create([
                    'type' => AlertType::CodeRemise,
                    'detection_log_id' => $log->id,
                    'statut' => AlertStatus::Ouverte,
                ]);
            });
        }
    }

    private function assertUsableProof(User $user, int $fileId): void
    {
        $file = StoredFile::find($fileId);

        $ok = $file
            && (int) $file->proprietaire_id === $user->id
            && in_array($file->type, [FileType::PreuveEtape, FileType::RecuAchat], true)
            && ! MissionStep::where('fichier_id', $file->id)->exists();

        if (! $ok) {
            throw ValidationException::withMessages(['file_id' => ['Fichier invalide ou déjà utilisé.']]);
        }
    }
}
