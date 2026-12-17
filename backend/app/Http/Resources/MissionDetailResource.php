<?php

namespace App\Http\Resources;

use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Complète la mission avec ses étapes, le dernier paiement et le pseudonyme de la contrepartie. */
class MissionDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        // la contrepartie : l'intervenant pour le client, le client pour l'intervenant (pseudonyme seul)
        $counterpart = $user && (int) $user->id === (int) $this->serviceRequest->client_id
            ? $this->offer->intervenant
            : $this->serviceRequest->client;

        // dernier paiement de la mission (après un échec, une nouvelle tentative crée un nouveau paiement)
        $payment = Payment::where('mission_id', $this->id)->latest('id')->first();

        return (new MissionResource($this->resource))->toArray($request) + [
            'steps' => MissionStepResource::collection($this->steps),
            'payment' => $payment ? new PaymentResource($payment) : null,
            'counterpart' => ['id' => $counterpart->id, 'pseudonym' => $counterpart->pseudonyme],
        ];
    }
}
