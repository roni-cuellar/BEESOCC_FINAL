<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Jugador;
use App\Services\ImagenCatalogoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Gestiona el catalogo de jugadores del propietario
class JugadorController extends Controller
{
    // Lista los registros de jugadores
    public function index(Request $request): JsonResponse
    {
        $jugadores = $request->user()->jugadores()->latest()->orderByDesc('id')->get();

        return response()->json($jugadores);
    }

    // Guarda un registro de jugadores
    public function store(Request $request, ImagenCatalogoService $imagenes): JsonResponse
    {
        Gate::authorize('create', Jugador::class);
        $datos = $request->validate([
            'administrador_id' => 'prohibited',
            'user_id' => 'prohibited',
            'nombre' => 'required|string|max:100',
            'apellido' => 'required|string|max:100',
            'fecha_nacimiento' => 'required|date|before_or_equal:today',
            'foto' => ImagenCatalogoService::REGLA,
            'foto_asset_id' => 'missing',
            'eliminar_imagen' => 'sometimes|boolean',
        ], [
            'prohibited' => 'El propietario lo asigna el servidor y no se puede modificar.',
            'required' => 'El campo :attribute es obligatorio.',
            'string' => 'El campo :attribute debe ser un texto.',
            'max' => 'El campo :attribute no debe superar :max caracteres.',
            'date' => 'El campo :attribute debe ser una fecha válida.',
            'before_or_equal' => 'El campo :attribute no puede ser una fecha futura.',
            'image' => 'La foto debe ser una imagen.',
            'mimes' => 'La foto debe ser JPG, JPEG, PNG o WEBP.',
            'foto.max' => 'La foto no debe superar 5 MB.',
            'boolean' => 'Indica si deseas quitar la imagen.',
        ]);

        $datos = $imagenes->aplicar($request, $datos, 'foto', 'beesocc/jugadores');

        $jugador = $request->user()->jugadores()->create($datos);

        return response()->json([
            'message' => 'Jugador creado correctamente.',
            'jugador' => $jugador,
        ], 201);
    }

    // Consulta el detalle de jugadores
    public function show(Jugador $jugador): JsonResponse
    {
        Gate::authorize('usar', $jugador);

        return response()->json($jugador);
    }

    // Actualiza los datos de jugadores
    public function update(Request $request, Jugador $jugador, ImagenCatalogoService $imagenes): JsonResponse
    {
        Gate::authorize('update', $jugador);
        // Solo se actualizan los campos enviados y validados
        $datos = $request->validate([
            'administrador_id' => 'prohibited',
            'user_id' => 'prohibited',
            'nombre' => 'sometimes|required|string|max:100',
            'apellido' => 'sometimes|required|string|max:100',
            'fecha_nacimiento' => 'sometimes|required|date|before_or_equal:today',
            'foto' => ImagenCatalogoService::REGLA,
            'foto_asset_id' => 'missing',
            'eliminar_imagen' => 'sometimes|boolean',
        ], [
            'prohibited' => 'El propietario lo asigna el servidor y no se puede modificar.',
            'required' => 'El campo :attribute es obligatorio.',
            'string' => 'El campo :attribute debe ser un texto.',
            'max' => 'El campo :attribute no debe superar :max caracteres.',
            'date' => 'El campo :attribute debe ser una fecha válida.',
            'before_or_equal' => 'El campo :attribute no puede ser una fecha futura.',
            'image' => 'La foto debe ser una imagen.',
            'mimes' => 'La foto debe ser JPG, JPEG, PNG o WEBP.',
            'foto.max' => 'La foto no debe superar 5 MB.',
            'boolean' => 'Indica si deseas quitar la imagen.',
        ]);

        $datos = $imagenes->aplicar($request, $datos, 'foto', 'beesocc/jugadores');

        $jugador->update($datos);

        return response()->json([
            'message' => 'Jugador actualizado correctamente.',
            'jugador' => $jugador,
        ]);
    }

    // Elimina o retira el registro de jugadores
    public function destroy(Jugador $jugador, ImagenCatalogoService $imagenes): JsonResponse
    {
        Gate::authorize('delete', $jugador);
        $borrado = DB::transaction(function () use ($jugador) {
            $registro = Jugador::query()->lockForUpdate()->findOrFail($jugador->getKey());
            if ($registro->plantillas()->exists()) {
                return null;
            }
            abort_unless($registro->delete(), 409, 'No se pudo eliminar el registro.');

            return $registro;
        });
        if (! $borrado) {
            return response()->json(['message' => 'No se puede eliminar el jugador porque tiene inscripciones en plantillas.'], 409);
        }

        $limpieza = $imagenes->limpiarTrasBorrado($borrado->foto_asset_id, $borrado->foto, 'beesocc/jugadores');
        $mensaje = 'Jugador eliminado correctamente.';
        if ($limpieza === 'pendiente') {
            $mensaje .= ' La limpieza de la imagen en Cloudinary quedó pendiente.';
        }

        return response()->json(['message' => $mensaje, 'limpieza_imagen' => $limpieza]);
    }
}
