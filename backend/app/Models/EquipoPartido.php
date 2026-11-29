<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Representa los datos y relaciones de equipo partido
class EquipoPartido extends Model
{
    protected $table = 'equipo_partido';

    // Campos permitidos para asignacion masiva
    protected $fillable = [
        'partido_id',
        'campeonato_equipo_id',
        'rol',
    ];

    public function partido(): BelongsTo
    {
        return $this->belongsTo(Partido::class);
    }

    // La participacion corresponde a un equipo inscrito en un campeonato
    public function campeonatoEquipo(): BelongsTo
    {
        return $this->belongsTo(CampeonatoEquipo::class, 'campeonato_equipo_id');
    }

    public function eventos(): HasMany
    {
        return $this->hasMany(EventoEstadistico::class);
    }
}
