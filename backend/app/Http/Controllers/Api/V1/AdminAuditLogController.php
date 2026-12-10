<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminAuditLogResource;
use App\Models\AdminAuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAuditLogController extends Controller
{
    public function index(Request $r): JsonResponse
    {
        $r->validate(['per_page' => ['nullable', 'integer', 'min:1', 'max:100']]);

        $page = AdminAuditLog::orderByDesc('id')->paginate((int) $r->input('per_page', 15));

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
