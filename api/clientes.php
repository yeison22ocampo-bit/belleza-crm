<?php
/**
 * API REST para la gestión de clientes de Belleza & Bienestar CRM.
 *
 * Métodos HTTP soportados:
 *  - GET    /api/clientes.php          -> Lista todos los clientes (acepta ?q=busqueda)
 *  - POST   /api/clientes.php          -> Registra un nuevo cliente (código 201)
 *  - PUT    /api/clientes.php          -> Actualiza un cliente existente (código 200)
 *  - DELETE /api/clientes.php          -> Elimina un cliente por su ID (código 200)
 *
 * Todas las respuestas se devuelven en formato JSON con códigos HTTP estándar.
 */

declare(strict_types=1);

// Indicar al navegador/cliente que la respuesta siempre será JSON en UTF-8
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/database.php';

/**
 * Envía una respuesta JSON con el código de estado HTTP indicado y detiene la ejecución.
 *
 * @param int   $codigoHttp Código de estado HTTP (200, 201, 400, 404, 409, 500, etc.)
 * @param array $datos      Arreglo asociativo que se convertirá en JSON.
 */
function responderJson(int $codigoHttp, array $datos): void
{
    http_response_code($codigoHttp);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Lee y decodifica el cuerpo JSON enviado en peticiones POST, PUT o DELETE.
 *
 * @return array Datos decodificados como arreglo asociativo.
 */
function leerCuerpoJson(): array
{
    $cuerpoCrudo = file_get_contents('php://input');

    if ($cuerpoCrudo === false || trim($cuerpoCrudo) === '') {
        return [];
    }

    $datos = json_decode($cuerpoCrudo, true);

    if (json_last_error() !== JSON_ERROR_NONE || !is_array($datos)) {
        responderJson(400, [
            'exito'   => false,
            'mensaje' => 'El formato de los datos enviados no es un JSON válido.',
        ]);
    }

    return $datos;
}

/**
 * Valida y limpia los campos de un cliente en el backend.
 * Nunca se debe confiar únicamente en la validación de JavaScript.
 *
 * @param array $entrada Datos recibidos del cliente.
 * @return array Arreglo con ['errores' => [...], 'datos' => [...]].
 */
function validarCliente(array $entrada): array
{
    $errores = [];

    // Limpiar espacios al inicio y al final
    $nombre   = trim((string) ($entrada['nombre_completo'] ?? ''));
    $telefono = trim((string) ($entrada['telefono'] ?? ''));
    $correo   = mb_strtolower(trim((string) ($entrada['correo'] ?? '')), 'UTF-8');

    // 1. Validar nombre completo: obligatorio, 3 a 100 caracteres
    $longitudNombre = mb_strlen($nombre, 'UTF-8');
    if ($nombre === '') {
        $errores['nombre_completo'] = 'El nombre completo es obligatorio.';
    } elseif ($longitudNombre < 3 || $longitudNombre > 100) {
        $errores['nombre_completo'] = 'El nombre debe tener entre 3 y 100 caracteres.';
    }

    // 2. Validar teléfono: obligatorio, solo dígitos, entre 7 y 15 caracteres
    if ($telefono === '') {
        $errores['telefono'] = 'El teléfono es obligatorio.';
    } elseif (!preg_match('/^\d{7,15}$/', $telefono)) {
        $errores['telefono'] = 'El teléfono debe contener solo dígitos (entre 7 y 15 números).';
    }

    // 3. Validar correo electrónico: obligatorio, formato válido y máximo 150 caracteres
    if ($correo === '') {
        $errores['correo'] = 'El correo electrónico es obligatorio.';
    } elseif (mb_strlen($correo, 'UTF-8') > 150 || filter_var($correo, FILTER_VALIDATE_EMAIL) === false) {
        $errores['correo'] = 'Ingresa un correo electrónico con formato válido.';
    }

    return [
        'errores' => $errores,
        'datos'   => [
            'nombre_completo' => $nombre,
            'telefono'        => $telefono,
            'correo'          => $correo,
        ],
    ];
}

/**
 * Valida que el identificador recibido sea un número entero positivo.
 *
 * @param mixed $valor Valor del ID a validar.
 * @return int|null El ID entero si es válido, o null si no lo es.
 */
function validarId($valor): ?int
{
    $id = filter_var($valor, FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1],
    ]);

    return ($id !== false) ? (int) $id : null;
}

/**
 * Determina si una excepción PDO corresponde a una clave única duplicada (SQLSTATE 23000 / MySQL 1062).
 *
 * @param PDOException $e Excepción capturada.
 * @return bool
 */
function esErrorDuplicado(PDOException $e): bool
{
    return $e->getCode() === '23000' || (isset($e->errorInfo[1]) && (int) $e->errorInfo[1] === 1062);
}

// ============================================================================
// Enrutamiento principal según el método HTTP
// ============================================================================
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    $pdo = obtenerConexion();

    switch ($metodo) {
        // --------------------------------------------------------------------
        // READ: Consultar lista de clientes (con soporte para búsqueda ?q=)
        // --------------------------------------------------------------------
        case 'GET':
            $busqueda = trim((string) ($_GET['q'] ?? ''));

            if ($busqueda !== '') {
                // Con EMULATE_PREPARES => false, cada marcador en MySQL debe tener un nombre único
                $patron = '%' . $busqueda . '%';
                $sql = 'SELECT id, nombre_completo, telefono, correo, fecha_registro
                        FROM clientes
                        WHERE nombre_completo LIKE :q_nombre
                           OR telefono LIKE :q_telefono
                           OR correo LIKE :q_correo
                        ORDER BY id DESC';
                $stmt = $pdo->prepare($sql);
                $stmt->execute([
                    ':q_nombre'   => $patron,
                    ':q_telefono' => $patron,
                    ':q_correo'   => $patron,
                ]);
            } else {
                $sql = 'SELECT id, nombre_completo, telefono, correo, fecha_registro
                        FROM clientes
                        ORDER BY id DESC';
                $stmt = $pdo->prepare($sql);
                $stmt->execute();
            }

            $clientes = $stmt->fetchAll();

            responderJson(200, [
                'exito'    => true,
                'clientes' => $clientes,
                'total'    => count($clientes),
            ]);
            break;

        // --------------------------------------------------------------------
        // CREATE: Registrar un nuevo cliente
        // --------------------------------------------------------------------
        case 'POST':
            $entrada    = leerCuerpoJson();
            $validacion = validarCliente($entrada);

            if (!empty($validacion['errores'])) {
                responderJson(400, [
                    'exito'   => false,
                    'mensaje' => 'Revisa los datos ingresados en el formulario.',
                    'errores' => $validacion['errores'],
                ]);
            }

            $datos = $validacion['datos'];

            try {
                $sql = 'INSERT INTO clientes (nombre_completo, telefono, correo)
                        VALUES (:nombre_completo, :telefono, :correo)';
                $stmt = $pdo->prepare($sql);
                $stmt->execute([
                    ':nombre_completo' => $datos['nombre_completo'],
                    ':telefono'        => $datos['telefono'],
                    ':correo'          => $datos['correo'],
                ]);
            } catch (PDOException $e) {
                if (esErrorDuplicado($e)) {
                    responderJson(409, [
                        'exito'   => false,
                        'mensaje' => 'Ya existe un cliente registrado con ese correo electrónico.',
                        'errores' => [
                            'correo' => 'Este correo electrónico ya pertenece a otro cliente.',
                        ],
                    ]);
                }
                throw $e; // Re-lanzar cualquier otro error para manejarlo como 500
            }

            // Recuperar el registro recién creado (incluyendo id y fecha_registro generada)
            $nuevoId = (int) $pdo->lastInsertId();
            $stmtConsulta = $pdo->prepare(
                'SELECT id, nombre_completo, telefono, correo, fecha_registro FROM clientes WHERE id = :id'
            );
            $stmtConsulta->execute([':id' => $nuevoId]);
            $clienteCreado = $stmtConsulta->fetch();

            responderJson(201, [
                'exito'   => true,
                'mensaje' => 'Cliente registrado correctamente.',
                'cliente' => $clienteCreado,
            ]);
            break;

        // --------------------------------------------------------------------
        // UPDATE: Actualizar los datos de un cliente existente
        // --------------------------------------------------------------------
        case 'PUT':
            $entrada = leerCuerpoJson();
            $id      = validarId($entrada['id'] ?? ($_GET['id'] ?? null));

            if ($id === null) {
                responderJson(400, [
                    'exito'   => false,
                    'mensaje' => 'El ID del cliente no es válido.',
                ]);
            }

            $validacion = validarCliente($entrada);

            if (!empty($validacion['errores'])) {
                responderJson(400, [
                    'exito'   => false,
                    'mensaje' => 'Revisa los datos ingresados en el formulario.',
                    'errores' => $validacion['errores'],
                ]);
            }

            // Verificar primero que el cliente exista en la base de datos
            $stmtExiste = $pdo->prepare('SELECT id FROM clientes WHERE id = :id');
            $stmtExiste->execute([':id' => $id]);

            if ($stmtExiste->fetch() === false) {
                responderJson(404, [
                    'exito'   => false,
                    'mensaje' => 'No se encontró el cliente que intentas actualizar.',
                ]);
            }

            $datos = $validacion['datos'];

            try {
                $sql = 'UPDATE clientes
                        SET nombre_completo = :nombre_completo,
                            telefono        = :telefono,
                            correo          = :correo
                        WHERE id = :id';
                $stmt = $pdo->prepare($sql);
                $stmt->execute([
                    ':nombre_completo' => $datos['nombre_completo'],
                    ':telefono'        => $datos['telefono'],
                    ':correo'          => $datos['correo'],
                    ':id'              => $id,
                ]);
            } catch (PDOException $e) {
                if (esErrorDuplicado($e)) {
                    responderJson(409, [
                        'exito'   => false,
                        'mensaje' => 'Ya existe otro cliente registrado con ese correo electrónico.',
                        'errores' => [
                            'correo' => 'Este correo electrónico ya está en uso por otro cliente.',
                        ],
                    ]);
                }
                throw $e;
            }

            $stmtActualizado = $pdo->prepare(
                'SELECT id, nombre_completo, telefono, correo, fecha_registro FROM clientes WHERE id = :id'
            );
            $stmtActualizado->execute([':id' => $id]);
            $clienteActualizado = $stmtActualizado->fetch();

            responderJson(200, [
                'exito'   => true,
                'mensaje' => 'Datos del cliente actualizados correctamente.',
                'cliente' => $clienteActualizado,
            ]);
            break;

        // --------------------------------------------------------------------
        // DELETE: Eliminar un cliente por su ID
        // --------------------------------------------------------------------
        case 'DELETE':
            $entrada = leerCuerpoJson();
            $id      = validarId($entrada['id'] ?? ($_GET['id'] ?? null));

            if ($id === null) {
                responderJson(400, [
                    'exito'   => false,
                    'mensaje' => 'Debes indicar un ID de cliente válido para eliminar.',
                ]);
            }

            $stmt = $pdo->prepare('DELETE FROM clientes WHERE id = :id');
            $stmt->execute([':id' => $id]);

            if ($stmt->rowCount() === 0) {
                responderJson(404, [
                    'exito'   => false,
                    'mensaje' => 'El cliente que intentas eliminar no existe o ya fue borrado.',
                ]);
            }

            responderJson(200, [
                'exito'   => true,
                'mensaje' => 'Cliente eliminado correctamente.',
            ]);
            break;

        default:
            header('Allow: GET, POST, PUT, DELETE');
            responderJson(405, [
                'exito'   => false,
                'mensaje' => 'Método HTTP no permitido.',
            ]);
            break;
    }
} catch (Throwable $e) {
    // Registrar el error real en el log del servidor, sin exponer detalles técnicos al usuario
    error_log('[belleza-crm] Error en api/clientes.php: ' . $e->getMessage());

    responderJson(500, [
        'exito'   => false,
        'mensaje' => 'Ocurrió un error interno en el servidor. Verifica la conexión con la base de datos e inténtalo nuevamente.',
    ]);
}
