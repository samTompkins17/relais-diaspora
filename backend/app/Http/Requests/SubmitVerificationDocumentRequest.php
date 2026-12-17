<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use App\Domain\Identity\SpecialtyType;

/** Valide la spécialité et restreint la pièce d’identité aux fichiers du compte courant. */
class SubmitVerificationDocumentRequest extends FormRequest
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
            'specialty_type' => ['required', Rule::enum(SpecialtyType::class)],
            'file_id' => [
                'required',
                'integer',
                Rule::exists('files', 'id')->where('proprietaire_id', $this->user()?->id),
            ],
        ];
    }
}
