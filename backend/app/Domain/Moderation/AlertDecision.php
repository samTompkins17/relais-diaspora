<?php

namespace App\Domain\Moderation;

enum AlertDecision: string
{
    case Ignorer = 'ignorer';
    case Avertir = 'avertir';
    case Restreindre = 'restreindre';
}
