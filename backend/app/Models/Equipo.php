<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Representa los datos y relaciones de los equipos
class Equipo extends Model
{
    public function administrador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'administrador_id');
    }

    protected $table = 'equipos';

    protected $hidden = ['escudo_asset_id'];

    // Campos permitidos para asignacion masiva
    protected $fillable = [
        'nombre',
        'ciudad',
        'escudo',
        'escudo_asset_id',
    ];

    // El equipo puede inscribirse en varios campeonatos
    public function inscripcionesCampeonatos(): HasMany
    {
        return $this->hasMany(CampeonatoEquipo::class);
    }
}
