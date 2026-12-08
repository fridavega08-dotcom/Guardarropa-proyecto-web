<?php
/**
 * ============================================================================
 * SCRIPT LIMPIO DE CIERRE DE SESIÓN (LOGOUT)
 * Archivo: logout.php
 * Materia: Programación Web | Profesor: Oscar Valencia Peña
 * ============================================================================
 */

require_once __DIR__ . '/backend/UsuarioController.php';

$usuarioCtrl = new UsuarioController();
$usuarioCtrl->logout();

// Redirigir de inmediato al formulario de login con mensaje amigable
header("Location: login.html?sesion_cerrada=1");
exit;

