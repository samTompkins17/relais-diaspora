<?php

namespace App\Http\Requests;

use App\Domain\Requests\RequestType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Valide les champs propres à chaque type de demande, dont l’égalité devis/jalons en construction. */
class CreateRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $base = [
            'type' => ['required', Rule::enum(RequestType::class)],
            'title' => ['required', 'string', 'max:150'],
            'description' => ['required', 'string', 'max:5000'],
        ];

        $byType = match ($this->input('type')) {
            'course' => [
                'location' => ['required', 'string', 'max:255'],
                'deadline' => ['required', 'date', 'after:now'],
                'budget_max' => ['required', 'integer', 'min:1'],
                'items' => ['required', 'array', 'min:1'],
                'items.*.label' => ['required', 'string', 'max:150', 'distinct'],
                'items.*.quantity' => ['required', 'integer', 'min:1'],
            ],
            'service' => [
                'category' => ['required', 'string', 'max:100'],
                'appointment_at' => ['required', 'date', 'after:now'],
                'location' => ['nullable', 'string', 'max:255'],
                'budget_max' => ['nullable', 'integer', 'min:0'],
            ],
            'maison' => [
                'start_date' => ['required', 'date_format:Y-m-d', 'after:today'],
                'end_date' => ['required', 'date_format:Y-m-d', 'after:start_date'],
                'address' => ['required', 'string', 'max:255'],
                'budget_max' => ['nullable', 'integer', 'min:0'],
            ],
            'construction' => [
                'quote_amount' => ['required', 'integer', 'min:1'],
                'location' => ['nullable', 'string', 'max:255'],
                'milestones' => ['required', 'array', 'min:1'],
                'milestones.*.label' => ['required', 'string', 'max:150'],
                'milestones.*.amount' => ['required', 'integer', 'min:1'],
            ],
            default => [],
        };

        return $base + $byType;
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if ($this->input('type') !== 'construction' || $validator->errors()->isNotEmpty()) {
                return;
            }

            $sum = (int) collect($this->input('milestones'))->sum('amount');
            if ($sum !== (int) $this->input('quote_amount')) {
                $validator->errors()->add('milestones', 'La somme des jalons doit être égale au devis.');
            }
        }];
    }
}
