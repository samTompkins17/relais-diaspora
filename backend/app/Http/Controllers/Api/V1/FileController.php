<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Application\Files\FileService;
use App\Domain\Files\FileType;
use App\Http\Controllers\Controller;
use App\Http\Requests\UploadFileRequest;
use App\Http\Resources\FileResource;
use App\Models\StoredFile;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;


/** Reçoit les fichiers et les sert uniquement après vérification de leur autorisation d’accès. */
class FileController extends Controller
{
    public function store(UploadFileRequest $r, FileService $files): JsonResponse
    {
        $f = $files->store(
            $r->user(),
            $r->file('file'),
            FileType::from($r->input('type'))
        );

        return response()->json(new FileResource($f), 201);
    }

    public function show(StoredFile $file): StreamedResponse
    {
        Gate::authorize('view', $file);

        return Storage::disk('local')->download($file->chemin, null, [
            'Content-Type' => $file->mime,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
