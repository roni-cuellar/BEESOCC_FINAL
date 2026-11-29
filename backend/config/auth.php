<?php

use App\Models\User;

// Define los proveedores y metodos de autenticacion
return [

    // Metodo de acceso y restablecimiento por defecto

    'defaults' => [
        'guard' => env('AUTH_GUARD', 'web'),
        'passwords' => env('AUTH_PASSWORD_BROKER', 'users'),
    ],

    // Metodos que verifican la identidad del usuario

    'guards' => [
        'web' => [
            'driver' => 'session',
            'provider' => 'users',
        ],
    ],

    // Origen de los datos de usuario

    'providers' => [
        'users' => [
            'driver' => 'eloquent',
            'model' => env('AUTH_MODEL', User::class),
        ],

        // 'users' => [
        //     'driver' => 'database',
        //     'table' => 'users',
        // ],
    ],

    // Almacenamiento y vigencia de los tokens de restablecimiento

    'passwords' => [
        'users' => [
            'provider' => 'users',
            'table' => env('AUTH_PASSWORD_RESET_TOKEN_TABLE', 'password_reset_tokens'),
            'expire' => 60,
            'throttle' => 60,
        ],
    ],

    // Tiempo durante el que vale la confirmacion de clave

    'password_timeout' => env('AUTH_PASSWORD_TIMEOUT', 10800),

];
