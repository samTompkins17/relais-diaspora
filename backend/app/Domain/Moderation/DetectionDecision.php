<?php

namespace App\Domain\Moderation;

enum DetectionDecision: string
{
    case Autorise = 'autorise';
    case Masque = 'masque';
}
