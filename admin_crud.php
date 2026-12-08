<?php
/**
 * ============================================================================
 * VISTA DE GESTIÓN CRUD DEL LADO DEL SERVIDOR CON ROLES (ADMIN Y USUARIO)
 * Archivo: admin_crud.php
 * Base de Datos: db_sistema_u4 | Tablas: prendas, usuarios
 * Materia: Programación Web | Profesor: Oscar Valencia Peña
 * ============================================================================
 */

// SEGURIDAD Y CONTROL DE SESIÓN: Prohibir acceso no autenticado por URL
require_once __DIR__ . '/backend/verificar_sesion.php';
require_once __DIR__ . '/backend/PrendaController.php';

$controlador = new PrendaController();

// Datos del usuario autenticado desde la sesión segura del servidor
$usuarioIdSesion = (int)($_SESSION['usuario_id'] ?? 0);
$nombreSesion    = $_SESSION['nombre'] ?? 'Usuario';
$emailSesion     = $_SESSION['email'] ?? '';
$rolSesion       = strtolower($_SESSION['rol'] ?? 'cliente');
$esAdmin         = ($rolSesion === 'admin');

// Determinar la vista solicitada: 'usuario' (Mi CRUD personal) o 'admin' (Panel Administrador)
$vistaSolicitada = strtolower(trim($_GET['vista'] ?? $_POST['vista_actual'] ?? ($esAdmin ? 'admin' : 'usuario')));
if (!in_array($vistaSolicitada, ['usuario', 'admin'], true)) {
    $vistaSolicitada = 'usuario';
}

// Control estricto de acceso a la vista Administrador
$accesoAdminDenegado = ($vistaSolicitada === 'admin' && !$esAdmin);

// Usuario seleccionado dentro del Panel Administrador (0 = todos los usuarios; >0 = CRUD de ese usuario específico)
$uidFiltroAdmin = 0;
if ($esAdmin && $vistaSolicitada === 'admin') {
    $uidFiltroAdmin = (int)($_GET['uid'] ?? $_POST['uid_filtro'] ?? 0);
}

$notificacion = null;
$tipoNotificacion = 'exito';
$registroEditar = null;

// 1. Procesar peticiones POST del formulario (Create, Update, Delete) respetando roles y pertenencia
if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$accesoAdminDenegado) {
    $accion = $_POST['accion_crud'] ?? '';
    $enModoAdmin = ($esAdmin && $vistaSolicitada === 'admin');
    $filtroOwner = $enModoAdmin ? null : $usuarioIdSesion;

    if ($accion === 'crear') {
        $propietarioDestino = $usuarioIdSesion;
        if ($enModoAdmin && !empty($_POST['usuario_id_destino'])) {
            $propietarioDestino = (int)$_POST['usuario_id_destino'];
        } elseif ($enModoAdmin && $uidFiltroAdmin > 0) {
            $propietarioDestino = $uidFiltroAdmin;
        }
        $resultado = $controlador->crearPrenda($_POST, $propietarioDestino);
        $notificacion = $resultado['mensaje'];
        $tipoNotificacion = $resultado['exito'] ? 'exito' : 'error';
    } elseif ($accion === 'actualizar') {
        $idActualizar = (int)($_POST['id'] ?? 0);
        $resultado = $controlador->actualizarPrenda($idActualizar, $_POST, $filtroOwner);
        $notificacion = $resultado['mensaje'];
        $tipoNotificacion = $resultado['exito'] ? 'exito' : 'error';
    } elseif ($accion === 'eliminar') {
        $idEliminar = (int)($_POST['id_eliminar'] ?? 0);
        $resultado = $controlador->eliminarPrenda($idEliminar, $filtroOwner);
        $notificacion = $resultado['mensaje'];
        $tipoNotificacion = $resultado['exito'] ? 'exito' : 'error';
    }
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && $accesoAdminDenegado) {
    $notificacion = '🚫 Acceso Denegado: No tienes permisos de Administrador para realizar esta acción.';
    $tipoNotificacion = 'error';
}

// 2. Si se solicitó cargar un registro para edición, validar permisos del rol
if (!$accesoAdminDenegado && isset($_GET['editar_id'])) {
    $idEditar = (int)$_GET['editar_id'];
    $filtroOwner = ($esAdmin && $vistaSolicitada === 'admin') ? null : $usuarioIdSesion;
    $registroEditar = $controlador->obtenerPrendaPorId($idEditar, $filtroOwner);
    if (!$registroEditar) {
        $notificacion = 'No se encontró el registro o no tienes permiso para editar prendas de otro usuario.';
        $tipoNotificacion = 'error';
    }
}

// 3. Consultar lista de usuarios (SOLO si es Admin en vista admin) y prendas correspondientes
$listaUsuarios = [];
$usuarioSeleccionadoInfo = null;
$busqueda = trim($_GET['q'] ?? '');
$listaPrendas = [];

if (!$accesoAdminDenegado) {
    if ($esAdmin && $vistaSolicitada === 'admin') {
        $listaUsuarios = $controlador->listarUsuariosConResumen();
        if ($uidFiltroAdmin > 0) {
            $usuarioSeleccionadoInfo = $controlador->obtenerUsuarioPorId($uidFiltroAdmin);
        }
        $listaPrendas = $controlador->listarPrendas($busqueda, $uidFiltroAdmin > 0 ? $uidFiltroAdmin : null);
    } else {
        // Modo Usuario: SOLO SUS PROPIAS PRENDAS (nunca las de otros usuarios)
        $listaPrendas = $controlador->listarPrendas($busqueda, $usuarioIdSesion);
    }
}

// Calcular métricas del inventario mostrado
$totalRegistros = count($listaPrendas);
$totalUnidadesStock = 0;
$valorTotalInventario = 0.0;
foreach ($listaPrendas as $item) {
    $totalUnidadesStock += (int)$item['stock'];
    $valorTotalInventario += ((float)$item['precio'] * (int)$item['stock']);
}

// Helper para mantener parámetros de URL al navegar en la misma vista
$baseUrlVista = 'admin_crud.php?vista=' . urlencode($vistaSolicitada) . ($uidFiltroAdmin > 0 ? '&uid=' . $uidFiltroAdmin : '');
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mi Inventario | SmartWardrobe AI</title>
    <link rel="stylesheet" href="css/estilos.css">
    <style>
        .crud-badge-db {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: linear-gradient(135deg, #10B981, #059669);
            color: #fff;
            padding: 5px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 700;
            box-shadow: 0 2px 8px rgba(16, 185, 129, 0.25);
        }
        /* Leyenda explicativa del Inventario (100% adaptable a Modo Dorado y Modo Rosa) */
        .crud-leyenda-box {
            background: var(--bg-glass);
            backdrop-filter: blur(12px);
            border: 1.5px solid var(--borde-glass);
            border-radius: 14px;
            padding: 16px 20px;
            margin-bottom: 18px;
            box-shadow: var(--glass-shadow);
        }
        .crud-leyenda-box h4 {
            margin: 0 0 8px 0;
            font-size: 15px;
            color: var(--texto-principal);
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .crud-leyenda-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 12px;
            margin-top: 12px;
        }
        .crud-leyenda-item {
            background: rgba(255, 255, 255, 0.85);
            border: 1px solid var(--borde-glass);
            border-radius: 10px;
            padding: 11px 13px;
            font-size: 12.5px;
            line-height: 1.45;
            color: var(--texto-cuerpo);
        }
        .crud-leyenda-item strong {
            color: var(--texto-principal);
        }
        /* Selector de Roles: Usuario vs Administrador */
        .role-tabs-bar {
            display: flex;
            gap: 10px;
            margin-bottom: 18px;
            background: var(--bg-glass);
            padding: 6px;
            border-radius: 14px;
            border: 1.5px solid var(--borde-glass);
            box-shadow: var(--glass-shadow);
            flex-wrap: wrap;
        }
        .role-tab-btn {
            flex: 1;
            min-width: 220px;
            padding: 11px 16px;
            border-radius: 10px;
            text-decoration: none;
            font-size: 13.5px;
            font-weight: 700;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            color: var(--texto-cuerpo);
            background: transparent;
            border: 1px solid transparent;
            transition: all 0.25s ease;
        }
        .role-tab-btn:hover {
            background: var(--item-hover);
            color: var(--texto-principal);
        }
        .role-tab-btn.active {
            background: var(--color-primario);
            color: #fff;
            border-color: transparent;
            box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
        }
        .role-tab-btn.locked {
            color: #991B1B;
            background: rgba(239, 68, 68, 0.08);
            border-color: rgba(239, 68, 68, 0.25);
        }
        .role-tab-btn.locked.active {
            background: linear-gradient(135deg, #DC2626, #991B1B);
            color: #fff;
            box-shadow: 0 4px 12px rgba(220, 38, 38, 0.35);
        }
        /* Tarjeta de Acceso Denegado para no administradores */
        .admin-denied-card {
            background: linear-gradient(135deg, #FEF2F2, #FFF5F5);
            border: 2px solid #FCA5A5;
            border-radius: 16px;
            padding: 36px 28px;
            text-align: center;
            max-width: 680px;
            margin: 24px auto;
            box-shadow: 0 12px 30px rgba(220, 38, 38, 0.12);
        }
        /* Selector de Usuarios para la Administradora */
        .admin-users-panel {
            background: var(--bg-glass);
            backdrop-filter: blur(12px);
            border: 1.5px solid var(--borde-glass);
            border-radius: 14px;
            padding: 16px 18px;
            margin-bottom: 20px;
            box-shadow: var(--glass-shadow);
        }
        .admin-users-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
            gap: 10px;
            margin-top: 12px;
        }
        .admin-user-pill {
            display: block;
            text-decoration: none;
            background: rgba(255, 255, 255, 0.85);
            border: 1.5px solid var(--borde-glass);
            border-radius: 12px;
            padding: 10px 14px;
            color: var(--texto-principal);
            transition: all 0.2s ease;
        }
        .admin-user-pill:hover {
            border-color: var(--color-hover);
            background: rgba(255, 255, 255, 0.98);
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        }
        .admin-user-pill.selected {
            background: var(--badge-bg);
            border-color: var(--color-hover);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
        .badge-owner {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 3px 9px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            background: var(--badge-bg);
            color: var(--texto-secundario);
            border: 1px solid var(--borde-glass);
        }
        .badge-owner.admin {
            background: var(--color-primario);
            color: #fff;
            border-color: transparent;
        }
        .sidebar-session-card {
            background: var(--badge-bg);
            border: 1px solid var(--borde-glass);
            border-radius: 10px;
            padding: 10px 12px;
            margin-bottom: 16px;
            font-size: 12px;
        }
        .badge-role-header {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: var(--badge-bg);
            color: var(--texto-secundario);
            border: 1px solid var(--borde-glass);
            padding: 5px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 700;
        }
        .badge-theme-accent {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: var(--color-primario);
            color: #fff;
            padding: 5px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 700;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
        }
        .crud-stats-bar {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 14px;
            margin-bottom: 22px;
        }
        .crud-stat-card {
            background: var(--bg-glass);
            border: 1px solid var(--borde-glass);
            border-radius: 14px;
            padding: 14px 18px;
            display: flex;
            align-items: center;
            gap: 14px;
            box-shadow: var(--glass-shadow);
        }
        .crud-stat-icon {
            font-size: 26px;
            width: 48px;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 12px;
            background: var(--badge-bg);
        }
        .crud-stat-info h5 {
            margin: 0;
            font-size: 12px;
            color: var(--texto-secundario);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .crud-stat-info p {
            margin: 2px 0 0 0;
            font-size: 20px;
            font-weight: 800;
            color: var(--texto-principal);
        }
        .crud-layout-grid {
            display: grid;
            grid-template-columns: 380px 1fr;
            gap: 22px;
            align-items: start;
        }
        @media (max-width: 1024px) {
            .crud-layout-grid {
                grid-template-columns: 1fr;
            }
        }
        .crud-table-wrapper {
            overflow-x: auto;
            border-radius: 12px;
            border: 1px solid var(--borde-glass);
        }
        .crud-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13.5px;
            text-align: left;
        }
        .crud-table thead {
            background: var(--badge-bg);
            color: var(--texto-principal);
        }
        .crud-table th, .crud-table td {
            padding: 12px 14px;
            border-bottom: 1px solid var(--borde-glass);
            vertical-align: middle;
        }
        .crud-table tbody tr:hover {
            background: var(--item-hover);
        }
        .badge-cat {
            display: inline-block;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 11.5px;
            font-weight: 700;
            background: var(--badge-bg);
            color: var(--texto-secundario);
        }
        .acciones-cell {
            display: flex;
            gap: 8px;
            align-items: center;
        }
        .btn-crud-edit {
            background: #EFF6FF;
            color: #1D4ED8;
            border: 1px solid #BFDBFE;
            padding: 6px 11px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            transition: all 0.2s;
        }
        .btn-crud-edit:hover {
            background: #DBEAFE;
        }
        .btn-crud-delete {
            background: #FEF2F2;
            color: #DC2626;
            border: 1px solid #FECACA;
            padding: 6px 11px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            transition: all 0.2s;
        }
        .btn-crud-delete:hover {
            background: #FEE2E2;
        }
        .alert-crud {
            padding: 12px 16px;
            border-radius: 10px;
            margin-bottom: 18px;
            font-weight: 600;
            font-size: 14px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        .alert-crud.exito {
            background: #ECFDF5;
            color: #065F46;
            border: 1px solid #6EE7B7;
        }
        .alert-crud.error {
            background: #FEF2F2;
            color: #991B1B;
            border: 1px solid #FCA5A5;
        }
        .modo-edicion-banner {
            background: #EFF6FF;
            border: 1px solid #93C5FD;
            color: #1E40AF;
            padding: 10px 12px;
            border-radius: 8px;
            font-size: 12.5px;
            font-weight: 600;
            margin-bottom: 14px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
    </style>
</head>
<body>
    <div class="app-layout">
        <!-- Barra Lateral de Navegación (Sidebar) -->
        <aside class="sidebar">
            <h2 class="brand-logo">SmartWardrobe AI</h2>

            <!-- Indicador de Sesión Activa Segura (Unidad 4) -->
            <div class="sidebar-session-card">
                <div style="font-weight: 700; color: var(--texto-secundario); display: flex; align-items: center; gap: 6px;">
                    <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:#22c55e;"></span>
                    <span>Sesión Segura:</span>
                </div>
                <div style="font-weight: 700; margin-top: 4px; font-size: 13px; color: var(--texto-principal);"><?php echo htmlspecialchars($nombreSesion); ?></div>
                <div style="color: var(--texto-cuerpo); font-size: 11px;">
                    Rol: <strong><?php echo $esAdmin ? '👑 Administrador' : '👤 Usuario'; ?></strong>
                </div>
                <div style="color: var(--texto-cuerpo); font-size: 10px; margin-top: 2px; opacity: 0.85;"><?php echo htmlspecialchars($emailSesion); ?></div>
            </div>

            <h3>Menú Principal</h3>
            <a href="index.html">🏠 Inicio</a>
            <a href="dashboard.html">🧥 Mi Clóset</a>
            <?php if ($esAdmin): ?>
                <a href="admin_crud.php?vista=usuario" class="<?php echo $vistaSolicitada === 'usuario' ? 'active' : ''; ?>">👤 Panel de Usuario</a>
                <a href="admin_crud.php?vista=admin" class="<?php echo $vistaSolicitada === 'admin' ? 'active' : ''; ?>">👑 Panel de Administrador</a>
            <?php else: ?>
                <a href="admin_crud.php?vista=usuario" class="active">🗄️ Mi Inventario</a>
            <?php endif; ?>
            <a href="dashboard.html#outfits-section">✨ Probador Virtual</a>
            <a href="logout.php" style="color: #EF4444; font-weight: 700;">🚪 Cerrar Sesión</a>
        </aside>

        <!-- Área de Contenido Principal -->
        <main class="main-content">
            <!-- Cabecera Superior -->
            <header class="dashboard-header">
                <div>
                    <h2 style="margin: 0; font-size: 20px;">
                        <?php echo ($vistaSolicitada === 'admin') ? '👑 Panel de Administrador' : '👤 Mi Inventario — ' . htmlspecialchars($nombreSesion); ?>
                    </h2>
                </div>
                <div class="header-user-controls">
                    <span class="badge-role-header">
                        <?php echo $esAdmin ? '👑 Admin: ' : '👤 Usuario: '; ?><?php echo htmlspecialchars($nombreSesion); ?>
                    </span>
                    <?php if ($esAdmin): ?>
                        <span class="crud-badge-db">🟢 BD Activa: db_sistema_u4</span>
                    <?php endif; ?>
                    <select id="themeSelector" class="theme-selector" aria-label="Selector de Tema Visual">
                        <option value="dorado">✨ Modo Dorado</option>
                        <option value="rosa">🌸 Modo Rosa</option>
                    </select>
                </div>
            </header>

            <!-- LEYENDA EXPLICATIVA PARA EL USUARIO: ¿PARA QUÉ SIRVE EL INVENTARIO? -->
            <section class="crud-leyenda-box" id="leyendaFuncionCrud">
                <h4>💡 ¿Para qué funciona el Inventario de tu Guardarropa?</h4>
                <p style="margin: 0; font-size: 13px; color: var(--color-texto-secundario); line-height: 1.5;">
                    Este módulo te permite <strong>Crear, Consultar, Editar y Eliminar</strong> tus prendas reales para administrar tu clóset de forma inteligente y privada:
                </p>
                <div class="crud-leyenda-grid">
                    <div class="crud-leyenda-item">
                        <strong>💰 Control de Unidades y Ahorro:</strong><br>
                        Registrar las unidades (<em>stock</em>) de cada prenda te ayuda a saber exactamente qué ropa ya tienes, evitando compras repetidas (doble gasto) y generando un ahorro real.
                    </div>
                    <div class="crud-leyenda-item">
                        <strong>✏️ Editar para Vender o Anotar Estado:</strong><br>
                        Al editar una prenda puedes actualizar su descripción para anotar si está <em>en lavado</em> o <em>sin usar</em>, o bien ajustar su precio y detalles si decides <strong>venderla</strong> para generar un ingreso extra.
                    </div>
                    <div class="crud-leyenda-item">
                        <?php if ($esAdmin): ?>
                            <strong>🔐 Privacidad y Control de Roles:</strong><br>
                            En <strong>Panel de Usuario</strong> gestionas tus propias prendas, y en <strong>Panel de Administrador</strong> puedes revisar el inventario individual de cada usuario registrado.
                        <?php else: ?>
                            <strong>🔐 Privacidad de tu Guardarropa:</strong><br>
                            Tu inventario es completamente privado: solo tú puedes ver, agregar, editar y eliminar tus propias prendas.
                        <?php endif; ?>
                    </div>
                </div>
            </section>

            <?php if ($esAdmin): ?>
                <!-- SELECTOR DE DOS ROLES: VISIBLE EXCLUSIVAMENTE PARA EL ADMINISTRADOR -->
                <nav class="role-tabs-bar" aria-label="Selector de vista por rol">
                    <a href="admin_crud.php?vista=usuario" class="role-tab-btn <?php echo $vistaSolicitada === 'usuario' ? 'active' : ''; ?>">
                        <span>👤</span>
                        <span>Panel de Usuario</span>
                    </a>
                    <a href="admin_crud.php?vista=admin" class="role-tab-btn <?php echo $vistaSolicitada === 'admin' ? 'active' : ''; ?>">
                        <span>👑</span>
                        <span>Panel de Administrador</span>
                    </a>
                </nav>
            <?php endif; ?>

            <?php if ($notificacion): ?>
                <div class="alert-crud <?php echo htmlspecialchars($tipoNotificacion); ?>">
                    <span><?php echo ($tipoNotificacion === 'exito' ? '✅ ' : '⚠️ ') . htmlspecialchars($notificacion); ?></span>
                    <a href="<?php echo htmlspecialchars($baseUrlVista); ?>" style="color: inherit; text-decoration: none; font-weight: 800;">✕</a>
                </div>
            <?php endif; ?>

            <?php if ($accesoAdminDenegado): ?>
                <!-- PANTALLA DE BLOQUEO ESTRICTO SI UN USUARIO NORMAL INTENTA ENTRAR A ADMINISTRADOR -->
                <section class="admin-denied-card" id="bloqueoAccesoAdmin">
                    <div style="font-size: 52px; margin-bottom: 10px;">🚫🔒</div>
                    <h3 style="margin: 0 0 10px 0; font-size: 22px; color: #991B1B;">
                        Acceso Denegado — Área Exclusiva de Administrador
                    </h3>
                    <p style="font-size: 14px; color: #7F1D1D; line-height: 1.6; margin: 0 0 16px 0;">
                        Hola <strong><?php echo htmlspecialchars($nombreSesion); ?></strong>, tu cuenta tiene rol de <strong>Usuario (cliente)</strong>.<br>
                        No tienes permisos para acceder al Panel de Administrador ni visualizar el inventario de otros usuarios. Esta sección es exclusiva de la administradora del sistema (<strong>Frida Vega</strong>).
                    </p>
                    <a href="admin_crud.php?vista=usuario" class="btn-primary" style="display: inline-flex; align-items: center; gap: 8px; text-decoration: none; padding: 11px 22px; font-size: 14px;">
                        👤 Regresar a Mi Inventario
                    </a>
                </section>
            <?php else: ?>

                <?php if ($esAdmin && $vistaSolicitada === 'admin'): ?>
                    <!-- PANEL DE ADMINISTRADORA: SELECCIÓN DE USUARIO PARA VER EL CRUD DE CADA UNO -->
                    <section class="admin-users-panel" id="panelAdminUsuarios">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                            <div>
                                <h4 style="margin: 0; font-size: 15px; color: var(--color-texto);">
                                    👥 Usuarios Registrados en el Sistema (Haz clic en un usuario para ver su inventario)
                                </h4>
                                <p style="margin: 4px 0 0 0; font-size: 12.5px; color: var(--color-texto-secundario);">
                                    Como Administradora puedes inspeccionar y gestionar el inventario individual de cada usuario registrado.
                                </p>
                            </div>
                            <span class="badge-theme-accent">
                                👑 Total Usuarios: <?php echo count($listaUsuarios); ?>
                            </span>
                        </div>

                        <div class="admin-users-grid">
                            <a href="admin_crud.php?vista=admin&uid=0" class="admin-user-pill <?php echo $uidFiltroAdmin === 0 ? 'selected' : ''; ?>">
                                <div style="font-weight: 800; font-size: 13.5px;">🌐 Todos los Usuarios</div>
                                <div style="font-size: 11.5px; color: var(--color-texto-secundario); margin-top: 2px;">Vista general completa del sistema</div>
                            </a>
                            <?php foreach ($listaUsuarios as $usr): ?>
                                <a href="admin_crud.php?vista=admin&uid=<?php echo (int)$usr['id']; ?>" class="admin-user-pill <?php echo $uidFiltroAdmin === (int)$usr['id'] ? 'selected' : ''; ?>">
                                    <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                                        <strong style="font-size: 13.5px;">
                                            <?php echo $usr['rol'] === 'admin' ? '👑 ' : '👤 '; ?><?php echo htmlspecialchars($usr['nombre']); ?>
                                        </strong>
                                        <span class="badge-owner <?php echo $usr['rol'] === 'admin' ? 'admin' : ''; ?>">
                                            <?php echo $usr['rol'] === 'admin' ? 'Admin' : 'Usuario'; ?>
                                        </span>
                                    </div>
                                    <div style="font-size: 11px; color: var(--color-texto-secundario); margin-top: 3px;">
                                        <?php echo htmlspecialchars($usr['email']); ?>
                                    </div>
                                    <div style="font-size: 11.5px; font-weight: 700; color: #047857; margin-top: 6px;">
                                        👗 <?php echo (int)$usr['total_prendas']; ?> prendas • 📦 <?php echo (int)$usr['total_stock']; ?> u. • $<?php echo number_format((float)$usr['valor_total'], 2); ?>
                                    </div>
                                </a>
                            <?php endforeach; ?>
                        </div>
                    </section>
                <?php endif; ?>

                <!-- Tarjetas de Resumen en Tiempo Real desde la BD -->
                <div class="crud-stats-bar">
                    <div class="crud-stat-card">
                        <div class="crud-stat-icon">👗</div>
                        <div class="crud-stat-info">
                            <h5><?php echo ($esAdmin && $vistaSolicitada === 'admin') ? ($usuarioSeleccionadoInfo ? 'Prendas de ' . htmlspecialchars($usuarioSeleccionadoInfo['nombre']) : 'Registros Totales') : 'Mis Prendas'; ?></h5>
                            <p><?php echo $totalRegistros; ?> prendas</p>
                        </div>
                    </div>
                    <div class="crud-stat-card">
                        <div class="crud-stat-icon">📦</div>
                        <div class="crud-stat-info">
                            <h5>Stock Total Acumulado</h5>
                            <p><?php echo $totalUnidadesStock; ?> unidades</p>
                        </div>
                    </div>
                    <div class="crud-stat-card">
                        <div class="crud-stat-icon">💎</div>
                        <div class="crud-stat-info">
                            <h5>Valor del Guardarropa</h5>
                            <p>$<?php echo number_format($valorTotalInventario, 2); ?> MXN</p>
                        </div>
                    </div>
                </div>

                <!-- Grid Principal: Formulario Create/Update (Izquierda) + Tabla Read/Delete (Derecha) -->
                <div class="crud-layout-grid">

                    <!-- COLUMNA 1: FORMULARIO CON SENTENCIAS PREPARADAS -->
                    <section class="card-box">
                        <h4>
                            <span><?php echo $registroEditar ? '✏️ Modificando: ' . htmlspecialchars($registroEditar['nombre']) : '🛠️ Gestionar Prenda (Modificar o Registrar)'; ?></span>
                        </h4>

                        <!-- Selector rápido de prendas ya guardadas para editarlas en 1 clic -->
                        <div class="form-group" style="margin-bottom: 14px; background: var(--badge-bg); border: 1px solid var(--borde-glass); border-radius: 10px; padding: 10px 12px;">
                            <label for="selectPrendaExistentePhp" style="font-size: 12px; font-weight: 700; color: var(--texto-principal); display: block; margin-bottom: 6px;">
                                🔍 Escoge una prenda que ya tienes guardada para modificarla:
                            </label>
                            <select id="selectPrendaExistentePhp" onchange="if(this.value){ window.location.href='<?php echo htmlspecialchars($baseUrlVista); ?>&editar_id=' + this.value; } else { window.location.href='<?php echo htmlspecialchars($baseUrlVista); ?>'; }" style="width: 100%; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--borde-glass); background: rgba(255,255,255,0.92); color: var(--texto-principal); font-size: 13px; font-weight: 600;">
                                <option value="">➕ Registrar una prenda nueva</option>
                                <?php $totalOptPhp = count($listaPrendas); foreach ($listaPrendas as $idxOpt => $optP): $numOpt = $totalOptPhp - $idxOpt; ?>
                                    <option value="<?php echo (int)$optP['id']; ?>" <?php echo ($registroEditar && (int)$registroEditar['id'] === (int)$optP['id']) ? 'selected' : ''; ?>>
                                        #<?php echo $numOpt; ?> <?php echo htmlspecialchars($optP['nombre']); ?><?php echo ($esAdmin && $vistaSolicitada === 'admin' && !empty($optP['propietario_nombre'])) ? ' [' . htmlspecialchars($optP['propietario_nombre']) . ']' : ''; ?> — $<?php echo number_format((float)$optP['precio'], 2); ?> (<?php echo (int)$optP['stock']; ?> u.)
                                    </option>
                                <?php endforeach; ?>
                            </select>
                        </div>

                        <?php if ($registroEditar): ?>
                            <div class="modo-edicion-banner">
                                <span>Editando ID #<?php echo (int)$registroEditar['id']; ?></span>
                                <a href="<?php echo htmlspecialchars($baseUrlVista); ?>" style="color: #1D4ED8; font-weight: 700;">Cancelar edición</a>
                            </div>
                        <?php endif; ?>

                        <form method="POST" action="<?php echo htmlspecialchars($baseUrlVista); ?>" id="formCrudPrenda">
                            <input type="hidden" name="accion_crud" value="<?php echo $registroEditar ? 'actualizar' : 'crear'; ?>">
                            <input type="hidden" name="vista_actual" value="<?php echo htmlspecialchars($vistaSolicitada); ?>">
                            <input type="hidden" name="uid_filtro" value="<?php echo (int)$uidFiltroAdmin; ?>">
                            <?php if ($registroEditar): ?>
                                <input type="hidden" name="id" value="<?php echo (int)$registroEditar['id']; ?>">
                            <?php endif; ?>

                            <?php if ($esAdmin && $vistaSolicitada === 'admin' && !$registroEditar && !empty($listaUsuarios)): ?>
                                <div class="form-group" style="margin-bottom: 14px;">
                                    <label for="usuario_id_destino">👤 Asignar Prenda al Usuario *</label>
                                    <select id="usuario_id_destino" name="usuario_id_destino" style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--color-borde); background: var(--color-fondo); color: var(--color-texto);">
                                        <?php foreach ($listaUsuarios as $usrOpt): ?>
                                            <?php $selUid = ($uidFiltroAdmin > 0) ? $uidFiltroAdmin : $usuarioIdSesion; ?>
                                            <option value="<?php echo (int)$usrOpt['id']; ?>" <?php echo ((int)$usrOpt['id'] === $selUid) ? 'selected' : ''; ?>>
                                                <?php echo htmlspecialchars($usrOpt['nombre']); ?> (<?php echo htmlspecialchars($usrOpt['email']); ?>)
                                            </option>
                                        <?php endforeach; ?>
                                    </select>
                                </div>
                            <?php endif; ?>

                            <div class="form-group" style="margin-bottom: 14px;">
                                <label for="nombre">Nombre de la Prenda o Artículo *</label>
                                <input type="text" id="nombre" name="nombre" required maxlength="120"
                                       placeholder="Ej. Blazer estructurado beige"
                                       value="<?php echo htmlspecialchars($registroEditar['nombre'] ?? ''); ?>">
                            </div>

                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px;">
                                <div class="form-group" style="margin-bottom: 0;">
                                    <label for="categoria">Categoría *</label>
                                    <?php $catActual = $registroEditar['categoria'] ?? 'Superior'; ?>
                                    <select id="categoria" name="categoria" required style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--color-borde); background: var(--color-fondo); color: var(--color-texto);">
                                        <option value="Superior" <?php echo $catActual === 'Superior' ? 'selected' : ''; ?>>👕 Superior</option>
                                        <option value="Inferior" <?php echo $catActual === 'Inferior' ? 'selected' : ''; ?>>👖 Inferior</option>
                                        <option value="Calzado" <?php echo $catActual === 'Calzado' ? 'selected' : ''; ?>>👟 Calzado</option>
                                        <option value="Abrigo" <?php echo $catActual === 'Abrigo' ? 'selected' : ''; ?>>🧥 Abrigo</option>
                                        <option value="Accesorio" <?php echo $catActual === 'Accesorio' ? 'selected' : ''; ?>>💍 Accesorio</option>
                                    </select>
                                </div>

                                <div class="form-group" style="margin-bottom: 0;">
                                    <label for="genero">Perfil / Género *</label>
                                    <?php
                                        $genDefecto = (strtolower($_SESSION['genero'] ?? 'mujer') === 'hombre') ? 'Hombre' : 'Mujer';
                                        $genActual = $registroEditar['genero'] ?? $genDefecto;
                                    ?>
                                    <select id="genero" name="genero" required style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--color-borde); background: var(--color-fondo); color: var(--color-texto);">
                                        <option value="Mujer" <?php echo $genActual === 'Mujer' ? 'selected' : ''; ?>>👗 Femenino (Mujer)</option>
                                        <option value="Hombre" <?php echo $genActual === 'Hombre' ? 'selected' : ''; ?>>👔 Masculino (Hombre)</option>
                                        <option value="Unisex" <?php echo $genActual === 'Unisex' ? 'selected' : ''; ?>>✨ Unisex</option>
                                    </select>
                                </div>
                            </div>

                            <div class="form-group" style="margin-bottom: 14px;">
                                <label for="descripcion">Descripción / Estado (ej. Disponible, En lavado o En venta) *</label>
                                <input type="text" id="descripcion" name="descripcion" required maxlength="255"
                                       placeholder="Ej. Corte recto formal • Disponible / En lavado / Para venta"
                                       value="<?php echo htmlspecialchars($registroEditar['descripcion'] ?? ''); ?>">
                            </div>

                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 18px;">
                                <div class="form-group" style="margin-bottom: 0;">
                                    <label for="precio">Precio Estimado ($ MXN) *</label>
                                    <input type="number" id="precio" name="precio" required min="0" step="0.01"
                                           placeholder="450.00"
                                           value="<?php echo htmlspecialchars($registroEditar['precio'] ?? '450.00'); ?>">
                                </div>

                                <div class="form-group" style="margin-bottom: 0;">
                                    <label for="stock">Cantidad (Stock) *</label>
                                    <input type="number" id="stock" name="stock" required min="1" max="999"
                                           placeholder="1"
                                           value="<?php echo htmlspecialchars($registroEditar['stock'] ?? '1'); ?>">
                                </div>
                            </div>

                            <button type="submit" class="btn-primary" style="width: 100%; padding: 12px; font-size: 14px;">
                                <?php echo $registroEditar ? '💾 Guardar Cambios' : '➕ Insertar Registro'; ?>
                            </button>
                        </form>
                    </section>

                    <!-- COLUMNA 2: TABLA DINÁMICA DE ADMINISTRACIÓN -->
                    <section class="card-box">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;">
                            <h4 style="margin: 0;">
                                <?php if ($esAdmin && $vistaSolicitada === 'admin'): ?>
                                    <?php if ($usuarioSeleccionadoInfo): ?>
                                        📋 Inventario de: <strong><?php echo htmlspecialchars($usuarioSeleccionadoInfo['nombre']); ?></strong>
                                    <?php else: ?>
                                        📋 Inventario Global de Todos los Usuarios
                                    <?php endif; ?>
                                <?php else: ?>
                                    📋 Mis Prendas Guardadas — <strong><?php echo htmlspecialchars($nombreSesion); ?></strong>
                                <?php endif; ?>
                            </h4>

                            <form method="GET" action="admin_crud.php" style="display: flex; gap: 8px;">
                                <input type="hidden" name="vista" value="<?php echo htmlspecialchars($vistaSolicitada); ?>">
                                <?php if ($uidFiltroAdmin > 0): ?>
                                    <input type="hidden" name="uid" value="<?php echo (int)$uidFiltroAdmin; ?>">
                                <?php endif; ?>
                                <input type="text" name="q" placeholder="🔍 Buscar por nombre o categoría..."
                                       value="<?php echo htmlspecialchars($busqueda); ?>"
                                       style="padding: 8px 12px; border-radius: 8px; border: 1px solid var(--color-borde); font-size: 13px; min-width: 220px;">
                                <button type="submit" class="btn-secondary" style="padding: 8px 12px;">Filtrar</button>
                                <?php if ($busqueda !== ''): ?>
                                    <a href="<?php echo htmlspecialchars($baseUrlVista); ?>" class="btn-secondary" style="padding: 8px 12px; text-decoration: none;">Limpiar</a>
                                <?php endif; ?>
                            </form>
                        </div>

                        <div class="crud-table-wrapper">
                            <table class="crud-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <?php if ($esAdmin && $vistaSolicitada === 'admin'): ?>
                                            <th>Propietario</th>
                                        <?php endif; ?>
                                        <th>Nombre de Prenda</th>
                                        <th>Categoría</th>
                                        <th>Descripción</th>
                                        <th>Precio</th>
                                        <th>Stock</th>
                                        <th>Fecha Creación</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php if (empty($listaPrendas)): ?>
                                        <tr>
                                            <td colspan="<?php echo ($esAdmin && $vistaSolicitada === 'admin') ? 9 : 8; ?>" style="text-align: center; padding: 28px; color: var(--color-texto-secundario);">
                                                <?php if ($esAdmin && $vistaSolicitada === 'admin' && $usuarioSeleccionadoInfo): ?>
                                                    El usuario <strong><?php echo htmlspecialchars($usuarioSeleccionadoInfo['nombre']); ?></strong> aún no ha registrado prendas en su inventario.
                                                <?php else: ?>
                                                    Aún no tienes prendas registradas en tu inventario personal. ¡Usa el formulario de la izquierda para agregar tu primera prenda!
                                                <?php endif; ?>
                                            </td>
                                        </tr>
                                    <?php else: ?>
                                        <?php $totalFilasPhp = count($listaPrendas); foreach ($listaPrendas as $idxFila => $fila): $numVisiblePhp = $totalFilasPhp - $idxFila; ?>
                                            <tr>
                                                <td><strong>#<?php echo $numVisiblePhp; ?></strong></td>
                                                <?php if ($esAdmin && $vistaSolicitada === 'admin'): ?>
                                                    <td>
                                                        <span class="badge-owner <?php echo ($fila['propietario_rol'] ?? '') === 'admin' ? 'admin' : ''; ?>">
                                                            <?php echo (($fila['propietario_rol'] ?? '') === 'admin' ? '👑 ' : '👤 ') . htmlspecialchars($fila['propietario_nombre'] ?? 'Usuario'); ?>
                                                        </span>
                                                    </td>
                                                <?php endif; ?>
                                                <td>
                                                    <strong><?php echo htmlspecialchars($fila['nombre']); ?></strong>
                                                    <div style="font-size: 11px; color: var(--color-texto-secundario);">
                                                        Perfil: <?php echo htmlspecialchars($fila['genero'] ?? 'Mujer'); ?>
                                                    </div>
                                                </td>
                                                <td><span class="badge-cat"><?php echo htmlspecialchars($fila['categoria']); ?></span></td>
                                                <td style="max-width: 240px; line-height: 1.35;"><?php echo htmlspecialchars($fila['descripcion']); ?></td>
                                                <td><strong>$<?php echo number_format((float)$fila['precio'], 2); ?></strong></td>
                                                <td><?php echo (int)$fila['stock']; ?> u.</td>
                                                <td style="font-size: 12px; color: var(--color-texto-secundario);">
                                                    <?php echo htmlspecialchars($fila['fecha_creacion']); ?>
                                                </td>
                                                <td>
                                                    <div class="acciones-cell">
                                                        <!-- Botón UPDATE: Carga los datos del registro en el formulario -->
                                                        <a href="<?php echo htmlspecialchars($baseUrlVista . '&editar_id=' . (int)$fila['id']); ?>" class="btn-crud-edit" title="Editar este registro">
                                                            ✏️ Editar
                                                        </a>

                                                        <!-- Botón DELETE: Solicita confirmación en pantalla antes de eliminar -->
                                                        <form method="POST" action="<?php echo htmlspecialchars($baseUrlVista); ?>" style="margin: 0;"
                                                              onsubmit="return confirm('⚠️ ¿Estás seguro(a) de que deseas eliminar permanentemente (<?php echo htmlspecialchars(addslashes($fila['nombre'])); ?>) de tu inventario?');">
                                                            <input type="hidden" name="accion_crud" value="eliminar">
                                                            <input type="hidden" name="vista_actual" value="<?php echo htmlspecialchars($vistaSolicitada); ?>">
                                                            <input type="hidden" name="uid_filtro" value="<?php echo (int)$uidFiltroAdmin; ?>">
                                                            <input type="hidden" name="id_eliminar" value="<?php echo (int)$fila['id']; ?>">
                                                            <button type="submit" class="btn-crud-delete" title="Eliminar de la base de datos">
                                                                🗑️ Eliminar
                                                            </button>
                                                        </form>
                                                    </div>
                                                </td>
                                            </tr>
                                        <?php endforeach; ?>
                                    <?php endif; ?>
                                </tbody>
                            </table>
                        </div>
                    </section>

                </div>
            <?php endif; ?>
        </main>
    </div>

    <script src="js/tema.js"></script>
</body>
</html>
