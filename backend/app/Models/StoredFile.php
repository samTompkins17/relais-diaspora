<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Override;
use App\Domain\Files\FileType;
class StoredFile extends Model
{
    protected $table = 'files';
    protected $fillable = [
        'proprietaire_id',
        'chemin',
        'mime',
        'taille',
        'type',
    ];

    #[Override]
    protected function casts() : array
    {
        return [
            'type' => FileType::class
        ];
    }
}
