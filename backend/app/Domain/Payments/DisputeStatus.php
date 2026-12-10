<?php

namespace App\Domain\Payments;

enum DisputeStatus: string
{
    case Ouvert = 'ouvert';
    case Tranche = 'tranche';
}
