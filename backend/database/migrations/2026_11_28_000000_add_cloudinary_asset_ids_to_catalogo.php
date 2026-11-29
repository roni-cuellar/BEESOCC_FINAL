<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Agrega los identificadores de Cloudinary al catalogo
    public function up(): void
    {
        Schema::table('jugadores', fn (Blueprint $tabla) => $tabla->string('foto_asset_id', 128)->nullable()->index());
        Schema::table('equipos', fn (Blueprint $tabla) => $tabla->string('escudo_asset_id', 128)->nullable()->index());
    }

    public function down(): void
    {
        Schema::table('equipos', function (Blueprint $tabla) {
            $tabla->dropIndex(['escudo_asset_id']);
            $tabla->dropColumn('escudo_asset_id');
        });
        Schema::table('jugadores', function (Blueprint $tabla) {
            $tabla->dropIndex(['foto_asset_id']);
            $tabla->dropColumn('foto_asset_id');
        });
    }
};
