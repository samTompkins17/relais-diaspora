<?php

namespace App\Console\Commands;

use App\Application\Payments\PspSimulator;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

/** Déclenche manuellement un événement du prestataire de paiement simulé. */
class SimulatePsp extends Command
{
    protected $signature = 'psp:simulate {payment : Identifiant du paiement}
        {--event=payment_succeeded : payment_succeeded ou payment_failed}
        {--replay : Envoyer deux fois le même événement}';

    protected $description = 'Envoie un webhook signé du prestataire de paiement simulé';

    public function handle(PspSimulator $psp): int
    {
        $event = (string) $this->option('event');
        if (! in_array($event, ['payment_succeeded', 'payment_failed'], true)) {
            $this->error('Événement inconnu : payment_succeeded ou payment_failed.');

            return self::FAILURE;
        }

        $eventId = (string) Str::uuid();
        $psp->send((int) $this->argument('payment'), $event, $eventId);

        if ($this->option('replay')) {
            $psp->send((int) $this->argument('payment'), $event, $eventId);
        }

        $this->info("Webhook {$event} envoyé pour le paiement {$this->argument('payment')}.");

        return self::SUCCESS;
    }
}
