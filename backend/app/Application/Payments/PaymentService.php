<?php

namespace App\Application\Payments;

use App\Application\Moderation\SettingService;
use App\Domain\Identity\UserStatus;
use App\Domain\Missions\MissionStatus;
use App\Domain\Payments\LedgerType;
use App\Domain\Payments\PaymentStatus;
use App\Domain\Requests\RequestStatus;
use App\Jobs\SimulatePspWebhook;
use App\Models\LedgerEntry;
use App\Models\Mission;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;
use Illuminate\Validation\ValidationException;
use Throwable;

/** Ordonne les paiements, OTP, mouvements de fonds et clôture selon les états métier autorisés. */
final class PaymentService
{
    private const OTP_TTL = 300;
    private const OTP_MAX_ATTEMPTS = 5;
    private const OTP_RESEND_COOLDOWN = 30;
    private const IDEMPOTENCY_TTL = 86400;   // 24 h

    public function __construct(
        private readonly SettingService $settings,
        private readonly PspSimulator $psp,
    ) {
    }

    /**
     * Initie un paiement au montant de l'offre retenue (jamais fourni par le client).
     *
     * @return array{0: Payment, 1: bool} le paiement et s'il vient d'être créé
     */
    public function initiate(User $client, Mission $mission, string $key): array
    {
        // Un compte « restreint » ne peut plus initier de paiement
        // (défense en profondeur, le middleware 'active' bloque déjà les statuts non actifs).
        if ($client->statut === UserStatus::Restreint) {
            abort(403, 'Votre compte est restreint : les paiements sont suspendus.');
        }

        $existing = Payment::where('cle_idempotence', $key)->first();
        if ($existing) {
            return [$this->sameMissionOrFail($existing, $mission), false];
        }

        // verrou Redis contre le double clic ; la contrainte UNIQUE reste le filet final
        if (! Redis::set("idem:payment:{$key}", 1, 'EX', self::IDEMPOTENCY_TTL, 'NX')) {
            abort(409, 'Une requête avec cette clé d’idempotence est déjà en cours.');
        }

        try {
            $payment = DB::transaction(function () use ($mission, $key) {
                $m = Mission::whereKey($mission->id)->lockForUpdate()->firstOrFail();

                if ($m->statut !== MissionStatus::Attribuee) {
                    abort(409, 'Le paiement doit être effectué avant le démarrage de la mission.');
                }

                // un seul paiement par mission, sauf nouvelle tentative après un échec
                if (Payment::where('mission_id', $m->id)->where('etat', '!=', PaymentStatus::Echec->value)->exists()) {
                    abort(409, 'Un paiement est déjà en cours ou effectué pour cette mission.');
                }

                return Payment::create([
                    'mission_id' => $m->id,
                    'montant_xof' => $m->offer->prix_xof,
                    'etat' => PaymentStatus::Initie,
                    'cle_idempotence' => $key,
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            return [$this->sameMissionOrFail(Payment::where('cle_idempotence', $key)->firstOrFail(), $mission), false];
        } catch (Throwable $e) {
            Redis::del("idem:payment:{$key}");   // rien n'a été créé : la clé redevient utilisable

            throw $e;
        }

        $this->generateOtp($client, $payment);

        return [$payment, true];
    }

    /** Renvoie un OTP pour un paiement initialisé, avec limitation côté Redis. */
    public function resendOtp(User $client, Payment $payment): array
    {
        if ($payment->etat !== PaymentStatus::Initie) {
            abort(409, 'Ce paiement n’attend plus de code de confirmation.');
        }

        $key = "otp:{$client->id}:payment:{$payment->id}";
        $cooldown = (int) config('payment.otp_resend_cooldown', self::OTP_RESEND_COOLDOWN);
        $resendKey = "otp:resend:{$client->id}:payment:{$payment->id}";
        if (! Redis::set($resendKey, 1, 'EX', $cooldown, 'NX')) {
            abort(429, 'Veuillez patienter avant de demander un nouveau code.');
        }

        $code = $this->generatePaymentOtpCode();
        Redis::hmset($key, ['code_hash' => hash_hmac('sha256', $code, config('app.key')), 'attempts' => 0]);
        Redis::expire($key, self::OTP_TTL);
        // Le code OTP n'est jamais journalisé en clair.
        Log::info("OTP de renvoi généré pour le paiement {$payment->id} (utilisateur {$client->id})");

        $response = ['expires_at' => now()->addSeconds(self::OTP_TTL)->toIso8601String()];
        if (app()->environment('local')) {
            $response['otp_code'] = $code;
        }

        return $response;
    }

    /** initie -> attente_fonds : le paiement est soumis au prestataire simulé. */
    public function verifyOtp(User $client, Payment $payment, string $otp): Payment
    {
        $key = "otp:{$client->id}:payment:{$payment->id}";

        DB::transaction(function () use ($payment, $otp, $key) {
            $p = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();

            if ($p->etat !== PaymentStatus::Initie) {
                abort(409, 'Ce paiement n’attend plus de code de confirmation.');
            }

            $data = Redis::hgetall($key);
            if (! $data) {
                throw ValidationException::withMessages(['otp_code' => ['Code expiré ou invalide.']]);
            }

            if (Redis::hincrby($key, 'attempts', 1) > self::OTP_MAX_ATTEMPTS) {
                Redis::del($key);
                abort(429, 'Trop de tentatives. Relancez le paiement.');
            }

            if (! hash_equals($data['code_hash'], hash_hmac('sha256', $otp, config('app.key')))) {
                throw ValidationException::withMessages(['otp_code' => ['Code expiré ou invalide.']]);
            }

            Redis::del($key);   // code à usage unique
            $p->moveTo(PaymentStatus::AttenteFonds);
        });

        $job = SimulatePspWebhook::dispatch($payment->id);
        if (config('psp.mode') === 'delayed') {
            $job->delay(now()->addSeconds((int) config('psp.delay_seconds', 20)));
        }

        return $payment->refresh();
    }

    /** Le client valide la remise : versement à l'intervenant, puis attente de sa confirmation. */
    public function confirmClient(Payment $payment): Payment
    {
        return DB::transaction(function () use ($payment) {
            $p = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();
            $mission = Mission::whereKey($p->mission_id)->lockForUpdate()->firstOrFail();

            if ($mission->statut !== MissionStatus::Livree) {
                abort(409, 'La mission n’est pas encore livrée.');
            }

            $this->release($p, $mission, ['confirme_client_at' => now()]);

            return $p->refresh();
        });
    }

    /** L'intervenant confirme avoir reçu le versement : paiement clôturé, mission et demande terminées. */
    public function confirmIntervenant(Payment $payment): Payment
    {
        return DB::transaction(function () use ($payment) {
            $p = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();

            if ($p->etat !== PaymentStatus::AttenteConfirmation) {
                abort(409, 'Le paiement n’est pas en attente de confirmation par l’intervenant.');
            }

            $p->moveTo(PaymentStatus::Cloture, ['confirme_intervenant_at' => now()]);

            $mission = Mission::with('serviceRequest')->findOrFail($p->mission_id);
            $mission->update(['cloturee_at' => now()]);
            $mission->serviceRequest->update(['statut' => RequestStatus::Terminee]);

            return $p->refresh();
        });
    }

    /**
     * Versement à l'intervenant (confirmation du client ou décision d'un responsable).
     * Le prestataire simulé accepte aussitôt : versement_envoye puis attente_confirmation.
     */
    public function release(Payment $p, Mission $mission, array $extra = []): void
    {
        $p->moveTo(PaymentStatus::VersementEnvoye, $extra);
        $mission->update(['statut' => MissionStatus::Confirmee]);

        LedgerEntry::firstOrCreate(
            ['payment_id' => $p->id, 'type' => LedgerType::SortieIntervenant->value],
            ['montant_xof' => $p->montant_xof, 'reference' => $this->psp->payoutReference()],
        );

        $p->moveTo(PaymentStatus::AttenteConfirmation, [
            'delai_litige_at' => now()->addHours($this->settings->int('payment.dispute_delay_hours', 72)),
        ]);
    }

    /** Reçu généré à la volée à partir du paiement et du journal d'écritures (aucune table dédiée). */
    public function receipt(Payment $payment): array
    {
        if (!in_array($payment->etat, [PaymentStatus::Cloture, PaymentStatus::Rembourse], true)) {
            abort(409, 'Le reçu n’est disponible qu’une fois le paiement clôturé ou remboursé.');
        }

        return [
            'payment' => $payment,
            'ledger_entries' => $payment->ledgerEntries()->orderBy('id')->get(),
            'issued_at' => $payment->confirme_intervenant_at,
            'reference' => 'REC-' . str_pad((string) $payment->id, 8, '0', STR_PAD_LEFT),
        ];
    }

    private function sameMissionOrFail(Payment $existing, Mission $mission): Payment
    {
        if ((int) $existing->mission_id !== $mission->id) {
            abort(409, 'Cette clé d’idempotence a déjà servi pour un autre paiement.');
        }

        return $existing;
    }

    private function generateOtp(User $user, Payment $payment): void
    {
        $code = $this->generatePaymentOtpCode();
        $key = "otp:{$user->id}:payment:{$payment->id}";

        Redis::hmset($key, ['code_hash' => hash_hmac('sha256', $code, config('app.key')), 'attempts' => 0]);
        Redis::expire($key, self::OTP_TTL);
        Redis::set("otp:resend:{$user->id}:payment:{$payment->id}", 1, 'EX', (int) config('payment.otp_resend_cooldown', self::OTP_RESEND_COOLDOWN));

        // Le code OTP n'est jamais journalisé en clair.
        Log::info("OTP généré pour le paiement {$payment->id} (utilisateur {$user->id})");   // pas de SMS réel
    }

    private function generatePaymentOtpCode(): string
    {
        if (app()->environment('testing')) {
            return '123456';
        }

        $demoCode = config('payment.demo_otp_code');
        if (app()->environment('local') && is_string($demoCode) && preg_match('/^\\d{6}$/', $demoCode)) {
            return $demoCode;
        }

        return (string) random_int(100000, 999999);
    }
}
