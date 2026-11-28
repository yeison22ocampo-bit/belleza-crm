<?php
/**
 * Conexión PDO a MySQL.
 * Devuelve la instancia de PDO o lanza una excepción con mensaje genérico
 * si falla la conexión (sin exponer detalles internos).
 */
require_once __DIR__ . '/../config/database.php';

function conectar(): PDO
{
    $config = require __DIR__ . '/../config/database.php';

    $dsn = "mysql:host={$config['host']};dbname={$config['dbname']};charset={$config['charset']}";

    $opciones = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        return new PDO($dsn, $config['username'], $config['password'], $opciones);
    } catch (PDOException $e) {
        // No exponemos el mensaje real al usuario por seguridad
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'exito' => false,
            'mensaje' => 'Error de conexión con la base de datos. Intenta más tarde.'
        ]);
        exit;
    }
}
