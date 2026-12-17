<?php

namespace App\Http\Resources;

use App\Models\Message;
use App\Models\Mission;
use App\Models\MissionStep;
use App\Models\ServiceRequest;
use App\Models\StoredFile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Ce que le responsable examine : paiement, étapes, fichiers de preuve et messages filtrés. */
class DisputeDetailResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $missionId = $this->payment->mission_id;
        $steps = MissionStep::where('mission_id', $missionId)->orderBy('id')->get();
        $files = StoredFile::whereIn('id', $steps->pluck('fichier_id')->filter()->all())->orderBy('id')->get();
        $messages = Message::with('sender')->where('mission_id', $missionId)->orderBy('id')->get();

        // Récupérer la mission et la demande pour les informations contextuelles
        $mission = Mission::with('serviceRequest', 'offer')->find($missionId);
        $request = $mission?->serviceRequest;

        return (new DisputeResource($this->resource))->toArray($request) + [
            'payment' => new PaymentResource($this->payment),
            'mission_steps' => MissionStepResource::collection($steps),
            'files' => FileResource::collection($files),
            'messages' => MessageResource::collection($messages),
            // Informations contextuelles pour le responsable
            'mission' => $mission ? [
                'id' => $mission->id,
                'statut' => $mission->statut->value,
                'request_id' => $mission->request_id,
                'offer_id' => $mission->offer_id,
            ] : null,
            'request' => $request ? [
                'id' => $request->id,
                'titre' => $request->titre,
                'type' => $request->type->value,
                'client_id' => $request->client_id,
                'lieu' => $request->lieu,
            ] : null,
        ];
    }
}
