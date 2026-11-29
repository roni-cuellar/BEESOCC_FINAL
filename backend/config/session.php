<?php

use Illuminate\Support\Str;

// Define como se conserva la sesion
return [

    // Donde se guarda la sesion por defecto

    'driver' => env('SESSION_DRIVER', 'database'),

    // Tiempo de vida de la sesion

    'lifetime' => (int) env('SESSION_LIFETIME', 120),

    'expire_on_close' => env('SESSION_EXPIRE_ON_CLOSE', false),

    // Controla el cifrado de los datos de sesion

    'encrypt' => env('SESSION_ENCRYPT', false),

    // Carpeta para las sesiones guardadas en archivos

    'files' => storage_path('framework/sessions'),

    // Conexion usada para guardar sesiones

    'connection' => env('SESSION_CONNECTION'),

    // Tabla que guarda las sesiones

    'table' => env('SESSION_TABLE', 'sessions'),

    // Almacen de cache usado por las sesiones

    'store' => env('SESSION_STORE'),

    // Probabilidad de limpiar sesiones vencidas

    'lottery' => [2, 100],

    // Nombre de la cookie de sesion

    'cookie' => env(
        'SESSION_COOKIE',
        Str::slug((string) env('APP_NAME', 'laravel')).'-session'
    ),

    // Ruta donde aplica la cookie de sesion

    'path' => env('SESSION_PATH', '/'),

    // Dominio donde aplica la cookie de sesion

    'domain' => env('SESSION_DOMAIN'),

    // Limita el envio de la cookie a HTTPS

    'secure' => env('SESSION_SECURE_COOKIE'),

    // Controla el acceso de JavaScript a la cookie

    'http_only' => env('SESSION_HTTP_ONLY', true),

    // Controla el envio de cookies entre sitios

    'same_site' => env('SESSION_SAME_SITE', 'lax'),

    // Separa las cookies por sitio de nivel superior

    'partitioned' => env('SESSION_PARTITIONED_COOKIE', false),

];
