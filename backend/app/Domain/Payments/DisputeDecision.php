<?php

namespace App\Domain\Payments;

enum DisputeDecision: string
{
    case Versement = 'versement';
    case Remboursement = 'remboursement';
}
