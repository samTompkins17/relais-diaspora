<?php

namespace App\Application\Files;
use App\Models\User;
use App\Models\StoredFile;  
use App\Domain\Files\FileType;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Service historique d’upload : stocke les pièces au privé et ré-encode les images avant sauvegarde. */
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
        Storage::disk('local')->put($path, $content);   // disque privé, hors public/

        return StoredFile::create([
            'proprietaire_id' => $user->id,
            'chemin' => $path,
            'mime' => $mime,
            'taille' => strlen($content),
            'type' => $type,
        ]);
    }

    /** Ré-encodage GD : supprime EXIF et GPS. */
    private function stripExif(string $path, string $mime): string
    {
        $img = $mime === 'image/png' ? @imagecreatefrompng($path) : @imagecreatefromjpeg($path);
        if ($img === false) abort(422, 'Image illisible.');

        ob_start();
        if ($mime === 'image/png') { imagesavealpha($img, true); imagepng($img); }
        else { imagejpeg($img, null, 90); }

        return ob_get_clean();
    }
}