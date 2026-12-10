<?php

namespace App\Domain\Requests;

enum OfferStatus: string
{
    case Proposee = 'proposee';
    case Retenue = 'retenue';
    case Cloturee = 'cloturee';
}
