<?php

namespace Tests\Feature;

use App\Models\Campeonato;
use App\Models\Equipo;
use App\Models\Jugador;
use App\Models\User;
use App\Services\ImagenCatalogoService;
use Cloudinary\Api\Admin\AdminApi;
use Cloudinary\Api\ApiResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Mockery\MockInterface;

class ImagenCatalogoTest extends BackendTestCase
{
    private function imagen(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('ficticia.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a5WQAAAAASUVORK5CYII='));
    }

    private function catalogos(): array
    {
        return [
            ['/api/equipos', 'equipo', 'escudo', Equipo::class, ['nombre' => 'Equipo ficticio', 'ciudad' => 'Ciudad ficticia']],
            ['/api/jugadores', 'jugador', 'foto', Jugador::class, ['nombre' => 'Jugador', 'apellido' => 'Ficticio', 'fecha_nacimiento' => '2000-01-01']],
            ['/api/campeonatos', 'campeonato', 'logo', Campeonato::class, ['nombre' => 'Campeonato ficticio', 'temporada' => '2026', 'formato' => 'todos_contra_todos']],
        ];
    }

    public function test_crear_reemplazar_conservar_y_quitar_referencia_explicita(): void
    {
        foreach ($this->catalogos() as [$ruta, $entidad, $campo, $modelo, $datos]) {
            $this->partialMock(ImagenCatalogoService::class, function (MockInterface $mock) {
                $mock->shouldReceive('subir')->twice()->andReturn(
                    ['secure_url' => 'https://example.test/primera.png', 'asset_id' => 'primera'],
                    ['secure_url' => 'https://example.test/segunda.png', 'asset_id' => 'segunda'],
                );
                $mock->shouldAllowMockingProtectedMethods()->shouldNotReceive('apiAdministrativa');
            });
            $creado = $this->post($ruta, $datos + [$campo => $this->imagen()], ['Accept' => 'application/json'])
                ->assertCreated()->assertJsonPath($entidad.'.'.$campo, 'https://example.test/primera.png')->json($entidad);
            $destino = $ruta.'/'.$creado['id'];
            $asset = $campo.'_asset_id';
            if ($campo !== 'logo') {
                $this->assertArrayNotHasKey($asset, $creado);
                $this->assertSame('primera', $modelo::findOrFail($creado['id'])->{$asset});
                $this->patchJson($destino, [$asset => 'otro'])->assertUnprocessable()->assertJsonValidationErrors($asset);
                $this->postJson($ruta, $datos + [$asset => 'otro'])->assertUnprocessable()->assertJsonValidationErrors($asset);
                $this->getJson($destino)->assertOk()->assertJsonMissingPath($asset);
            }
            $this->patchJson($destino, ['nombre' => 'Nombre modificado'])->assertOk()
                ->assertJsonPath($entidad.'.'.$campo, 'https://example.test/primera.png');
            $this->patchJson($destino, [$campo => null])->assertOk()->assertJsonPath($entidad.'.'.$campo, 'https://example.test/primera.png');
            if ($campo !== 'logo') {
                $this->assertSame('primera', $modelo::findOrFail($creado['id'])->{$asset});
            }
            $this->post($destino, ['_method' => 'PATCH', $campo => $this->imagen()], ['Accept' => 'application/json'])
                ->assertOk()->assertJsonPath($entidad.'.'.$campo, 'https://example.test/segunda.png')->assertJsonMissingPath($entidad.'.'.$asset);
            if ($campo !== 'logo') {
                $this->assertSame('segunda', $modelo::findOrFail($creado['id'])->{$asset});
            }
            $this->patchJson($destino, ['eliminar_imagen' => true])->assertOk()->assertJsonPath($entidad.'.'.$campo, null);
            $this->assertNull($modelo::findOrFail($creado['id'])->{$campo});
            if ($campo !== 'logo') {
                $this->assertNull($modelo::findOrFail($creado['id'])->{$asset});
            }
        }
    }

    public function test_rechaza_archivos_invalidos_grandes_y_acciones_contradictorias(): void
    {
        $this->partialMock(ImagenCatalogoService::class, fn (MockInterface $mock) => $mock->shouldNotReceive('subir'));
        foreach ($this->catalogos() as [$ruta, $entidad, $campo, $modelo, $datos]) {
            foreach ([UploadedFile::fake()->createWithContent('ficticio.txt', 'texto'), $this->imagen()->size(5121)] as $archivo) {
                $this->post($ruta, $datos + [$campo => $archivo], ['Accept' => 'application/json'])
                    ->assertUnprocessable()->assertJsonValidationErrors($campo);
            }
            $this->post($ruta, $datos + [$campo => $this->imagen(), 'eliminar_imagen' => '1'], ['Accept' => 'application/json'])->assertUnprocessable();
            $this->postJson($ruta, $datos + [$campo => 'https://example.test/no-es-archivo.png'])->assertUnprocessable();
            $this->assertSame(0, $modelo::count());
        }
    }

    public function test_error_de_proveedor_no_crea_ni_modifica_datos_y_no_filtra_detalles(): void
    {
        foreach ($this->catalogos() as [$ruta, $entidad, $campo, $modelo, $datos]) {
            $this->partialMock(ImagenCatalogoService::class, function (MockInterface $mock) {
                $mock->shouldReceive('subir')->twice()->andThrow(new \RuntimeException('Detalle privado ficticio del proveedor'));
            });
            $this->post($ruta, $datos + [$campo => $this->imagen()], ['Accept' => 'application/json'])
                ->assertStatus(502)->assertDontSee('Detalle privado');
            $this->assertSame(0, $modelo::count());
            $registro = $this->postJson($ruta, $datos)->assertCreated()->json($entidad);
            $modelo::findOrFail($registro['id'])->update([$campo => 'https://example.test/anterior.png']);
            $this->post($ruta.'/'.$registro['id'], ['_method' => 'PATCH', 'nombre' => 'No guardar', $campo => $this->imagen()], ['Accept' => 'application/json'])->assertStatus(502);
            $actual = $modelo::findOrFail($registro['id']);
            $this->assertSame($datos['nombre'], $actual->nombre);
            $this->assertSame('https://example.test/anterior.png', $actual->{$campo});
        }
    }

    public function test_ajeno_no_sube_ni_quita_imagen_del_propietario(): void
    {
        $registros = [];
        foreach ($this->catalogos() as [$ruta, $entidad, $campo, $modelo, $datos]) {
            $registros[] = [$ruta, $this->postJson($ruta, $datos)->assertCreated()->json($entidad)['id'], $campo];
        }
        app('auth')->forgetGuards();
        $this->actingAs(User::factory()->create(), 'web');
        $this->partialMock(ImagenCatalogoService::class, fn (MockInterface $mock) => $mock->shouldNotReceive('subir'));
        foreach ($registros as [$ruta, $id, $campo]) {
            $this->post($ruta.'/'.$id, ['_method' => 'PATCH', $campo => $this->imagen()], ['Accept' => 'application/json'])->assertForbidden();
            $this->patchJson($ruta.'/'.$id, ['eliminar_imagen' => true])->assertForbidden();
        }
    }

    public function test_logo_publico_se_muestra_en_catalogo_detalle_y_codigo_solo_si_la_liga_esta_publicada(): void
    {
        $liga = $this->campeonato();
        $this->assertNull($liga['logo']);
        $logo = 'https://example.test/logo-publico.png';
        $this->partialMock(ImagenCatalogoService::class, fn (MockInterface $mock) => $mock->shouldReceive('subir')
            ->once()->with(UploadedFile::class, 'beesocc/campeonatos')->andReturn(['secure_url' => $logo, 'asset_id' => 'logo']));
        $gestion = '/api/campeonatos/'.$liga['id'];
        $catalogo = '/api/publico/campeonatos';
        $porCodigo = $catalogo.'/por-codigo?codigo='.$liga['codigo_liga'];
        $this->post($gestion, ['_method' => 'PATCH', 'logo' => $this->imagen()], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('campeonato.logo', $logo);
        $this->getJson($catalogo.'/'.$liga['id'])->assertNotFound();
        $this->getJson($porCodigo)->assertNotFound();
        $this->patchJson($gestion.'/publicacion', ['publicado' => true])->assertOk();
        auth('web')->logout();
        app('auth')->forgetGuards();

        $this->getJson($catalogo)->assertOk()->assertJsonPath('0.logo', $logo);
        foreach ([$catalogo.'/'.$liga['id'], $porCodigo] as $ruta) {
            $this->getJson($ruta)->assertOk()->assertJsonPath('logo', $logo)
                ->assertJsonMissingPath('administrador_id')->assertJsonMissingPath('codigo_liga');
            $this->patchJson($ruta, ['eliminar_imagen' => true])->assertMethodNotAllowed();
        }
        $this->patchJson($gestion, ['eliminar_imagen' => true])->assertUnauthorized();
    }

    private function simularCloudinary(): AdminApi
    {
        $api = \Mockery::mock(AdminApi::class);
        $this->partialMock(ImagenCatalogoService::class, fn (MockInterface $mock) => $mock
            ->shouldAllowMockingProtectedMethods()->shouldReceive('apiAdministrativa')->andReturn($api));

        return $api;
    }

    public function test_borra_foto_y_escudo_por_asset_id_solo_despues_del_commit(): void
    {
        // SQLite en memoria permite probar un commit real sin afectar otras pruebas
        DB::commit();
        foreach (array_slice($this->catalogos(), 0, 2) as [$ruta, $entidad, $campo, $modelo, $datos]) {
            $registro = $this->postJson($ruta, $datos)->assertCreated()->json($entidad);
            $url = 'https://example.test/'.$campo.'.png';
            $modelo::findOrFail($registro['id'])->update([$campo => $url, $campo.'_asset_id' => $campo]);
            $api = $this->simularCloudinary();
            $api->shouldReceive('assetByAssetId')->once()->with($campo)->andReturn(new ApiResponse([
                'asset_id' => $campo, 'resource_type' => 'image', 'type' => 'upload', 'secure_url' => $url,
                'public_id' => 'beesocc/'.($campo === 'foto' ? 'jugadores' : 'equipos').'/'.$campo,
            ], []));
            $api->shouldReceive('deleteAssetsByAssetIds')->once()->with([$campo], ['invalidate' => true])
                ->andReturnUsing(function () use ($modelo, $registro, $campo) {
                    $this->assertSame(0, DB::transactionLevel());
                    $this->assertNull($modelo::find($registro['id']));

                    return new ApiResponse(['deleted' => [$campo => 'deleted']], []);
                });
            $this->deleteJson($ruta.'/'.$registro['id'])->assertOk()->assertJsonPath('limpieza_imagen', 'eliminada');
        }
    }

    public function test_no_borra_recursos_historicos_compartidos_o_de_un_delete_rechazado(): void
    {
        DB::commit();
        $api = $this->simularCloudinary();
        $api->shouldNotReceive('assetByAssetId', 'deleteAssetsByAssetIds');
        $e = $this->escenario(false);
        $equipo = Equipo::findOrFail($e['local']['equipo_id']);
        $jugador = Jugador::findOrFail($e['plantillaLocal']['jugador_id']);
        $equipo->update(['escudo' => 'https://example.test/escudo.png', 'escudo_asset_id' => 'escudo']);
        $jugador->update(['foto' => 'https://example.test/foto.png', 'foto_asset_id' => 'foto']);
        $this->deleteJson('/api/equipos/'.$equipo->id)->assertConflict();
        $this->deleteJson('/api/jugadores/'.$jugador->id)->assertConflict();
        foreach (array_slice($this->catalogos(), 0, 2) as [$ruta, $entidad, $campo, $modelo, $datos]) {
            $id = $this->postJson($ruta, $datos)->assertCreated()->json($entidad.'.id');
            $this->deleteJson($ruta.'/'.$id)->assertOk()->assertJsonPath('limpieza_imagen', 'omitida');
            $id = $this->postJson($ruta, $datos)->assertCreated()->json($entidad.'.id');
            $modelo::findOrFail($id)->update([$campo => 'https://example.test/legado.png']);
            $this->deleteJson($ruta.'/'.$id)->assertOk()->assertJsonPath('limpieza_imagen', 'omitida');
            $id = $this->postJson($ruta, $datos)->assertCreated()->json($entidad.'.id');
            $modelo::findOrFail($id)->update([$campo => $equipo->escudo, $campo.'_asset_id' => 'otro']);
            $this->deleteJson($ruta.'/'.$id)->assertOk()->assertJsonPath('limpieza_imagen', 'compartida');
            $id = $this->postJson($ruta, $datos)->assertCreated()->json($entidad.'.id');
            $modelo::findOrFail($id)->update([$campo => 'https://example.test/otra-url.png', $campo.'_asset_id' => 'escudo']);
            $this->deleteJson($ruta.'/'.$id)->assertOk()->assertJsonPath('limpieza_imagen', 'compartida');
        }
        app('auth')->forgetGuards();
        $this->actingAs(User::factory()->create(), 'web');
        $this->deleteJson('/api/equipos/'.$equipo->id)->assertForbidden();
        $this->deleteJson('/api/jugadores/'.$jugador->id)->assertForbidden();
    }

    public function test_rollback_externo_no_borra_la_imagen_y_fallo_remoto_se_comunica(): void
    {
        DB::commit();
        $id = $this->jugador()['id'];
        $url = 'https://example.test/foto.png';
        Jugador::findOrFail($id)->update(['foto' => $url, 'foto_asset_id' => 'foto']);
        $api = $this->simularCloudinary();
        $api->shouldNotReceive('assetByAssetId', 'deleteAssetsByAssetIds');
        DB::beginTransaction();
        $this->deleteJson('/api/jugadores/'.$id)->assertOk()->assertJsonPath('limpieza_imagen', 'pendiente');
        DB::rollBack();
        $this->assertDatabaseHas('jugadores', ['id' => $id, 'foto_asset_id' => 'foto']);

        $api = $this->simularCloudinary();
        $api->shouldReceive('assetByAssetId')->once()->with('foto')->andReturn(new ApiResponse([
            'asset_id' => 'foto', 'resource_type' => 'image', 'type' => 'upload', 'secure_url' => $url, 'public_id' => 'beesocc/jugadores/foto',
        ], []));
        $api->shouldReceive('deleteAssetsByAssetIds')->once()->andThrow(new \RuntimeException('Detalle privado ficticio'));
        Log::shouldReceive('warning')->once()->with('Limpieza de imagen del catálogo pendiente.', ['asset_id' => 'foto']);
        $this->deleteJson('/api/jugadores/'.$id)->assertOk()->assertJsonPath('limpieza_imagen', 'pendiente')
            ->assertJsonPath('message', 'Jugador eliminado correctamente. La limpieza de la imagen en Cloudinary quedó pendiente.')
            ->assertDontSee('Detalle privado');
        $this->assertDatabaseMissing('jugadores', ['id' => $id]);
    }

    public function test_migracion_reversible_conserva_urls_historicas_en_sqlite(): void
    {
        $jugador = Jugador::findOrFail($this->jugador()['id']);
        $equipo = Equipo::findOrFail($this->equipo()['id']);
        $jugador->update(['foto' => 'https://example.test/foto.png', 'foto_asset_id' => 'foto']);
        $equipo->update(['escudo' => 'https://example.test/escudo.png', 'escudo_asset_id' => 'escudo']);
        $migracion = require database_path('migrations/2026_11_28_000000_add_cloudinary_asset_ids_to_catalogo.php');
        $migracion->down();
        $this->assertFalse(Schema::hasColumn('jugadores', 'foto_asset_id'));
        $this->assertFalse(Schema::hasColumn('equipos', 'escudo_asset_id'));
        $migracion->up();
        $this->assertDatabaseHas('jugadores', ['id' => $jugador->id, 'foto' => $jugador->foto, 'foto_asset_id' => null]);
        $this->assertDatabaseHas('equipos', ['id' => $equipo->id, 'escudo' => $equipo->escudo, 'escudo_asset_id' => null]);
    }

    public function test_activo_de_otra_carpeta_no_se_destruye(): void
    {
        DB::commit();
        $id = $this->jugador()['id'];
        $url = 'https://example.test/foto.png';
        Jugador::findOrFail($id)->update(['foto' => $url, 'foto_asset_id' => 'foto']);
        $api = $this->simularCloudinary();
        $api->shouldReceive('assetByAssetId')->once()->with('foto')->andReturn(new ApiResponse([
            'asset_id' => 'foto', 'resource_type' => 'image', 'type' => 'upload', 'secure_url' => $url,
            'asset_folder' => 'beesocc/equipos', 'public_id' => 'beesocc/jugadores/foto',
        ], []));
        $api->shouldNotReceive('deleteAssetsByAssetIds');
        $this->deleteJson('/api/jugadores/'.$id)->assertOk()->assertJsonPath('limpieza_imagen', 'pendiente');
    }
}
