<?php

namespace App\Domain\Moderation;

enum AlertType: string
{
    case ContactResponsable = 'contact_responsable';
    case Contournement = 'contournement';
    case NumeroFragmente = 'numero_fragmente';
    case Recidive = 'recidive';
    case CodeRemise = 'code_remise';
}
