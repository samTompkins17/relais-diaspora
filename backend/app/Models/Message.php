<?php

namespace App\Models;

use App\Events\MessageSent;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Persiste le contenu conservé après modération et son résultat de filtrage. */
class Message extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['mission_id', 'expediteur_id', 'texte_filtre', 'masque', 'score'];

    protected function casts(): array
    {
        return ['masque' => 'boolean'];
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'expediteur_id');
    }

    protected static function booted(): void
    {
        static::created(fn (Message $message) => event(new MessageSent($message)));
    }
}
