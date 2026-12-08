<?php
/**
 * Plantilla de configuración para cuando subas SmartWardrobe AI a un Hosting Web 24/7
 * (InfinityFree, Hostinger, Railway, Render, cPanel, etc.).
 *
 * INSTRUCCIONES:
 * 1. Renombra o copia este archivo como: backend/config_produccion.php
 * 2. Coloca los datos MySQL que te entregue tu proveedor de hosting.
 * 3. Importa backend/db_sistema_u4_respaldo.sql en el phpMyAdmin de tu hosting.
 */
return [
    'host'     => 'TU_HOST_MYSQL_DEL_HOSTING',
    'port'     => '3306',
    'dbname'   => 'TU_NOMBRE_BD_DEL_HOSTING',
    'username' => 'TU_USUARIO_MYSQL',
    'password' => 'TU_CONTRASEÑA_MYSQL',
];
