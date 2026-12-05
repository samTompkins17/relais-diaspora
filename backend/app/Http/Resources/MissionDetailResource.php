<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MissionDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();

        // la contrepartie : l'intervenant pour le client, le client pour l'intervenant (pseudonyme seul)
        $counterpart = $user && (int) $user->id === (int) $this->serviceRequest->client_id
            ? $this->offer->intervenant
            : $this->serviceRequest->client;

        return (new MissionResource($this->resource))->toArray($request) + [
            'steps' => MissionStepResource::collection($this->steps),
            'payment' => null,   // renseigné avec le module paiement
            'counterpart' => ['id' => $counterpart->id, 'pseudonym' => $counterpart->pseudonyme],
        ];
    }
}
