<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Domain\Identity\SpecialtyType;
use App\Domain\Identity\VerificationStatus;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Porte la spécialité et le dossier de vérification associés au compte intervenant. */
class IntervenantProfile extends Model
{
    protected $primaryKey = 'user_id';
    public $incrementing = false;
    protected $fillable = [
        'user_id',
        'type',
        'statut',
        'motif_rejet',
        'piece_fictive_id',
        'valide_par',
        'valide_at',


    ];
    public $timestamps = false;


    protected function casts(): array {
        return [
            'type' => SpecialtyType::class,
            'statut' => VerificationStatus::class,
            'valide_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo {
        
        return $this->belongsTo(User::class, 'user_id');
    }

    public function validator(): BelongsTo {
        return $this->belongsTo(User::class, 'valide_par');
    }
}
