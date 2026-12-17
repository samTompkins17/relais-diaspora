<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Valide le motif fourni pour l’ouverture d’un litige sur un paiement. */
class CreateDisputeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // pas de pièces jointes propres au litige (DDD) : le responsable examine les preuves existantes
        return ['reason' => ['required', 'string', 'min:10', 'max:2000']];
    }
}
