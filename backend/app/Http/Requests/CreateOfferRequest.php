<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Valide le prix et le délai proposés par un intervenant sur une demande. */
class CreateOfferRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'price' => ['required', 'integer', 'min:1'],
            'estimated_delay_hours' => ['required', 'integer', 'min:1'],
        ];
    }
}
