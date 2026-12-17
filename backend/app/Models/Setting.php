<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Stocke un réglage applicatif sous forme de clé et de valeur textuelle. */
class Setting extends Model
{
    protected $primaryKey = 'cle';
    protected $keyType = 'string';
    public $incrementing = false;
    public $timestamps = false;
    protected $fillable = ['cle', 'valeur'];
}
