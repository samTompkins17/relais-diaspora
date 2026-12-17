<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Valide la déclaration d’étape et les références de preuve associées. */
class CreateMissionStepRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'step' => ['required', Rule::in(['en_cours', 'preuve_deposee', 'en_route'])],
            'note' => ['nullable', 'string', 'max:2000'],
            'file_id' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
