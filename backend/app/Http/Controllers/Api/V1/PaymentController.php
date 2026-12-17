<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Payments\PaymentService;
use App\Application\Payments\ReceiptPdf;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreatePaymentRequest;
use App\Http\Requests\VerifyPaymentOtpRequest;
use App\Http\Resources\LedgerEntryResource;
use App\Http\Resources\PaymentResource;
use App\Models\Mission;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

/** Expose le cycle de paiement, ses confirmations et le reçu JSON ou PDF. */
class PaymentController extends Controller
{
    public function store(CreatePaymentRequest $r, PaymentService $svc): JsonResponse
    {
        $mission = Mission::findOrFail((int) $r->input('mission_id'));
        Gate::authorize('owner', $mission);

        [$payment, $created] = $svc->initiate($r->user(), $mission, $r->input('idempotency_key'));

        return response()->json(new PaymentResource($payment), $created ? 201 : 200);
    }

    public function show(Payment $payment): JsonResponse
    {
        Gate::authorize('view', $payment);

        return response()->json(new PaymentResource($payment));
    }

    public function verifyOtp(VerifyPaymentOtpRequest $r, Payment $payment, PaymentService $svc): JsonResponse
    {
        Gate::authorize('client', $payment);

        return response()->json(new PaymentResource($svc->verifyOtp($r->user(), $payment, $r->input('otp_code'))));
    }

    public function resendOtp(Request $r, Payment $payment, PaymentService $svc): JsonResponse
    {
        Gate::authorize('client', $payment);

        return response()->json($svc->resendOtp($r->user(), $payment), 202);
    }

    public function confirmClient(Payment $payment, PaymentService $svc): JsonResponse
    {
        Gate::authorize('client', $payment);

        return response()->json(new PaymentResource($svc->confirmClient($payment)));
    }

    public function confirmIntervenant(Payment $payment, PaymentService $svc): JsonResponse
    {
        Gate::authorize('intervenant', $payment);

        return response()->json(new PaymentResource($svc->confirmIntervenant($payment)));
    }

    /** Reçu en JSON (par défaut) ou en PDF (Accept: application/pdf). */
    public function receipt(Request $request, Payment $payment, PaymentService $svc, ReceiptPdf $pdf): Response
    {
        Gate::authorize('view', $payment);

        $receipt = $svc->receipt($payment);

        if ($request->prefers(['application/json', 'application/pdf']) === 'application/pdf') {
            $lines = [
                'Référence : '.$receipt['reference'],
                "Paiement n° {$payment->id} - Mission n° {$payment->mission_id}",
                'Montant : '.number_format($payment->montant_xof, 0, ',', ' ').' FCFA',
                'Émis le : '.($receipt['issued_at']?->format('d/m/Y H:i') ?? '-'),
                '',
                'Écritures du journal :',
            ];
            foreach ($receipt['ledger_entries'] as $entry) {
                $lines[] = '- '.$entry->type->value.' : '.number_format($entry->montant_xof, 0, ',', ' ')
                    ." FCFA (réf. {$entry->reference})";
            }

            return response($pdf->render('Reçu de paiement - Relais Diaspora', $lines), 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'attachment; filename="recu-'.$receipt['reference'].'.pdf"',
            ]);
        }

        return response()->json([
            'payment' => new PaymentResource($receipt['payment']),
            'ledger_entries' => LedgerEntryResource::collection($receipt['ledger_entries']),
            'issued_at' => $receipt['issued_at'],
            'reference' => $receipt['reference'],
        ]);
    }
}
