<?php

namespace App\Domain\Files;

enum FileType: string
{
    case PieceIdentite = 'piece_identite';
    case PreuveEtape = 'preuve_etape';
    case RecuAchat = 'recu_achat';
}