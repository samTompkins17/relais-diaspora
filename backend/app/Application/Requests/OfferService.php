<?php

namespace App\Application\Requests;

use App\Domain\Identity\SpecialtyType;
use App\Domain\Identity\UserRole;
use App\Domain\Identity\UserStatus;
use App\Domain\Identity\VerificationStatus;
use App\Domain\Missions\MissionStatus;
use App\Domain\Requests\OfferStatus;
use App\Domain\Requests\RequestStatus;
use App\Domain\Requests\RequestType;
use App\Models\IntervenantProfile;
use App\Models\Mission;
use App\Models\Offer;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/** Gère les offres d’intervenants validés et crée la mission lors du choix du client. */
final class OfferService
{
    public function create(User $intervenant, ServiceRequest $request, array $d): Offer
    {
        // Même restriction que l'envoi de messages : un compte « restreint » ne peut
        // plus proposer d'offre (défense en profondeur, le middleware 'active' bloque
        // déjà les statuts non actifs au niveau HTTP).
        if ($intervenant->statut === UserStatus::Restreint) {
            abort(403, 'Votre compte est restreint : la proposition d’offres est suspendue.');
        }

        $profile = IntervenantProfile::find($intervenant->id);

        if (! $profile || $profile->statut !== VerificationStatus::Valide) {
            abort(403, 'Votre compte intervenant n’est pas validé.');
        }

        if (! $this->matches($profile->type, $request->type)) {
            abort(403, 'Votre spécialité ne correspond pas à ce type de demande.');
        }

        return DB::transaction(function () use ($intervenant, $request, $d) {
            $req = ServiceRequest::whereKey($request->id)->lockForUpdate()->firstOrFail();

            if ($req->statut !== RequestStatus::Publiee) {
                abort(409, 'Cette demande n’accepte plus d’offres.');
            }

            if (Offer::where('request_id', $req->id)->where('intervenant_id', $intervenant->id)->exists()) {
                abort(409, 'Vous avez déjà proposé une offre sur cette demande.');
            }

            return Offer::create([
                'request_id' => $req->id,
                'intervenant_id' => $intervenant->id,
                'prix_xof' => $d['price'],
                'delai_h' => $d['estimated_delay_hours'],
                'statut' => OfferStatus::Proposee,
            ])->load('intervenant');
        });
    }

    /** Le client voit toutes les offres, un intervenant seulement la sienne. */
    public function listFor(User $user, ServiceRequest $request): Collection
    {
        $q = $request->offers()->with('intervenant')->orderBy('id');

        if ($user->role === UserRole::Intervenant) {
            $q->where('intervenant_id', $user->id);
        }

        return $q->get();
    }

    /** @return array{0: Mission, 1: string} la mission et le code de remise en clair (une seule fois) */
    public function accept(Offer $offer): array
    {
        return DB::transaction(function () use ($offer) {
            $req = ServiceRequest::whereKey($offer->request_id)->lockForUpdate()->firstOrFail();
            $offer = Offer::whereKey($offer->id)->lockForUpdate()->firstOrFail();

            if ($req->statut !== RequestStatus::Publiee || $offer->statut !== OfferStatus::Proposee) {
                abort(409, 'Cette offre ne peut plus être acceptée.');
            }

            // Vérifier que l'intervenant est toujours actif et validé
            $intervenant = User::find($offer->intervenant_id);
            $profile = IntervenantProfile::find($offer->intervenant_id);
            
            if (!$intervenant || $intervenant->statut !== UserStatus::Actif) {
                abort(409, 'L\'intervenant n\'est plus actif.');
            }
            
            if (!$profile || $profile->statut !== VerificationStatus::Valide) {
                abort(409, 'L\'intervenant n\'est plus validé.');
            }

            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

            $offer->update(['statut' => OfferStatus::Retenue]);
            Offer::where('request_id', $req->id)
                ->where('id', '!=', $offer->id)
                ->where('statut', OfferStatus::Proposee->value)
                ->update(['statut' => OfferStatus::Cloturee->value]);

            $req->update(['statut' => RequestStatus::Attribuee, 'offre_choisie_id' => $offer->id]);

            $mission = Mission::create([
                'request_id' => $req->id,
                'offer_id' => $offer->id,
                'statut' => MissionStatus::Attribuee,
                'code_remise_hash' => Hash::make($code),   // seul le hash est conservé
            ]);

            return [$mission, $code];
        });
    }

    /** livreur = course, prestataire = service ou construction, gardien = maison (DDD) */
    private function matches(SpecialtyType $s, RequestType $t): bool
    {
        return match ($s) {
            SpecialtyType::Livreur => $t === RequestType::Course,
            SpecialtyType::Prestataire => in_array($t, [RequestType::Service, RequestType::Construction], true),
            SpecialtyType::Gardien => $t === RequestType::Maison,
        };
    }
}
