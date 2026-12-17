<?php

namespace App\Application\Requests;

use App\Domain\Identity\UserRole;
use App\Domain\Identity\UserStatus;
use App\Domain\Requests\OfferStatus;
use App\Domain\Requests\RequestStatus;
use App\Domain\Requests\RequestType;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Crée et fait évoluer les demandes typées, leurs éléments de course ou jalons de construction. */
final class RequestService
{
    /** Champs de l'API propres à chaque type (les autres colonnes restent NULL). */
    private const FIELDS = [
        'course' => ['location', 'deadline', 'budget_max'],
        'service' => ['category', 'appointment_at', 'location', 'budget_max'],
        'maison' => ['start_date', 'end_date', 'address', 'budget_max'],
        'construction' => ['quote_amount', 'location'],
    ];

    private const COLUMNS = [
        'title' => 'titre', 'description' => 'description', 'location' => 'lieu',
        'deadline' => 'delai_at', 'budget_max' => 'budget_max_xof', 'category' => 'categorie',
        'appointment_at' => 'rendez_vous_at', 'start_date' => 'periode_debut',
        'end_date' => 'periode_fin', 'address' => 'adresse', 'quote_amount' => 'devis_xof',
    ];

    public function create(User $client, array $d): ServiceRequest
    {
        $type = RequestType::from($d['type']);

        return DB::transaction(function () use ($client, $d, $type) {
            $req = ServiceRequest::create($this->attributes($type, $d) + [
                'client_id' => $client->id,
                'type' => $type,
                'statut' => RequestStatus::Publiee,
            ]);

            if ($type === RequestType::Course) {
                $this->createItems($req, $d['items']);
            }

            if ($type === RequestType::Construction) {
                foreach ($d['milestones'] as $i => $m) {
                    $req->milestones()->create([
                        'libelle' => $m['label'],
                        'montant_xof' => $m['amount'],
                        'ordre' => $i + 1,
                    ]);
                }
            }

            return $req->load('items', 'milestones', 'chosenOffer');
        });
    }

    public function update(ServiceRequest $request, array $d): ServiceRequest
    {
        return DB::transaction(function () use ($request, $d) {
            $req = ServiceRequest::whereKey($request->id)->lockForUpdate()->firstOrFail();

            if ($req->statut !== RequestStatus::Publiee || $req->offers()->exists()) {
                abort(409, 'Cette demande ne peut plus être modifiée.');
            }

            $req->fill($this->attributes($req->type, $d));

            if ($req->type === RequestType::Maison && $req->periode_fin->lte($req->periode_debut)) {
                throw ValidationException::withMessages(['end_date' => ['La date de fin doit suivre la date de début.']]);
            }

            // Le devis doit rester égal à la somme des jalons, même après modification.
            if ($req->type === RequestType::Construction && isset($d['quote_amount'])
                && (int) $d['quote_amount'] !== (int) $req->milestones()->sum('montant_xof')) {
                throw ValidationException::withMessages(['quote_amount' => ['Le devis doit égaler la somme des jalons.']]);
            }

            $req->save();

            if ($req->type === RequestType::Course && isset($d['items'])) {
                $req->items()->delete();
                $this->createItems($req, $d['items']);
            }

            return $req->load('items', 'milestones', 'chosenOffer');
        });
    }

    public function cancel(ServiceRequest $request): ServiceRequest
    {
        return DB::transaction(function () use ($request) {
            $req = ServiceRequest::whereKey($request->id)->lockForUpdate()->firstOrFail();

            if ($req->statut !== RequestStatus::Publiee) {
                abort(409, 'Cette demande ne peut plus être annulée.');
            }

            $req->offers()->where('statut', OfferStatus::Proposee->value)
                ->update(['statut' => OfferStatus::Cloturee->value]);
            $req->update(['statut' => RequestStatus::Annulee]);

            return $req->load('items', 'milestones', 'chosenOffer');
        });
    }

    public function listFor(User $user, array $filters, int $perPage): LengthAwarePaginator
    {
        // « Mes offres » côté intervenant : les offres du compte sont jointes en une seule
        // requête (chargement contraint) au lieu d'un appel par demande.
        $with = ['items', 'milestones', 'chosenOffer'];
        $isActiveIntervenant = $user->role === UserRole::Intervenant && $user->statut === UserStatus::Actif;
        if ($isActiveIntervenant) {
            $with['offers'] = fn ($o) => $o->where('intervenant_id', $user->id)->with('intervenant');
        }

        $q = ServiceRequest::with($with)->orderByDesc('id');

        if ($user->role === UserRole::Client) {
            $q->where('client_id', $user->id);
        } elseif ($user->role === UserRole::Intervenant && $user->statut === UserStatus::Actif) {
            $q->where(fn ($w) => $w->where('statut', RequestStatus::Publiee->value)
                ->orWhereHas('offers', fn ($o) => $o->where('intervenant_id', $user->id)));
        } else {
            abort(403, 'Accès interdit.');
        }

        return $q->when($filters['type'] ?? null, fn ($x, $v) => $x->where('type', $v))
            ->when($filters['status'] ?? null, fn ($x, $v) => $x->where('statut', $v))
            ->paginate($perPage);
    }

    private function attributes(RequestType $type, array $d): array
    {
        $attrs = [];
        foreach (['title', 'description', ...self::FIELDS[$type->value]] as $key) {
            if (array_key_exists($key, $d)) {
                $attrs[self::COLUMNS[$key]] = $d[$key];
            }
        }

        return $attrs;
    }

    private function createItems(ServiceRequest $req, array $items): void
    {
        foreach ($items as $i) {
            $req->items()->create(['libelle' => $i['label'], 'quantite' => $i['quantity']]);
        }
    }
}
