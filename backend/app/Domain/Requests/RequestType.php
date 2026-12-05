<?php

namespace App\Domain\Requests;

enum RequestType: string
{
    case Course = 'course';
    case Service = 'service';
    case Maison = 'maison';
    case Construction = 'construction';
}
