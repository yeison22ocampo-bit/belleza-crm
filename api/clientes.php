<?php
/**
 * API de clientes (CRUD).
 * Responde JSON con códigos HTTP adecuados.
 * Endpoints:
 *   GET    api/clientes.php?buscar=texto        -> listar (con búsqueda opcional)
 *   POST   api/clientes.php                     -> crear cliente (body JSON)
 *   PUT    api/clientes.php?id=X                -> actualizar cliente (body JSON)
 *   DELETE api/clientes.php?id=X                -> eliminar cliente
 */

require_once __DIR__ . '/conexion.php';

// Cabeceras CORS y JSON
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Manejo de preflight OPTIONS
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$metodo = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int) $_GET['id'] : null;
$buscar = isset($_GET['buscar']) ? trim($_GET['buscar']) : '';

// Leer body JSON para POST y PUT
$input = json_decode(file_get_contents('php://input'), true);

try {
    $pdo = conectar();

    switch ($metodo) {
        // ---------------- READ ----------------
        case 'GET':
            if ($buscar !== '') {
                $stmt = $pdo->prepare("
                    SELECT id, nombre_completo, telefono, correo, fecha_registro
                    FROM clientes
                    WHERE nombre_completo LIKE :q
                       OR telefono LIKE :q
                       OR correo LIKE :q
                    ORDER BY fecha_registro DESC
                ");
                $stmt->execute([':q' => '%' . $buscar . '%']);
            } else {
                $stmt = $pdo->query("
                    SELECT id, nombre_completo, telefono, correo, fecha_registro
                    FROM clientes
                    ORDER BY fecha_registro DESC
                ");
            }
            $clientes = $stmt->fetchAll();
            echo json_encode([
                'exito' => true,
                'datos' => $clientes
            ]);
            break;

        // ---------------- CREATE ----------------
        case 'POST':
            if (!$input) {
                http_response_code(400);
                echo json_encode(['exito' => false, 'mensaje' => 'Datos inválidos.']);
                break;
            }

            $nombre = trim($input['nombre_completo'] ?? '');
            $telefono = trim($input['telefono'] ?? '');
            $correo = trim($input['correo'] ?? '');

            // Validaciones backend
            $errores = [];
            if (mb_strlen($nombre) < 3 || mb_strlen($nombre) > 100) {
                $errores[] = 'El nombre debe tener entre 3 y 100 caracteres.';
            }
            if (!preg_match('/^\d{7,15}$/', $telefono)) {
                $errores[] = 'El teléfono debe contener solo dígitos (7 a 15).';
            }
            if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
                $errores[] = 'El correo electrónico no es válido.';
            }

            if (!empty($errores)) {
                http_response_code(400);
                echo json_encode(['exito' => false, 'errores' => $errores]);
                break;
            }

            // Verificar correo duplicado
            $stmt = $pdo->prepare("SELECT id FROM clientes WHERE correo = :correo LIMIT 1");
            $stmt->execute([':correo' => $correo]);
            if ($stmt->fetch()) {
                http_response_code(409);
                echo json_encode(['exito' => false, 'mensaje' => 'Ya existe un cliente con ese correo electrónico.']);
                break;
            }

            // Insertar
            $stmt = $pdo->prepare("
                INSERT INTO clientes (nombre_completo, telefono, correo)
                VALUES (:nombre, :telefono, :correo)
            ");
            $stmt->execute([
                ':nombre'   => $nombre,
                ':telefono' => $telefono,
                ':correo'   => $correo,
            ]);

            http_response_code(201);
            echo json_encode([
                'exito' => true,
                'mensaje' => 'Cliente registrado correctamente.',
                'id' => $pdo->lastInsertId()
            ]);
            break;

        // ---------------- UPDATE ----------------
        case 'PUT':
            if (!$id) {
                http_response_code(400);
                echo json_encode(['exito' => false, 'mensaje' => 'ID de cliente requerido.']);
                break;
            }
            if (!$input) {
                http_response_code(400);
                echo json_encode(['exito' => false, 'mensaje' => 'Datos inválidos.']);
                break;
            }

            $nombre = trim($input['nombre_completo'] ?? '');
            $telefono = trim($input['telefono'] ?? '');
            $correo = trim($input['correo'] ?? '');

            $errores = [];
            if (mb_strlen($nombre) < 3 || mb_strlen($nombre) > 100) {
                $errores[] = 'El nombre debe tener entre 3 y 100 caracteres.';
            }
            if (!preg_match('/^\d{7,15}$/', $telefono)) {
                $errores[] = 'El teléfono debe contener solo dígitos (7 a 15).';
            }
            if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
                $errores[] = 'El correo electrónico no es válido.';
            }

            if (!empty($errores)) {
                http_response_code(400);
                echo json_encode(['exito' => false, 'errores' => $errores]);
                break;
            }

            // Verificar que el cliente exista
            $stmt = $pdo->prepare("SELECT id FROM clientes WHERE id = :id LIMIT 1");
            $stmt->execute([':id' => $id]);
            if (!$stmt->fetch()) {
                http_response_code(404);
                echo json_encode(['exito' => false, 'mensaje' => 'Cliente no encontrado.']);
                break;
            }

            // Verificar correo duplicado (excluyendo al propio cliente)
            $stmt = $pdo->prepare("SELECT id FROM clientes WHERE correo = :correo AND id <> :id LIMIT 1");
            $stmt->execute([':correo' => $correo, ':id' => $id]);
            if ($stmt->fetch()) {
                http_response_code(409);
                echo json_encode(['exito' => false, 'mensaje' => 'Ya existe otro cliente con ese correo electrónico.']);
                break;
            }

            // Actualizar
            $stmt = $pdo->prepare("
                UPDATE clientes
                SET nombre_completo = :nombre,
                    telefono = :telefono,
                    correo = :correo
                WHERE id = :id
            ");
            $stmt->execute([
                ':nombre'   => $nombre,
                ':telefono' => $telefono,
                ':correo'   => $correo,
                ':id'       => $id,
            ]);

            echo json_encode([
                'exito' => true,
                'mensaje' => 'Cliente actualizado correctamente.'
            ]);
            break;

        // ---------------- DELETE ----------------
        case 'DELETE':
            if (!$id) {
                http_response_code(400);
                echo json_encode(['exito' => false, 'mensaje' => 'ID de cliente requerido.']);
                break;
            }

            // Verificar existencia
            $stmt = $pdo->prepare("SELECT id FROM clientes WHERE id = :id LIMIT 1");
            $stmt->execute([':id' => $id]);
            if (!$stmt->fetch()) {
                http_response_code(404);
                echo json_encode(['exito' => false, 'mensaje' => 'Cliente no encontrado.']);
                break;
            }

            // Eliminar
            $stmt = $pdo->prepare("DELETE FROM clientes WHERE id = :id");
            $stmt->execute([':id' => $id]);

            echo json_encode([
                'exito' => true,
                'mensaje' => 'Cliente eliminado correctamente.'
            ]);
            break;

        default:
            http_response_code(405);
            echo json_encode(['exito' => false, 'mensaje' => 'Método no permitido.']);
            break;
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'exito' => false,
        'mensaje' => 'Error interno del servidor.'
    ]);
}
