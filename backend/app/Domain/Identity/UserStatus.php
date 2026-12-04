<?php

declare(strict_types=1);

namespace App\Domain\Identity;

enum UserStatus: string
{
    // Enumération des statuts d'un utilisateur
    case Actif = 'actif';
    case EnAttente = 'en_attente';
    case Rejete = 'rejete';
    case Suspendu = 'suspendu';
    case Restreint = 'restreint';
}
