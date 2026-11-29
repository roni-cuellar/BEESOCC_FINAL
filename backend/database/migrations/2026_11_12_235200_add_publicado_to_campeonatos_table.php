<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Agrega el estado de publicacion del campeonato
    public function up(): void
    {
        Schema::table('campeonatos', function (Blueprint $table) {
            $table->boolean('publicado')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('campeonatos', function (Blueprint $table) {
            $table->dropColumn('publicado');
        });
    }
};
