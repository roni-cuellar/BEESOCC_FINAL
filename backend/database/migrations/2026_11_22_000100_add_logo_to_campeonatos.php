<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Agrega una referencia al logo del campeonato
    public function up(): void
    {
        Schema::table('campeonatos', function (Blueprint $table) {
            $table->string('logo')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('campeonatos', function (Blueprint $table) {
            $table->dropColumn('logo');
        });
    }
};
