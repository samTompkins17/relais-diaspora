<?php

namespace App\Application\Files;

use App\Domain\Files\FileType;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Stocke les pièces dans le disque privé après validation du format et nettoyage des métadonnées d’image. */
final class FileService
{
    public function store(User $user, UploadedFile $upload, FileType $type): StoredFile
    {
        $mime = $upload->getMimeType();
        $ext = match ($mime) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'application/pdf' => 'pdf',
            default => abort(422, 'Type de fichier non autorisé.'),
        };

        $content = $mime === 'application/pdf'
            ? file_get_contents($upload->getRealPath())
            : $this->stripExif($upload->getRealPath(), $mime);

        $path = "files/{$user->id}/" . Str::uuid() . ".{$ext}";
        Storage::disk('local')->put($path, $content);   // disque privé

        return StoredFile::create([
            'proprietaire_id' => $user->id,
            'chemin' => $path,
            'mime' => $mime,
            'taille' => strlen($content),
            'type' => $type,
        ]);
    }

    /** Ré-encodage GD : supprime EXIF et GPS. Limite les dimensions pour bloquer les decompression bombs. */
    private function stripExif(string $path, string $mime): string
    {
        $info = @getimagesize($path);
        if ($info === false) {
            abort(422, 'Image illisible.');
        }

        [$width, $height] = $info;
        if ($width <= 0 || $height <= 0 || $width * $height > 25_000_000) {
            abort(422, 'Image trop grande : dimensions maximales 5000x5000.');
        }

        $img = $mime === 'image/png' ? @imagecreatefrompng($path) : @imagecreatefromjpeg($path);
        if ($img === false) {
            abort(422, 'Image illisible.');
        }

        ob_start();
        if ($mime === 'image/png') {
            imagesavealpha($img, true);
            imagepng($img);
        } else {
            imagejpeg($img, null, 90);
        }

        $content = ob_get_clean();
        imagedestroy($img);

        return $content;
    }
}
