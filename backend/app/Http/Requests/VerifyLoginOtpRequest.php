<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

// En gros tous les fichiers de la classe FormRequest sont utilisés pour gérer la validation des requêtes HTTP entrantes dans une application Laravel. Ils permettent de définir des règles de validation spécifiques pour chaque type de requête, comme l'inscription, la connexion ou la vérification d'un code OTP. Ces classes facilitent la gestion des erreurs de validation et garantissent que les données reçues par l'application sont conformes aux attentes avant d'être traitées.
// Ce fichier définit la classe VerifyLoginOtpRequest qui étend FormRequest pour gérer la validation des requêtes de vérification du code OTP.

class VerifyLoginOtpRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Definir les règles de validation pour la vérification du code OTP
            'challenge_id' => ['required', 'string'],
            'otp_code' => ['required', 'string', 'min:6', 'max:6'],
        ];
    }
}
