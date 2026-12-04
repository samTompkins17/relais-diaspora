<?php

declare(strict_types=1);

namespace App\Domain\Identity;

// Enumétion de role utilisateur

enum UserRole: string
{
    case Client = 'client';
    case Intervenant = 'intervenant';
    case Responsable = 'responsable';
    case Administrateur = 'administrateur';
}
