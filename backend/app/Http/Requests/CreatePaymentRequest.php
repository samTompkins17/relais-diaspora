<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Valide une initiation de paiement sans accepter de montant fourni par le client. */
class CreatePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['idempotency_key' => $this->header('Idempotency-Key')]);
    }

    public function rules(): array
    {
        return [
            'idempotency_key' => ['required', 'string', 'min:8', 'max:128'],
            'mission_id' => ['required', 'integer', 'min:1', 'exists:missions,id'],
            // le montant vient de l'offre retenue ; le paiement par jalon relève de F16 (module S)
            'milestone_id' => ['nullable', 'prohibited'],
        ];
    }

    public function messages(): array
    {
        return ['milestone_id.prohibited' => 'Le paiement par jalon n’est pas encore disponible.'];
    }
}
