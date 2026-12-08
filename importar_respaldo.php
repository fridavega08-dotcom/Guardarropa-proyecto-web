<?php
require_once __DIR__ . '/backend/Conexion.php';

try {
    $db = new Conexion();
    $pdo = $db->conectar();
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, true);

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

    $contenido = file_get_contents($archivoSql);
    $contenido = preg_replace('/^\xEF\xBB\xBF/', '', $contenido);
    $contenido = str_replace(["\r\n", "\r"], "\n", $contenido);

    $pdo->exec("SET FOREIGN_KEY_CHECKS=0");

    $delimitador = ';';
    $buffer = '';
    $ejecutadas = 0;

    foreach (explode("\n", $contenido) as $linea) {
        $trim = trim($linea);

        if ($trim === '' || str_starts_with($trim, '--') || str_starts_with($trim, '#')) {
            continue;
        }

        if (preg_match('/^DELIMITER\s+(.+)$/i', $trim, $coincidencia)) {
            $delimitador = trim($coincidencia[1]);
            continue;
        }

        if (preg_match('/^(CREATE\s+DATABASE|USE)\b/i', $trim)) {
            continue;
        }

        $buffer .= $linea . "\n";

        if (str_ends_with(rtrim($linea), $delimitador)) {
            $sentencia = substr(rtrim($buffer), 0, -strlen($delimitador));
            $sentencia = trim($sentencia);
            $buffer = '';

            if ($sentencia === '') {
                continue;
            }

            try {
                $pdo->exec($sentencia);
                $ejecutadas++;
            } catch (PDOException $eSql) {
                echo "<p style='color:#b45309;'>Aviso: " . htmlspecialchars($eSql->getMessage()) . "</p>";
            }
        }
    }

    $resto = trim($buffer);
    if ($resto !== '' && !preg_match('/^(CREATE\s+DATABASE|USE)\b/i', $resto)) {
        try {
            $pdo->exec($resto);
            $ejecutadas++;
        } catch (PDOException $eSql) {
            echo "<p style='color:#b45309;'>Aviso final: " . htmlspecialchars($eSql->getMessage()) . "</p>";
        }
    }

    $pdo->exec("SET FOREIGN_KEY_CHECKS=1");

    echo "<h2>¡Respaldo importado con éxito!</h2>";
    echo "<p>Archivo usado: " . htmlspecialchars(basename($archivoSql)) . "</p>";
    echo "<p>Sentencias ejecutadas: {$ejecutadas}</p>";
    echo "<p><strong>IMPORTANTE:</strong> Borra este archivo (importar_respaldo.php) de tu GitHub ahora mismo.</p>";
} catch (Throwable $e) {
    echo "<h2>Error al importar:</h2><pre>" . htmlspecialchars($e->getMessage()) . "</pre>";
}
