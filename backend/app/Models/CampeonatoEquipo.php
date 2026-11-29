<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Representa los datos y relaciones de las inscripciones de equipos
class CampeonatoEquipo extends Model
{
    protected $table = 'campeonato_equipos';

    // Campos permitidos para asignacion masiva
    protected $fillable = [
        'campeonato_id',
        'equipo_id',
        'estado',
    ];

    // La inscripcion pertenece a un campeonato
    public function campeonato(): BelongsTo
    {
        return $this->belongsTo(Campeonato::class);
    }

    // La inscripcion pertenece a un equipo
    public function equipo(): BelongsTo
    {
        return $this->belongsTo(Equipo::class);
    }

    // Incluye las inscripciones activas y las historicas
    public function plantillas(): HasMany
    {
        return $this->hasMany(Plantilla::class);
    }

    // Participaciones del equipo inscrito en los partidos
    public function participacionesPartidos(): HasMany
    {
        return $this->hasMany(EquipoPartido::class);
    }
}
