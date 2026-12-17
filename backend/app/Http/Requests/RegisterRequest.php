<?php

namespace App\Http\Requests;

use App\Rules\NoContactDetails;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Valide les données de création d’un compte et le rôle demandé à l’inscription. */
class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'pseudonym' => [
                'required', 'string', 'min:2', 'max:80',
                new NoContactDetails(),
                Rule::unique('users', 'pseudonyme'),   // le pseudonyme identifie l'utilisateur : il est unique
            ],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:client,intervenant'],
            'consent' => ['required', 'accepted'],
        ];
    }
}
