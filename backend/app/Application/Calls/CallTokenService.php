<?php

namespace App\Application\Calls;

use App\Application\Moderation\SettingService;
use App\Domain\Missions\MissionStatus;
use App\Models\Mission;
use App\Models\User;

/** Émet les jetons d’appel limités à une mission, à l’audio et à une durée configurée. */
final class CallTokenService
{
    public function __construct(private readonly SettingService $settings)
    {
    }

    /** @return array{token: string, expires_at: string, identity: string} */
    public function issue(User $user, Mission $mission): array
    {
        $key = (string) config('livekit.api_key');
        $secret = (string) config('livekit.api_secret');

        if ($key === '' || $secret === '') {
            abort(503, 'Le service d’appel n’est pas configuré.');
        }

        if ($mission->statut === MissionStatus::Annulee) {
            abort(403, 'Aucun appel n’est possible sur une mission annulée.');
        }

        $ttl = $this->settings->int('call.token_ttl_seconds', (int) config('livekit.token_ttl', 300));
        $now = now();
        $expiresAt = $now->copy()->addSeconds($ttl);

        $claims = [
            'iss' => $key,
            'sub' => 'user-' . $user->id,   // identifiant technique unique dans la salle
            'name' => $user->pseudonyme,    // seul nom affiché : le pseudonyme
            'nbf' => $now->timestamp - 5,
            'exp' => $expiresAt->timestamp,
            'video' => [
                'room' => "mission-{$mission->id}",
                'roomJoin' => true,
                'canSubscribe' => true,
                'canPublish' => true,
                'canPublishData' => false,
                'canPublishSources' => ['microphone'],   // audio uniquement, aucun droit d'enregistrement
            ],
        ];

        return [
            'token' => $this->jwt($claims, $secret),
            'expires_at' => $expiresAt->toIso8601String(),
            'identity' => $user->pseudonyme,
        ];
    }

    private function jwt(array $claims, string $secret): string
    {
        $b64 = fn (string $data): string => rtrim(strtr(base64_encode($data), '+/', '-_'), '=');

        $header = $b64(json_encode(['alg' => 'HS256', 'typ' => 'JWT'], JSON_THROW_ON_ERROR));
        $payload = $b64(json_encode($claims, JSON_THROW_ON_ERROR));
        $signature = $b64(hash_hmac('sha256', "{$header}.{$payload}", $secret, true));

        return "{$header}.{$payload}.{$signature}";
    }
}
