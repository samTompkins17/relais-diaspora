<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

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
