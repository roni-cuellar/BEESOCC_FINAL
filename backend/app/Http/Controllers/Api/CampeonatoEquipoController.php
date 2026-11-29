<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campeonato;
use App\Models\CampeonatoEquipo;
use App\Models\Equipo;
use App\Models\FaseEquipo;
use App\Services\IntegridadCampeonatoService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Gestiona las inscripciones de equipos en el campeonato
class CampeonatoEquipoController extends Controller
{
    // Lista los registros de inscripciones de equipos
    public function index(Campeonato $campeonato): JsonResponse
    {
        Gate::authorize('view', $campeonato);
        $inscripciones = $campeonato->inscripcionesEquipos()
            ->with('equipo')->latest()->orderByDesc('id')->get();

        return response()->json($inscripciones);
    }

    // Guarda un registro de inscripciones de equipos
    public function store(Request $request, Campeonato $campeonato): JsonResponse
    {
        Gate::authorize('update', $campeonato);
        $datos = $request->validate([
            'equipo_id' => 'required|integer|exists:equipos,id',
            'campeonato_id' => 'prohibited',
        ], [
            'required' => 'El campo :attribute es obligatorio.',
            'integer' => 'El campo :attribute debe ser un número entero.',
            'exists' => 'El equipo seleccionado no existe.',
            'prohibited' => 'El campeonato se indica únicamente en la URL.',
        ]);

        Gate::authorize('usar', Equipo::findOrFail($datos['equipo_id']));

        if ($campeonato->inscripcionesEquipos()->where('equipo_id', $datos['equipo_id'])->exists()) {
            return response()->json(['message' => 'El equipo ya está inscrito en este campeonato.'], 409);
        }

        try {
            // La relacion asigna el campeonato indicado en la URL
            $inscripcion = DB::transaction(function () use ($campeonato, $datos) {
                $campeonato = app(IntegridadCampeonatoService::class)->bloquear($campeonato->id, true);
                abort_if($campeonato->formato === 'eliminacion_directa' && $campeonato->fases()->whereHas('rondas')->exists(), 409, 'La siembra ya está confirmada; no se agregan inscripciones al cuadro.');
                abort_if($campeonato->formato === 'grupos_eliminacion' && $campeonato->fases()->whereHas('grupos')->exists(), 409, 'La distribución de grupos ya está confirmada; no se agregan inscripciones.');

                return $campeonato->inscripcionesEquipos()->create(['equipo_id' => $datos['equipo_id'], 'estado' => 'activo']);
            });
        } catch (UniqueConstraintViolationException $exception) {
            // MySQL tambien protege contra inscripciones simultaneas duplicadas
            return response()->json(['message' => 'El equipo ya está inscrito en este campeonato.'], 409);
        }

        return response()->json([
            'message' => 'Equipo inscrito correctamente.',
            'inscripcion' => $inscripcion->load('equipo'),
        ], 201);
    }

    // Consulta el detalle de inscripciones de equipos
    public function show(CampeonatoEquipo $campeonatoEquipo): JsonResponse
    {
        Gate::authorize('update', $campeonatoEquipo);

        return response()->json($campeonatoEquipo->load(['campeonato', 'equipo']));
    }

    // Actualiza los datos de inscripciones de equipos
    public function update(Request $request, CampeonatoEquipo $campeonatoEquipo): JsonResponse
    {
        Gate::authorize('update', $campeonatoEquipo);

        return DB::transaction(function () use ($request, $campeonatoEquipo) {
            $integridad = app(IntegridadCampeonatoService::class);
            $campeonato = $integridad->bloquear($campeonatoEquipo->campeonato_id, true);
            $campeonatoEquipo = CampeonatoEquipo::whereKey($campeonatoEquipo->id)->lockForUpdate()->firstOrFail();

            Gate::authorize('update', $campeonatoEquipo);
            $datos = $request->validate([
                'estado' => 'required|in:activo,retirado',
                'campeonato_id' => 'prohibited',
                'equipo_id' => 'prohibited',
            ], [
                'required' => 'El campo :attribute es obligatorio.',
                'in' => 'El estado debe ser activo o retirado.',
                'prohibited' => 'No se permite cambiar el campo :attribute de la inscripción.',
            ]);

            $antes = $campeonatoEquipo->attributesToArray();
            abort_if($datos['estado'] !== $campeonatoEquipo->estado && (FaseEquipo::where('campeonato_equipo_id', $campeonatoEquipo->id)->exists() || $campeonatoEquipo->participacionesPartidos()->exists()), 409, 'La inscripción ya tiene estructura deportiva; no se altera mediante un retiro ordinario.');
            // Retirar al equipo conserva su inscripcion y su historial
            $campeonatoEquipo->update(['estado' => $datos['estado']]);
            $integridad->auditar($campeonato, 'inscripcion', $campeonatoEquipo->id, 'estado_inscripcion', $antes, $campeonatoEquipo->attributesToArray());

            return response()->json([
                'message' => 'Estado de la inscripción actualizado correctamente.',
                'inscripcion' => $campeonatoEquipo,
            ]);

        });
    }

    // Elimina o retira el registro de inscripciones de equipos
    public function destroy(CampeonatoEquipo $campeonatoEquipo): JsonResponse
    {
        Gate::authorize('delete', $campeonatoEquipo);

        return DB::transaction(function () use ($campeonatoEquipo) {
            $integridad = app(IntegridadCampeonatoService::class);
            $campeonato = $integridad->bloquear($campeonatoEquipo->campeonato_id, true);
            $campeonatoEquipo = CampeonatoEquipo::whereKey($campeonatoEquipo->id)->lockForUpdate()->firstOrFail();

            Gate::authorize('delete', $campeonatoEquipo);
            if (FaseEquipo::where('campeonato_equipo_id', $campeonatoEquipo->id)->exists() || $campeonatoEquipo->plantillas()->exists() || $campeonatoEquipo->participacionesPartidos()->exists()) {
                return response()->json([
                    'message' => 'No se puede eliminar la inscripción porque tiene jugadores inscritos o participaciones en partidos. Cambia su estado a retirado para conservar el historial.',
                ], 409);
            }

            $campeonatoEquipo->delete();

            return response()->json(['message' => 'Inscripción eliminada correctamente.']);

        });
    }
}
