<?php

return [
    // Secret partagé avec le prestataire simulé (HMAC). Jamais dans Git.
    'webhook_secret' => env('PSP_WEBHOOK_SECRET'),

    // Adresse du webhook, vue depuis le conteneur qui envoie la notification.
    'webhook_url' => env('PSP_WEBHOOK_URL', rtrim(env('APP_URL', 'http://localhost'), '/') . '/api/v1/webhooks/psp'),

    // Scénario du simulateur : success, failure, delayed ou replay (même événement envoyé deux fois).
    'mode' => env('PSP_SIMULATOR_MODE', 'success'),
    'delay_seconds' => (int) env('PSP_SIMULATOR_DELAY', 20),

    // Fenêtre d'horodatage acceptée pour occurred_at.
    'tolerance_seconds' => 300,
];
