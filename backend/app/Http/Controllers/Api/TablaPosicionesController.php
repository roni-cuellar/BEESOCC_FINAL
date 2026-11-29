<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campeonato;
use App\Services\TablaPosicionesService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

// Atiende las solicitudes sobre tabla posiciones
class TablaPosicionesController extends Controller
{
    // Lista los registros de tabla posiciones
    public function index(Campeonato $campeonato, TablaPosicionesService $tabla): JsonResponse
    {
        Gate::authorize('view', $campeonato);

        return $tabla->index($campeonato);
    }
}
