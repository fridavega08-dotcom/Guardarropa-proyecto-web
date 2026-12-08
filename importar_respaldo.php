<?php
require_once __DIR__ . '/backend/Conexion.php';

try {
    // Primero asegurar que Conexion inicialice si hace falta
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

    // Limpiar líneas CREATE DATABASE / USE en un archivo temporal para defaultdb
    $contenido = file_get_contents($archivoSql);
    $contenido = preg_replace('/^\s*(CREATE DATABASE|USE)\b.*?;/mi', '', $contenido);
    $tempSql = sys_get_temp_dir() . '/respaldo_limpio.sql';
    file_put_contents($tempSql, $contenido);

    // Ejecutar con PDO habilitando múltiples sentencias y saltando bloques vacíos
    $pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, true);
    $pdo->exec("SET FOREIGN_KEY_CHECKS=0;");

    // Dividir respetando comillas y delimitadores básicos
    $bloques = preg_split('/;\s*[\r\n]+/', $contenido);
    $ejecutadas = 0;

    foreach ($bloques as $bloque) {
        // Quitar comentarios de línea -- y #
        $limpio = preg_replace('/^\s*(--|#).*$/m', '', $bloque);
        // Quitar comentarios /* ... */ excepto los ejecutables /*! ... */
        $limpio = preg_replace('/\/\*(?!!)[\s\S]*?\*\//', '', $limpio);
        $limpio = trim($limpio);

        if ($limpio === '' || $limpio === ';') {
            continue;
        }
        if (preg_match('/^(DELIMITER|CREATE DATABASE|USE)\b/i', $limpio)) {
            continue;
        }

        try {
            $pdo->exec($limpio);
            $ejecutadas++;
        } catch (PDOException $eSql) {
            echo "<p style='color:orange;'>Aviso en bloque: " . htmlspecialchars($eSql->getMessage()) . "</p>";
        }
    }

    $pdo->exec("SET FOREIGN_KEY_CHECKS=1;");

    echo "<h2>¡Proceso terminado!</h2>";
    echo "<p>Archivo usado: " . basename($archivoSql) . "</p>";
    echo "<p>Sentencias ejecutadas correctamente: {$ejecutadas}</p>";
    echo "<p><strong>IMPORTANTE:</strong> Borra este archivo (importar_respaldo.php) de tu GitHub ahora mismo.</p>";
} catch (Throwable $e) {
    echo "<h2>Error general:</h2><pre>" . htmlspecialchars($e->getMessage()) . "</pre>";
}
