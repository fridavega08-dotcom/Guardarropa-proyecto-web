<?php
/**
 * ============================================================================
 * ENDPOINT API / CONTROLADOR DE AUTENTICACIÓN Y SESIONES
 * Archivo: backend/auth.php
 * Materia: Programación Web | Profesor: Oscar Valencia Peña
 * ============================================================================
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/UsuarioController.php';

$usuarioCtrl = new UsuarioController();

// Leer cuerpo JSON o POST tradicional
$inputJSON = file_get_contents('php://input');
$datosBody = !empty($inputJSON) ? json_decode($inputJSON, true) : [];
$datos = array_merge($_POST, is_array($datosBody) ? $datosBody : []);

$accion = $_GET['accion'] ?? $datos['accion'] ?? '';

switch ($accion) {
    case 'registro':
        $res = $usuarioCtrl->registrarUsuario($datos);
        echo json_encode($res);
        break;

    case 'login':
        $email = $datos['email'] ?? '';
        $password = $datos['password'] ?? '';
        $res = $usuarioCtrl->loginUsuario($email, $password);
        echo json_encode($res);
        break;

    case 'logout':
        $res = $usuarioCtrl->logout();
        echo json_encode($res);
        break;

    case 'estado':
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }
        if (isset($_SESSION['autenticado']) && $_SESSION['autenticado'] === true) {
            echo json_encode([
                'autenticado' => true,
                'usuario' => [
                    'id' => $_SESSION['usuario_id'],
                    'nombre' => $_SESSION['nombre'],
                    'email' => $_SESSION['email'],
                    'rol' => $_SESSION['rol'],
                    'genero' => $_SESSION['genero']
                ]
            ]);
        } else {
            echo json_encode([
                'autenticado' => false,
                'mensaje' => 'No hay sesión activa.'
            ]);
        }
        break;

    default:
        echo json_encode([
            'exito' => false,
            'mensaje' => 'Acción de autenticación no especificada.'
        ]);
        break;
}

