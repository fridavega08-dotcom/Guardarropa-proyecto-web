<?php
/**
 * ============================================================================
 * ENDPOINT API REST / CONTROLADOR HTTP PARA OPERACIONES CRUD CON ROLES (RBAC)
 * Archivo: backend/api_crud.php
 * Conecta las peticiones del cliente con PrendaController y db_sistema_u4
 * Aislamiento por usuario (usuario_id) + Panel exclusivo de Administrador
 * ============================================================================
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header('Content-Type: application/json; charset=utf-8');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '*';
header('Access-Control-Allow-Origin: ' . $origin);
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Private-Network: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/PrendaController.php';

$controlador = new PrendaController();
$accion = $_GET['accion'] ?? $_POST['accion'] ?? 'listar';

// Leer cuerpo JSON si la petición viene por fetch()
$inputJSON = file_get_contents('php://input');
$datosBody = !empty($inputJSON) ? json_decode($inputJSON, true) : [];
if (is_array($datosBody) && isset($datosBody['accion'])) {
    $accion = $datosBody['accion'];
}

$datos = array_merge($_POST, is_array($datosBody) ? $datosBody : []);

// Verificar sesión activa del usuario en el servidor
$autenticado = isset($_SESSION['autenticado']) && $_SESSION['autenticado'] === true && !empty($_SESSION['usuario_id']);
if (!$autenticado) {
    http_response_code(401);
    echo json_encode([
        'exito'       => false,
        'autenticado' => false,
        'mensaje'     => '🔒 Acceso denegado: Debes iniciar sesión para acceder al gestor CRUD.',
        'redirigir'   => 'login.html'
    ]);
    exit;
}

$usuarioIdSesion = (int)$_SESSION['usuario_id'];
$rolSesion       = strtolower($_SESSION['rol'] ?? 'cliente');
$esAdmin         = ($rolSesion === 'admin');
$modo            = strtolower($_GET['modo'] ?? $datos['modo'] ?? 'usuario');

// Bloqueo estricto del servidor si un usuario no administrador intenta acceder a modo admin
if (($modo === 'admin' || $accion === 'listar_usuarios') && !$esAdmin) {
    http_response_code(403);
    echo json_encode([
        'exito'             => false,
        'acceso_denegado'   => true,
        'rol'               => $rolSesion,
        'mensaje'           => '🚫 Acceso Denegado: No tienes permisos de Administrador. Esta sección es exclusiva de la administradora (Frida Vega).'
    ]);
    exit;
}

switch ($accion) {
    case 'listar_usuarios':
        // Solo accesible para rol admin (validado arriba)
        $usuarios = $controlador->listarUsuariosConResumen();
        echo json_encode([
            'exito'    => true,
            'es_admin' => true,
            'usuarios' => $usuarios
        ]);
        break;

    case 'listar':
        $busqueda = $_GET['q'] ?? '';
        if ($modo === 'admin' && $esAdmin) {
            // Admin puede filtrar por un usuario específico (?usuario_id=X) o ver todos (0 / vacío)
            $filtroUsuarioId = isset($_GET['usuario_id']) ? (int)$_GET['usuario_id'] : 0;
            $registros = $controlador->listarPrendas($busqueda, $filtroUsuarioId > 0 ? $filtroUsuarioId : null);
        } else {
            // Modo usuario: SIEMPRE devuelve únicamente las prendas del usuario autenticado
            $registros = $controlador->listarPrendas($busqueda, $usuarioIdSesion);
        }
        echo json_encode([
            'exito'      => true,
            'modo'       => ($modo === 'admin' && $esAdmin) ? 'admin' : 'usuario',
            'es_admin'   => $esAdmin,
            'usuario'    => [
                'id'     => $usuarioIdSesion,
                'nombre' => $_SESSION['nombre'] ?? 'Usuario',
                'email'  => $_SESSION['email'] ?? '',
                'rol'    => $rolSesion
            ],
            'total'      => count($registros),
            'datos'      => $registros
        ]);
        break;

    case 'obtener':
        $id = (int)($_GET['id'] ?? $datos['id'] ?? 0);
        // Admin puede obtener cualquier registro; usuario normal solo los suyos
        $propietarioFiltro = ($esAdmin && $modo === 'admin') ? null : $usuarioIdSesion;
        $registro = $controlador->obtenerPrendaPorId($id, $propietarioFiltro);
        if ($registro) {
            echo json_encode(['exito' => true, 'datos' => $registro]);
        } else {
            echo json_encode(['exito' => false, 'mensaje' => 'Registro no encontrado o no pertenece a tu cuenta.']);
        }
        break;

    case 'crear':
        // En modo admin puede elegir a qué usuario asignar la prenda; en modo usuario siempre a sí mismo
        $propietarioDestino = $usuarioIdSesion;
        if ($esAdmin && $modo === 'admin' && !empty($datos['usuario_id'])) {
            $propietarioDestino = (int)$datos['usuario_id'];
        }
        $resultado = $controlador->crearPrenda($datos, $propietarioDestino);
        echo json_encode($resultado);
        break;

    case 'actualizar':
        $id = (int)($datos['id'] ?? 0);
        $propietarioFiltro = ($esAdmin && $modo === 'admin') ? null : $usuarioIdSesion;
        $resultado = $controlador->actualizarPrenda($id, $datos, $propietarioFiltro);
        echo json_encode($resultado);
        break;

    case 'eliminar':
        $id = (int)($datos['id'] ?? $_GET['id'] ?? 0);
        $propietarioFiltro = ($esAdmin && $modo === 'admin') ? null : $usuarioIdSesion;
        $resultado = $controlador->eliminarPrenda($id, $propietarioFiltro);
        echo json_encode($resultado);
        break;

    case 'sincronizar':
        if (!$esAdmin) {
            http_response_code(403);
            echo json_encode(['exito' => false, 'mensaje' => 'Solo el administrador puede sincronizar la tabla completa.']);
            break;
        }
        $registros = $datos['registros'] ?? [];
        if (is_array($registros)) {
            $resultado = $controlador->sincronizarTabla($registros);
            echo json_encode($resultado);
        } else {
            echo json_encode(['exito' => false, 'mensaje' => 'Lista de registros inválida.']);
        }
        break;

    default:
        echo json_encode([
            'exito'   => false,
            'mensaje' => 'Acción CRUD no reconocida.'
        ]);
        break;
}
?>

