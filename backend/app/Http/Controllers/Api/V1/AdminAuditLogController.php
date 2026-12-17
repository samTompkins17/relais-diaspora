<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminAuditLogResource;
use App\Models\AdminAuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Expose en lecture les entrées d’audit des actions d’administration. */
class AdminAuditLogController extends Controller
{
    public function index(Request $r): JsonResponse
    {
        $r->validate([
            'admin_id' => ['nullable', 'integer', 'min:1'],
            'action' => ['nullable', 'string', 'max:100'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = AdminAuditLog::orderByDesc('id')
            ->when($r->input('admin_id'), fn ($q, $v) => $q->where('admin_id', $v))
            ->when($r->input('action'), fn ($q, $v) => $q->where('action', $v))
            ->when($r->input('date_from'), fn ($q, $v) => $q->whereDate('created_at', '>=', $v))
            ->when($r->input('date_to'), fn ($q, $v) => $q->whereDate('created_at', '<=', $v))
            ->paginate((int) $r->input('per_page', 15));

        return response()->json([
            'data' => AdminAuditLogResource::collection($page->items()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }
}
