<?php

namespace App\Services;

use App\Models\Campeonato;
use App\Models\Equipo;
use App\Models\Jugador;
use Cloudinary\Api\Admin\AdminApi;
use Cloudinary\Cloudinary;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

// Gestiona la carga y la limpieza de imagenes del catalogo
class ImagenCatalogoService
{
    public const REGLA = 'sometimes|nullable|image|mimes:jpg,jpeg,png,webp|max:5120';

    public function aplicar(Request $request, array $datos, string $campo, string $carpeta): array
    {
        // NULL u omision conservan la referencia; solo la accion explicita la quita
        $campoAsset = $campo.'_asset_id';
        $guardarAsset = in_array($campo, ['foto', 'escudo'], true);
        unset($datos[$campo], $datos[$campoAsset], $datos['eliminar_imagen']);
        abort_if($request->boolean('eliminar_imagen') && $request->hasFile($campo), 422, 'Elige reemplazar la imagen o quitarla, no ambas acciones.');
        if ($request->boolean('eliminar_imagen')) {
            $datos[$campo] = null;
            if ($guardarAsset) {
                $datos[$campoAsset] = null;
            }
        } elseif ($request->hasFile($campo)) {
            try {
                $imagen = $this->subir($request->file($campo), $carpeta);
                $url = $imagen['secure_url'];
                if (! is_string($url) || ! str_starts_with($url, 'https://') || strlen($url) > 255
                    || ($guardarAsset && ! $this->assetValido($imagen['asset_id']))) {
                    throw new RuntimeException('Referencia de imagen inválida.');
                }
                $datos[$campo] = $url;
                if ($guardarAsset) {
                    $datos[$campoAsset] = $imagen['asset_id'];
                }
            } catch (Throwable) {
                // No registrar respuestas del proveedor que puedan contener credenciales
                Log::warning('No se pudo guardar una imagen del catálogo.');
                throw new HttpResponseException(response()->json(['message' => 'No se pudo subir la imagen. Intenta de nuevo.'], 502));
            }
        }

        return $datos;
    }

    public function subir(UploadedFile $archivo, string $carpeta): array
    {
        $resultado = $this->cloudinary()->uploadApi()->upload($archivo->getRealPath(), [
            'folder' => $carpeta, 'resource_type' => 'image', 'use_filename' => false, 'overwrite' => false,
        ]);

        // Reemplazar o quitar una referencia nunca elimina el archivo remoto
        return ['secure_url' => $resultado['secure_url'] ?? null, 'asset_id' => $resultado['asset_id'] ?? null];
    }

    // Espera a que se confirme el borrado antes de limpiar la imagen
    public function limpiarTrasBorrado(?string $assetId, ?string $url, string $carpeta): string
    {
        if ($assetId === null) {
            return 'omitida';
        }

        if (DB::transactionLevel() > 0) {
            DB::afterCommit(fn () => $this->limpiar($assetId, $url, $carpeta));

            return 'pendiente';
        }

        return $this->limpiar($assetId, $url, $carpeta);
    }

    private function limpiar(string $assetId, ?string $url, string $carpeta): string
    {
        try {
            if (! $this->assetValido($assetId) || ! $url) {
                throw new RuntimeException('Referencia incompleta.');
            }
            // Incluye referencias historicas por URL, aunque no tengan asset ID
            if (Jugador::where('foto_asset_id', $assetId)->orWhere('foto', $url)->exists()
                || Equipo::where('escudo_asset_id', $assetId)->orWhere('escudo', $url)->exists()
                || Campeonato::where('logo', $url)->exists()) {
                return 'compartida';
            }

            $api = $this->apiAdministrativa();
            $recurso = $api->assetByAssetId($assetId);
            $publicId = $recurso['public_id'] ?? '';
            if (($recurso['asset_id'] ?? null) !== $assetId || ($recurso['resource_type'] ?? null) !== 'image'
                || ($recurso['type'] ?? null) !== 'upload' || ($recurso['secure_url'] ?? null) !== $url
                || ($recurso['asset_folder'] ?? dirname($publicId)) !== $carpeta) {
                throw new RuntimeException('El recurso no coincide con la imagen registrada.');
            }

            $resultado = $api->deleteAssetsByAssetIds([$assetId], ['invalidate' => true]);
            $estado = $resultado['deleted'][$assetId] ?? $resultado['deleted'][$publicId] ?? null;
            if ($estado === 'deleted') {
                return 'eliminada';
            }
        } catch (Throwable) {
            // No registrar URLs, credenciales ni respuestas del proveedor
        }
        Log::warning('Limpieza de imagen del catálogo pendiente.', [
            'asset_id' => $this->assetValido($assetId) ? $assetId : null,
        ]);

        return 'pendiente';
    }

    private function assetValido(mixed $assetId): bool
    {
        return is_string($assetId) && preg_match('/\A[a-zA-Z0-9_-]{1,128}\z/', $assetId) === 1;
    }

    protected function apiAdministrativa(): AdminApi
    {
        return $this->cloudinary()->adminApi();
    }

    private function cloudinary(): Cloudinary
    {
        return new Cloudinary([
            'cloud' => config('services.cloudinary'),
            'url' => ['secure' => true],
        ]);
    }
}
