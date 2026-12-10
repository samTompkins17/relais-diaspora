<?php

namespace App\Domain\Payments;

enum LedgerType: string
{
    case Sequestre = 'sequestre';
    case SortieIntervenant = 'sortie_intervenant';
    case Remboursement = 'remboursement';
}
