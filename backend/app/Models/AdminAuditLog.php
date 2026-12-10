<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdminAuditLog extends Model
{
    public const UPDATED_AT = null;   // journal en ajout seul

    protected $fillable = ['admin_id', 'action', 'cible', 'avant', 'apres'];

    protected function casts(): array
    {
        return ['avant' => 'array', 'apres' => 'array'];
    }
}
