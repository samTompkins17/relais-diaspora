<?php

namespace App\Domain\Identity;

enum SpecialtyType: string
{
    case Livreur = 'livreur';
    case Prestataire = 'prestataire';
    case Gardien = 'gardien';
}