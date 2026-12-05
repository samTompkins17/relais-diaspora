<?php

namespace App\Domain\Missions;

enum MissionStatus: string
{
    case Attribuee = 'attribuee';
    case EnCours = 'en_cours';
    case PreuveDeposee = 'preuve_deposee';
    case EnRoute = 'en_route';
    case Livree = 'livree';
    case Confirmee = 'confirmee';
    case Annulee = 'annulee';
}
