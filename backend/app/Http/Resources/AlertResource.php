<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Formate une alerte et les éléments de détection utiles à son examen. */
class AlertResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'detection_log_id' => $this->detection_log_id,
            'status' => $this->statut,
            'handled_by' => $this->traite_par,
            'decision' => $this->decision,
            'handled_at' => $this->traite_at,
            // extension du contrat : de quoi examiner la détection liée (pseudonyme seulement)
            'detection' => $this->whenLoaded('detectionLog', function () {
                $rules = $this->detectionLog->regles_declenchees ?? [];
                $messageId = $rules['message_id'] ?? null;
                
                // Récupérer le contenu du message si disponible
                $messageContent = null;
                if ($messageId) {
                    $message = \App\Models\Message::find($messageId);
                    if ($message) {
                        $messageContent = $message->texte_filtre;
                    }
                }
                
                return [
                    'user_id' => $this->detectionLog->user_id,
                    'pseudonym' => $this->detectionLog->user->pseudonyme,
                    'source' => $this->detectionLog->source,
                    'rules' => array_filter($rules, fn($k) => $k !== 'message_id', ARRAY_FILTER_USE_KEY),
                    'score' => $this->detectionLog->score,
                    'decision' => $this->detectionLog->decision,
                    'created_at' => $this->detectionLog->created_at,
                    'message_id' => $messageId,
                    'message_content' => $messageContent,
                ];
            }),
        ];
    }
}
