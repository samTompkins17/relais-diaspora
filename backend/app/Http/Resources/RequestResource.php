<?php

namespace App\Http\Resources;

use App\Domain\Requests\RequestType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        // adresse : le client propriétaire, ou l'intervenant dont l'offre est retenue
        $seesAddress = $user && (
            (int) $user->id === (int) $this->client_id
            || ($this->offre_choisie_id && (int) $this->chosenOffer?->intervenant_id === (int) $user->id)
        );

        return [
            'id' => $this->id,
            'client_id' => $this->client_id,
            'type' => $this->type,
            'title' => $this->titre,
            'description' => $this->description,
            'status' => $this->statut,
            'selected_offer_id' => $this->offre_choisie_id,
            'location' => $this->lieu,
            'deadline' => $this->delai_at,
            'budget_max' => $this->budget_max_xof,
            'category' => $this->categorie,
            'appointment_at' => $this->rendez_vous_at,
            'start_date' => $this->periode_debut?->toDateString(),
            'end_date' => $this->periode_fin?->toDateString(),
            'address' => $seesAddress ? $this->adresse : null,
            'quote_amount' => $this->devis_xof,
            'items' => $this->items->map(fn ($i) => ['label' => $i->libelle, 'quantity' => $i->quantite])->values(),
            'created_at' => $this->created_at,
            'milestones' => $this->when(
                $this->type === RequestType::Construction,
                fn () => $this->milestones->map(fn ($m) => [
                    'id' => $m->id,
                    'request_id' => $m->request_id,
                    'label' => $m->libelle,
                    'amount' => $m->montant_xof,
                    'position' => $m->ordre,
                    'status' => $m->statut,
                    'payment_id' => $m->payment_id,
                    'validated_at' => $m->valide_at,
                ])->values(),
            ),
        ];
    }
}
