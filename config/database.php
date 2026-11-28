<?php
/**
 * Archivo de configuración y conexión a la base de datos mediante PDO.
 *
 * ¿Por qué usar PDO?
 * PDO (PHP Data Objects) permite trabajar con consultas preparadas reales,
 * protegiendo la aplicación contra ataques de inyección SQL y facilitando
 * el manejo uniforme de errores con excepciones.
 */

// Evitar que se muestren errores crudos de PHP en la salida JSON de la API
ini_set('display_errors', '0');

// Parámetros de conexión por defecto en XAMPP (Windows)
define('DB_HOST', '127.0.0.1');
define('DB_PORT', '3306');
define('DB_NAME', 'belleza_crm');
define('DB_USER', 'root');
define('DB_PASS', ''); // En XAMPP, por defecto el usuario root no tiene contraseña
define('DB_CHARSET', 'utf8mb4');

/**
 * Crea y devuelve una instancia configurada de PDO.
 *
 * @return PDO Conexión lista para ejecutar consultas preparadas.
 * @throws PDOException Si ocurre algún problema al conectar con MySQL.
 */
function obtenerConexion(): PDO
{
    // DSN (Data Source Name): cadena que indica el motor, servidor, puerto, BD y codificación
    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=%s',
        DB_HOST,
        DB_PORT,
        DB_NAME,
        DB_CHARSET
    );

    $opciones = [
        // Lanzar excepciones ante cualquier error SQL para capturarlas con try/catch
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        // Devolver cada fila como arreglo asociativo (clave => valor)
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        // Usar consultas preparadas nativas de MySQL en lugar de emularlas en PHP
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    return new PDO($dsn, DB_USER, DB_PASS, $opciones);
}
