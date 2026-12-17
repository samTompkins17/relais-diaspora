<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;
use App\Domain\Files\FileType;

/** Valide le format, la taille et la catégorie d’un fichier avant son stockage privé. */
class UploadFileRequest extends FormRequest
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
            'file' => ['required', File::types(['jpg', 'jpeg', 'png', 'pdf'])->max(5 * 1024)], // 5 Mo
            'type' => ['required', Rule::enum(FileType::class)],
        ];
    }

}
