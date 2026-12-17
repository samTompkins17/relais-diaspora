<?php

namespace App\Http\Requests;

use App\Application\Admin\SettingCatalog;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Valide uniquement les réglages catalogués et leurs valeurs entières dans les bornes prévues. */
class UpdateSettingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        // le contrat attend une chaîne : un entier JSON est accepté et converti
        if (is_int($this->input('value')) || is_float($this->input('value'))) {
            $this->merge(['value' => (string) $this->input('value')]);
        }
    }

    public function rules(): array
    {
        return [
            'key' => ['required', 'string', 'max:100', Rule::in(array_keys(SettingCatalog::INTEGERS))],
            'value' => ['required', 'string', 'max:500'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            $key = $this->input('key');

            if ($validator->errors()->isNotEmpty() || ! isset(SettingCatalog::INTEGERS[$key])) {
                return;
            }

            [, $min, $max] = SettingCatalog::INTEGERS[$key];
            $value = $this->input('value');

            if (! ctype_digit($value) || (int) $value < $min || (int) $value > $max) {
                $validator->errors()->add('value', "La valeur doit être un entier entre {$min} et {$max}.");
            }
        }];
    }
}
