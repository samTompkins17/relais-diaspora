<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Valide le code OTP associé à la confirmation d’un paiement. */
class VerifyPaymentOtpRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['otp_code' => ['required', 'string', 'min:4', 'max:10']];
    }
}
