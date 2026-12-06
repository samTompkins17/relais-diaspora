<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Payments\PaymentService;
use App\Http\Controllers\Controller;
use App\Http\Requests\CreatePaymentRequest;
use App\Http\Requests\VerifyPaymentOtpRequest;
use App\Http\Resources\LedgerEntryResource;
use App\Http\Resources\PaymentResource;
use App\Models\Mission;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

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

    public function receipt(Payment $payment, PaymentService $svc): JsonResponse
    {
        Gate::authorize('view', $payment);

        $receipt = $svc->receipt($payment);

        return response()->json([
            'payment' => new PaymentResource($receipt['payment']),
            'ledger_entries' => LedgerEntryResource::collection($receipt['ledger_entries']),
            'issued_at' => $receipt['issued_at'],
            'reference' => $receipt['reference'],
        ]);
    }
}
