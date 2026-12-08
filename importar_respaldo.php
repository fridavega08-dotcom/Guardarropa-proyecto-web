<?php
require_once __DIR__ . '/backend/Conexion.php';

try {
    $db = new Conexion();
    $pdo = $db->conectar();

    // Buscar el archivo de respaldo en backend/ o en la raíz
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
        die("Error: No se encontró db_sistema_u4_respaldo.sql ni en backend/ ni en la raíz.");
    }

    $contenido = file_get_contents($archivoSql);

    // Quitar comandos CREATE DATABASE o USE que puedan chocar con defaultdb en Aiven
    $contenido = preg_replace('/^\s*(CREATE DATABASE|USE)\b.*?;/mi', '', $contenido);

    // Ejecutar las sentencias SQL del respaldo
    $pdo->exec("SET FOREIGN_KEY_CHECKS=0;");
    $sentencias = array_filter(array_map('trim', explode(";\n", str_replace("\r\n", "\n", $contenido))));

    $ejecutadas = 0;
    foreach ($sentencias as $sql) {
        if ($sql === '' || str_starts_with($sql, '--') || str_starts_with($sql, '/*')) {
            continue;
        }
        $pdo->exec($sql);
        $ejecutadas++;
    }
    $pdo->exec("SET FOREIGN_KEY_CHECKS=1;");

    echo "<h2>¡Respaldo importado con éxito!</h2>";
    echo "<p>Archivo usado: " . basename($archivoSql) . "</p>";
    echo "<p>Sentencias ejecutadas: {$ejecutadas}</p>";
    echo "<p><strong>IMPORTANTE:</strong> Borra este archivo (importar_respaldo.php) de tu GitHub ahora mismo.</p>";
} catch (Throwable $e) {
    echo "<h2>Error al importar:</h2><pre>" . htmlspecialchars($e->getMessage()) . "</pre>";
}
