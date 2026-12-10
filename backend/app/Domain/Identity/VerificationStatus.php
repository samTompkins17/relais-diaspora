<?php

namespace App\Domain\Identity;

enum VerificationStatus: string
{
    case EnAttente = 'en_attente';
    case Valide = 'valide';
    case Rejete = 'rejete';
}