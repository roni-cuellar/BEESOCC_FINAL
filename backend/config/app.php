<?php

// Configura los valores generales de Laravel
return [

    // Nombre que muestra la aplicacion

    'name' => env('APP_NAME', 'Laravel'),

    // Entorno en el que se ejecuta Laravel

    'env' => env('APP_ENV', 'production'),

    // Controla si se muestran detalles de los errores

    'debug' => (bool) env('APP_DEBUG', false),

    // Direccion base para generar enlaces

    'url' => env('APP_URL', 'http://localhost'),

    // Zona horaria que usa Laravel

    'timezone' => 'UTC',

    // Idiomas principal y de respaldo

    'locale' => env('APP_LOCALE', 'en'),

    'fallback_locale' => env('APP_FALLBACK_LOCALE', 'en'),

    'faker_locale' => env('APP_FAKER_LOCALE', 'en_US'),

    // Clave que usa Laravel para cifrar datos

    'cipher' => 'AES-256-CBC',

    'key' => env('APP_KEY'),

    'previous_keys' => [
        ...array_filter(
            explode(',', (string) env('APP_PREVIOUS_KEYS', ''))
        ),
    ],

    // Controla donde se guarda el modo de mantenimiento

    'maintenance' => [
        'driver' => env('APP_MAINTENANCE_DRIVER', 'file'),
        'store' => env('APP_MAINTENANCE_STORE', 'database'),
    ],

];
