<?php

namespace App\Http\Controllers\Api\V1;

use App\Application\Admin\AdminService;
use App\Domain\Identity\UserRole;
use App\Domain\Identity\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateAdminUserRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Liste les comptes et délègue à l’application les changements de rôle ou de statut. */
class AdminUserController extends Controller
{
    public function index(Request $r): JsonResponse
    {
        $r->validate([
            'role' => ['nullable', Rule::enum(UserRole::class)],
            'status' => ['nullable', Rule::enum(UserStatus::class)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = User::orderBy('id')
            ->when($r->input('role'), fn ($q, $v) => $q->where('role', $v))
            ->when($r->input('status'), fn ($q, $v) => $q->where('statut', $v))
            ->paginate((int) $r->input('per_page', 15));

        return response()->json([
            'data' => UserResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function update(UpdateAdminUserRequest $r, User $user, AdminService $svc): JsonResponse
    {
        return response()->json(new UserResource($svc->updateUser($r->user(), $user, $r->validated())));
    }
}
