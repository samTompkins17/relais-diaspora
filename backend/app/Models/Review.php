<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Enregistre la note et le commentaire laissés pour une mission. */
class Review extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['mission_id', 'auteur_id', 'note', 'commentaire'];

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'auteur_id');
    }
}
