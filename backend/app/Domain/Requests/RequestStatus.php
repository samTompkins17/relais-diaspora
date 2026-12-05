<?php

namespace App\Domain\Requests;

enum RequestStatus: string
{
    case Publiee = 'publiee';
    case Attribuee = 'attribuee';
    case Terminee = 'terminee';
    case Annulee = 'annulee';
}
