<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Valide l’identifiant du défi OTP dont le code doit être renvoyé. */
final class ResendLoginOtpRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'challenge_id' => ['required', 'uuid'],
        ];
    }
}
