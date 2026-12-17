<?php

namespace App\Jobs;

use App\Application\Payments\PspSimulator;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/** Réponse du prestataire simulé, selon PSP_SIMULATOR_MODE : succès, échec, retard ou rejeu. */
class SimulatePspWebhook implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /** Filet de sécurité : si le webhook n'aboutit pas, le job est retenté (le webhook
     *  applicatif déduplique par event_id, une relance est sans effet de bord). */
    public int $tries = 3;

    public function __construct(public int $paymentId)
    {
    }

    /** @return array<int, int> secondes avant chaque nouvelle tentative */
    public function backoff(): array
    {
        return [10, 60];
    }

    /** Échec définitif : le paiement resterait bloqué en attente_fonds, on le trace. */
    public function failed(Throwable $e): void
    {
        Log::error("Webhook PSP simulé en échec après {$this->tries} tentatives", [
            'payment_id' => $this->paymentId,
            'error' => $e->getMessage(),
        ]);
    }

    public function handle(PspSimulator $psp): void
    {
        match (config('psp.mode')) {
            'failure' => $psp->send($this->paymentId, 'payment_failed'),
            'replay' => $this->replay($psp),
            default => $psp->send($this->paymentId, 'payment_succeeded'),   // success et delayed
        };
    }

    private function replay(PspSimulator $psp): void
    {
        $eventId = (string) Str::uuid();
        $psp->send($this->paymentId, 'payment_succeeded', $eventId);
        $psp->send($this->paymentId, 'payment_succeeded', $eventId);   // même événement, envoyé deux fois
    }
}
