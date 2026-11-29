<?php

use Illuminate\Support\Facades\Route;

// Registra las rutas web de Laravel
Route::get('/', function () {
    return view('welcome');
});
