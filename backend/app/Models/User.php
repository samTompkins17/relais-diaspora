<?php

namespace App\Models;

use App\Domain\Identity\UserRole;
use App\Domain\Identity\UserStatus;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class User extends Authenticatable
{
    // Modele de l'utilisateur liant les propriétés de l'utilisateur à la base de données, Représenter un compte en php et hachage automatique du mot de passe
    use HasApiTokens, HasFactory; 

    protected $fillable = [
        'role',
        'pseudonyme',
        'email',
        'telephone',
        'mot_de_passe_hash',
        'statut',
        'consentement_at',
    ];

    protected $hidden = [
        'mot_de_passe_hash',
        'email',
        'telephone',
    ];

    protected function casts(): array
    {
        return [
            'role' => UserRole::class,
            'statut' => UserStatus::class,
            'consentement_at' => 'datetime',
            'mot_de_passe_hash' => 'hashed',
        ];
    }

    public function getAuthPassword(): string
    {
        return $this->mot_de_passe_hash;
    }
}
