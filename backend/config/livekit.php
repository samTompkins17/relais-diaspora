<?php

return [
    'url' => env('LIVEKIT_URL'),
    'api_key' => env('LIVEKIT_API_KEY'),
    'api_secret' => env('LIVEKIT_API_SECRET'),

    // Durée de vie par défaut du jeton (secondes) ; modifiable via le paramètre call.token_ttl_seconds.
    'token_ttl' => 300,
];
