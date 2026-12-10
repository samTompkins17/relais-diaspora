<?php

namespace App\Domain\Requests;

enum MilestoneStatus: string
{
    case APayer = 'a_payer';
    case Sequestre = 'sequestre';
    case Valide = 'valide';
}
