<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Valide le code de remise saisi pour confirmer la livraison d’une mission. */
class DeliverMissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['delivery_code' => ['required', 'string', 'min:4', 'max:32']];
    }
}
