<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Representa los datos y relaciones de los jugadores
class Jugador extends Model
{
    public function administrador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'administrador_id');
    }

    protected $table = 'jugadores';

    protected $hidden = ['foto_asset_id'];

    // Campos permitidos para asignacion masiva
    protected $fillable = [
        'nombre',
        'apellido',
        'fecha_nacimiento',
        'foto',
        'foto_asset_id',
    ];

    // Incluye las inscripciones activas y las historicas del jugador
    public function plantillas(): HasMany
    {
        return $this->hasMany(Plantilla::class);
    }

    // Convierte la fecha de nacimiento en un objeto de fecha
    protected function casts(): array
    {
        return [
            'fecha_nacimiento' => 'date',
        ];
    }
}
