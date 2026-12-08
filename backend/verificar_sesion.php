<?php
/**
 * ============================================================================
 * GUARDIÁN DE SEGURIDAD Y CONTROL DE SESIÓN (PROTECCIÓN DE RUTAS)
 * Archivo: backend/verificar_sesion.php
 * Materia: Programación Web | Profesor: Oscar Valencia Peña
 * ============================================================================
 * Prohíbe el acceso directo por URL a las páginas administrativas.
 * Si un usuario no logueado intenta entrar, el backend destruye la petición
 * y lo redirige a login.html o login.php con mensaje de acceso no autorizado.
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (!isset($_SESSION['autenticado']) || $_SESSION['autenticado'] !== true || empty($_SESSION['usuario_id'])) {
    // Si la petición viene por AJAX / Fetch API (API REST)
    if (
        (!empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) == 'xmlhttprequest') ||
        (isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false) ||
        (isset($_GET['api']) || isset($_POST['api']))
    ) {
        http_response_code(401);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'exito' => false,
            'mensaje' => 'Acceso denegado: Se requiere autenticación formal previa. Redirigiendo a login...',
            'redirigir' => 'login.html'
        ]);
        exit;
    }

    // Acceso directo por navegador en la barra de URL: Redirigir a login con aviso
    header("Location: login.html?error=acceso_denegado&mensaje=" . urlencode("⚠️ Acceso denegado: Debes iniciar sesión con tus credenciales para acceder a esta área administrativa."));
    exit;
}

