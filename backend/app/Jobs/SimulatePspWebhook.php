<?php

namespace App\Jobs;

use App\Application\Payments\PspSimulator;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

/** Réponse du prestataire simulé, selon PSP_SIMULATOR_MODE : succès, échec, retard ou rejeu. */
class SimulatePspWebhook implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public function __construct(public int $paymentId)
    {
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
