<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Crea los equipos reutilizables entre campeonatos
    public function up(): void
    {
        Schema::create('equipos', function (Blueprint $table) {
            $table->id();
            $table->string('nombre', 150);
            $table->string('ciudad', 100);
            $table->string('escudo')->nullable();
            $table->timestamps();
        });
    }

    // Define como revertir esta migracion
    public function down(): void
    {
        Schema::dropIfExists('equipos');
    }
};
