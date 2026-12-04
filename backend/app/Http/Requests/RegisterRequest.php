<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
// Ce fichier définit la classe RegisterRequest qui étend FormRequest pour gérer la validation des requêtes d'inscription.

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Définir les règles de validation pour l'inscription
            'pseudonym' => ['required', 'string', 'min:2', 'max:80', 'unique:users,pseudonyme'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:30', 'unique:users,telephone'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:client,intervenant'],
            'consent' => ['required', 'accepted'],
        ];
    }
}
