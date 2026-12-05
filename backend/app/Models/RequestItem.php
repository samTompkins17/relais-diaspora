<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RequestItem extends Model
{
    protected $table = 'request_items';
    protected $primaryKey = null;   // clé composée (request_id, libelle)
    public $incrementing = false;
    public $timestamps = false;
    protected $fillable = ['request_id', 'libelle', 'quantite'];
}
