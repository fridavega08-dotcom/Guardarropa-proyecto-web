<?php
require_once __DIR__ . '/backend/Conexion.php';

try {
    $db = new Conexion();
    $pdo = $db->conectar();

    $rutas = [
        __DIR__ . '/backend/db_sistema_u4_respaldo.sql',
        __DIR__ . '/db_sistema_u4_respaldo.sql'
    ];

    $archivoSql = null;
    foreach ($rutas as $r) {
        if (file_exists($r)) {
            $archivoSql = $r;
            break;
        }
    }

    if (!$archivoSql) {
        die("Error: No se encontró db_sistema_u4_respaldo.sql.");
    }

    $lineas = file($archivoSql, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    $sqlAcumulado = '';
    $ejecutadas = 0;

    $pdo->exec("SET FOREIGN_KEY_CHECKS=0");

    foreach ($lineas as $linea) {
        $limpia = trim($linea);
        if ($limpia === '' || str_starts_with($limpia, '--') || str_starts_with($limpia, '/*') || str_starts_with($limpia, '*/')) {
            continue;
        }
        if (preg_match('/^(CREATE DATABASE|USE)\b/i', $limpia)) {
            continue;
        }

        $sqlAcumulado .= ' ' . $limpia;

        if (str_ends_with($limpia, ';')) {
            $consulta = trim(substr($sqlAcumulado, 0, -1));
            $sqlAcumulado = '';
            if ($consulta !== '') {
                $pdo->exec($consulta);
                $ejecutadas++;
            }
        }
    }

    $pdo->exec("SET FOREIGN_KEY_CHECKS=1");

    echo "<h2>¡Respaldo importado con éxito!</h2>";
    echo "<p>Archivo usado: " . basename($archivoSql) . "</p>";
    echo "<p>Sentencias ejecutadas: {$ejecutadas}</p>";
    echo "<p><strong>IMPORTANTE:</strong> Borra este archivo (importar_respaldo.php) de tu GitHub ahora mismo.</p>";
} catch (Throwable $e) {
    echo "<h2>Error al importar:</h2><pre>" . htmlspecialchars($e->getMessage()) . "</pre>";
}
