<?php

namespace App\Application\Payments;

use App\Application\Moderation\ContentGuard;
use App\Domain\Missions\MissionStatus;
use App\Domain\Payments\DisputeDecision;
use App\Domain\Payments\DisputeStatus;
use App\Domain\Payments\LedgerType;
use App\Domain\Payments\PaymentStatus;
use App\Domain\Requests\RequestStatus;
use App\Models\Dispute;
use App\Models\LedgerEntry;
use App\Models\Mission;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/** Ouvre les litiges selon l’état du paiement et applique la décision de versement ou de remboursement. */
final class DisputeService
{
    public function __construct(
        private readonly PaymentService $payments,
        private readonly PspSimulator $psp,
        private readonly ContentGuard $guard,
    ) {
    }

    /**
     * Le client conteste tant que les fonds sont séquestrés, ou si l'intervenant n'a pas confirmé
     * après le délai de confirmation. L'intervenant déclare un non-reçu une fois le délai dépassé.
     * Le litige gèle le paiement.
     */
    public function open(User $user, Payment $payment, string $reason): Dispute
    {
        // Modérer le motif du litige
        $this->guard->assertClean($user, 'motif', ['motif' => $reason]);

        return DB::transaction(function () use ($user, $payment, $reason) {
            $p = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();
            $mission = Mission::with('serviceRequest', 'offer')->findOrFail($p->mission_id);

            $isClient = (int) $mission->serviceRequest->client_id === $user->id;

            if ($isClient) {
                // Le client peut contester si :
                // 1. Les fonds sont séquestrés (avant confirmation client)
                // 2. L'intervenant n'a pas confirmé après le délai (ghost)
                $canDispute = $p->etat === PaymentStatus::Sequestre ||
                    ($p->etat === PaymentStatus::AttenteConfirmation && 
                     $p->delai_litige_at !== null && 
                     now()->gt($p->delai_litige_at));
                
                if (!$canDispute) {
                    abort(409, 'Le client ne peut contester que tant que les fonds sont séquestrés ou si l\'intervenant n\'a pas confirmé dans les délais.');
                }
            } else {
                // L'intervenant peut déclarer un non-reçu si le délai est dépassé
                if ($p->etat !== PaymentStatus::AttenteConfirmation) {
                    abort(409, 'Un non-reçu ne peut être déclaré que pendant l’attente de confirmation.');
                }
                if ($p->delai_litige_at === null || now()->lt($p->delai_litige_at)) {
                    abort(409, 'Le délai de confirmation n’est pas encore dépassé.');
                }
            }

            $p->moveTo(PaymentStatus::Litige);

            return Dispute::create([
                'payment_id' => $p->id,
                'ouvert_par' => $user->id,
                'motif' => $reason,
                'etat' => DisputeStatus::Ouvert,
            ]);
        });
    }

    /** Décision d'un responsable : versement à l'intervenant ou remboursement au client. */
    public function resolve(User $responsable, Dispute $dispute, DisputeDecision $decision): Dispute
    {
        return DB::transaction(function () use ($responsable, $dispute, $decision) {
            $d = Dispute::whereKey($dispute->id)->lockForUpdate()->firstOrFail();

            if ($d->etat !== DisputeStatus::Ouvert) {
                abort(409, 'Ce litige a déjà été tranché.');
            }

            $p = Payment::whereKey($d->payment_id)->lockForUpdate()->firstOrFail();
            $mission = Mission::with('serviceRequest')->whereKey($p->mission_id)->lockForUpdate()->firstOrFail();

            if ($decision === DisputeDecision::Versement) {
                $this->payments->release($p, $mission);
            } else {
                if (LedgerEntry::where('payment_id', $p->id)->where('type', LedgerType::SortieIntervenant->value)->exists()) {
                    abort(409, 'Les fonds ont déjà été versés : remboursement impossible.');
                }

                $p->moveTo(PaymentStatus::Rembourse);
                LedgerEntry::create([
                    'payment_id' => $p->id,
                    'type' => LedgerType::Remboursement,
                    'montant_xof' => $p->montant_xof,
                    'reference' => $this->psp->refundReference(),
                ]);
                $mission->update(['statut' => MissionStatus::Annulee]);
                $mission->serviceRequest->update(['statut' => RequestStatus::Annulee]);
            }

            $d->update([
                'etat' => DisputeStatus::Tranche,
                'decision' => $decision,
                'decide_par' => $responsable->id,
                'decide_at' => now(),
            ]);

            return $d;
        });
    }
}
