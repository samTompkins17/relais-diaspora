<?php

namespace App\Http\Requests;

use App\Domain\Identity\UserRole;
use App\Domain\Identity\UserStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Valide les changements de rôle ou de statut soumis par un administrateur. */
class UpdateAdminUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'role' => ['sometimes', Rule::enum(UserRole::class)],
            'status' => ['sometimes', Rule::enum(UserStatus::class)],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if (! $this->hasAny(['role', 'status'])) {
                $validator->errors()->add('role', 'Indiquez un rôle ou un statut.');
            }
        }];
    }
}
