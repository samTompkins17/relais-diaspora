<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Valide les champs modifiables d’une demande selon son type. */
class UpdateRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $common = [
            'title' => ['sometimes', 'string', 'max:150'],
            'description' => ['sometimes', 'string'],
        ];

        $byType = match ($this->route('serviceRequest')->type->value) {
            'course' => [
                'location' => ['sometimes', 'string', 'max:255'],
                'deadline' => ['sometimes', 'date', 'after:now'],
                'budget_max' => ['sometimes', 'integer', 'min:1'],
                'items' => ['sometimes', 'array', 'min:1'],
                'items.*.label' => ['required', 'string', 'max:150', 'distinct'],
                'items.*.quantity' => ['required', 'integer', 'min:1'],
            ],
            'service' => [
                'category' => ['sometimes', 'string', 'max:100'],
                'appointment_at' => ['sometimes', 'date', 'after:now'],
                'location' => ['sometimes', 'nullable', 'string', 'max:255'],
                'budget_max' => ['sometimes', 'nullable', 'integer', 'min:0'],
            ],
            'maison' => [
                'start_date' => ['sometimes', 'date_format:Y-m-d'],
                'end_date' => ['sometimes', 'date_format:Y-m-d'],
                'address' => ['sometimes', 'string', 'max:255'],
                'budget_max' => ['sometimes', 'nullable', 'integer', 'min:0'],
            ],
            default => [
                'location' => ['sometimes', 'nullable', 'string', 'max:255'],
                'quote_amount' => ['sometimes', 'integer', 'min:1'],
            ],
        };

        return $common + $byType;
    }
}
