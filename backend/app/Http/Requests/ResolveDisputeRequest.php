<?php

namespace App\Http\Requests;

use App\Domain\Payments\DisputeDecision;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Valide la décision finale du responsable pour un litige ouvert. */
class ResolveDisputeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['decision' => ['required', Rule::enum(DisputeDecision::class)]];
    }
}
