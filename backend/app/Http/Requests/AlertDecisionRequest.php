<?php

namespace App\Http\Requests;

use App\Domain\Moderation\AlertDecision;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Valide la décision du responsable concernant une alerte de modération. */
class AlertDecisionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['decision' => ['required', Rule::enum(AlertDecision::class)]];
    }
}
