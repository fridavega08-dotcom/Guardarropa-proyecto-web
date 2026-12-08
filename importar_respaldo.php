<?php
$host = getenv('DB_HOST') ?: 'closet-inteligente-db-fridavega08-4bb2.g.aivencloud.com';
$port = getenv('DB_PORT') ?: '16960';
$db   = getenv('DB_NAME') ?: 'defaultdb';
$user = getenv('DB_USER') ?: 'avnadmin';
$pass = getenv('DB_PASS') ?: '';

$rutas = [
    __DIR__ . '/backend/db_sistema_u4_respaldo.sql',
    __DIR__ . '/db_sistema_u4_respaldo.sql',
    __DIR__ . '/sql/db_sistema_u4_respaldo.sql'
];

$archivoSql = null;
foreach ($rutas as $r) {
    if (file_exists($r)) {
        $archivoSql = $r;
        break;
    }
}

if (!$archivoSql) {
    die("<h2>Error:</h2><p>No se encontró db_sistema_u4_respaldo.sql.</p>");
}

// Quitar UTF-8 BOM si existe y quitar CREATE DATABASE / USE para no chocar con defaultdb
$contenido = file_get_contents($archivoSql);
$contenido = preg_replace('/^\xEF\xBB\xBF/', '', $contenido);
$contenido = preg_replace('/^\s*(CREATE DATABASE|USE)\b.*?;/mi', '', $contenido);

$tempSql = sys_get_temp_dir() . '/importar_limpio.sql';
file_put_contents($tempSql, $contenido);

$cmd = sprintf(
    'MYSQL_PWD=%s mysql --host=%s --port=%s --user=%s %s < %s 2>&1',
    escapeshellarg($pass),
    escapeshellarg($host),
    escapeshellarg($port),
    escapeshellarg($user),
    escapeshellarg($db),
    escapeshellarg($tempSql)
);

$salida = [];
$codigo = 0;
exec($cmd, $salida, $codigo);

@unlink($tempSql);

if ($codigo === 0) {
    echo "<h2>¡Respaldo importado con éxito!</h2>";
    echo "<p>Archivo usado: " . htmlspecialchars(basename($archivoSql)) . "</p>";
    echo "<p><strong>IMPORTANTE:</strong> Borra este archivo (importar_respaldo.php) de tu GitHub ahora mismo.</p>";
} else {
    echo "<h2>Error al ejecutar mysql (código {$codigo}):</h2>";
    echo "<pre>" . htmlspecialchars(implode("\n", $salida)) . "</pre>";
}
