<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Equipo;
use App\Services\ImagenCatalogoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

// Gestiona el catalogo de equipos del propietario
class EquipoController extends Controller
{
    // Lista los registros de equipos
    public function index(Request $request): JsonResponse
    {
        $equipos = $request->user()->equipos()->latest()->orderByDesc('id')->get();

        return response()->json($equipos);
    }

    // Guarda un registro de equipos
    public function store(Request $request, ImagenCatalogoService $imagenes): JsonResponse
    {
        Gate::authorize('create', Equipo::class);

        // Validar los datos
        $datos = $request->validate([
            'administrador_id' => 'prohibited',
            'user_id' => 'prohibited',
            'nombre' => 'required|string|max:150',
            'ciudad' => 'required|string|max:100',
            'escudo' => ImagenCatalogoService::REGLA,
            'escudo_asset_id' => 'missing',
            'eliminar_imagen' => 'sometimes|boolean',
        ], [
            'prohibited' => 'El propietario lo asigna el servidor y no se puede modificar.',
            'required' => 'El campo :attribute es obligatorio.',
            'string' => 'El campo :attribute debe ser un texto.',
            'image' => 'El campo :attribute debe ser una imagen.',
            'mimes' => 'El escudo debe ser JPG, JPEG, PNG o WEBP.',
            'escudo.max' => 'El escudo no debe superar 5 MB.',
            'boolean' => 'Indica si deseas quitar la imagen.',
            'max' => 'El campo :attribute supera el tamaño permitido.',
        ]);

        $datos = $imagenes->aplicar($request, $datos, 'escudo', 'beesocc/equipos');

        // Registrar el equipo en MySQL
        $equipo = $request->user()->equipos()->create($datos);

        return response()->json([
            'message' => 'Equipo creado correctamente.',
            'equipo' => $equipo,
        ], 201);
    }

    // Consulta el detalle de equipos
    public function show(Equipo $equipo): JsonResponse
    {
        Gate::authorize('usar', $equipo);

        return response()->json($equipo);
    }

    // Actualiza los datos de equipos
    public function update(Request $request, Equipo $equipo, ImagenCatalogoService $imagenes): JsonResponse
    {
        Gate::authorize('update', $equipo);
        // Solo se actualizan los campos enviados y validados
        $datos = $request->validate([
            'administrador_id' => 'prohibited',
            'user_id' => 'prohibited',
            'nombre' => 'sometimes|required|string|max:150',
            'ciudad' => 'sometimes|required|string|max:100',
            'escudo' => ImagenCatalogoService::REGLA,
            'escudo_asset_id' => 'missing',
            'eliminar_imagen' => 'sometimes|boolean',
        ], [
            'prohibited' => 'El propietario lo asigna el servidor y no se puede modificar.',
            'required' => 'El campo :attribute es obligatorio.',
            'string' => 'El campo :attribute debe ser un texto.',
            'max' => 'El campo :attribute no debe superar :max caracteres.',
            'image' => 'El escudo debe ser una imagen.',
            'mimes' => 'El escudo debe ser JPG, JPEG, PNG o WEBP.',
            'escudo.max' => 'El escudo no debe superar 5 MB.',
            'boolean' => 'Indica si deseas quitar la imagen.',
        ]);

        $datos = $imagenes->aplicar($request, $datos, 'escudo', 'beesocc/equipos');

        $equipo->update($datos);

        return response()->json([
            'message' => 'Equipo actualizado correctamente.',
            'equipo' => $equipo,
        ]);
    }

    // Elimina o retira el registro de equipos
    public function destroy(Equipo $equipo, ImagenCatalogoService $imagenes): JsonResponse
    {
        Gate::authorize('delete', $equipo);
        $borrado = DB::transaction(function () use ($equipo) {
            $registro = Equipo::query()->lockForUpdate()->findOrFail($equipo->getKey());
            if ($registro->inscripcionesCampeonatos()->exists()) {
                return null;
            }
            abort_unless($registro->delete(), 409, 'No se pudo eliminar el registro.');

            return $registro;
        });
        if (! $borrado) {
            return response()->json(['message' => 'No se puede eliminar el equipo porque tiene inscripciones en campeonatos.'], 409);
        }

        $limpieza = $imagenes->limpiarTrasBorrado($borrado->escudo_asset_id, $borrado->escudo, 'beesocc/equipos');
        $mensaje = 'Equipo eliminado correctamente.';
        if ($limpieza === 'pendiente') {
            $mensaje .= ' La limpieza de la imagen en Cloudinary quedó pendiente.';
        }

        return response()->json(['message' => $mensaje, 'limpieza_imagen' => $limpieza]);
    }
}
