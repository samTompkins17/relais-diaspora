<?php

namespace App\Domain\Moderation;

enum AlertStatus: string
{
    case Ouverte = 'ouverte';
    case Traitee = 'traitee';
}
