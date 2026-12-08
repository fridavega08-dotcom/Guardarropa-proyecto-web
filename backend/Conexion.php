<?php
/**
 * ============================================================================
 * CLASE DE CONEXIÓN A BASE DE DATOS (POO - PDO)
 * Archivo: backend/Conexion.php
 * Base de Datos: db_sistema_u4
 * Materia: Programación Web | Profesor: Oscar Valencia Peña
 * ============================================================================
 */

class Conexion {
    // Propiedades privadas encapsuladas para la configuración del servidor
    private string $host = "127.0.0.1";
    private string $port = "3307";
    private string $dbName = "db_sistema_u4";
    private string $username = "root";
    private string $password = "";
    private string $charset = "utf8mb4";
    private ?PDO $pdo = null;

    /**
     * Constructor de la clase Conexion
     * Lee automáticamente credenciales de hosting 24/7 (variables de entorno o config_produccion.php)
     * y usa configuración local de XAMPP (127.0.0.1:3307) como respaldo en desarrollo.
     */
    public function __construct(string $password = "", string $port = "3307") {
        // 1. Cargar configuración de servidor web / hosting 24/7 si existe config_produccion.php
        $archivoProd = __DIR__ . '/config_produccion.php';
        if (file_exists($archivoProd)) {
            $cfg = include $archivoProd;
            if (is_array($cfg)) {
                if (!empty($cfg['host']))     $this->host     = (string)$cfg['host'];
                if (!empty($cfg['port']))     $this->port     = (string)$cfg['port'];
                if (!empty($cfg['dbname']))   $this->dbName   = (string)$cfg['dbname'];
                if (!empty($cfg['username'])) $this->username = (string)$cfg['username'];
                if (isset($cfg['password']))  $this->password = (string)$cfg['password'];
            }
        }

        // 2. Sobrescribir si existen variables de entorno (Railway, Render, Hostinger, etc.)
        if (getenv('DB_HOST')) $this->host     = (string)getenv('DB_HOST');
        if (getenv('DB_PORT')) $this->port     = (string)getenv('DB_PORT');
        if (getenv('DB_NAME')) $this->dbName   = (string)getenv('DB_NAME');
        if (getenv('DB_USER')) $this->username = (string)getenv('DB_USER');
        if (getenv('DB_PASS') !== false) $this->password = (string)getenv('DB_PASS');

        if ($password !== "") {
            $this->password = $password;
        }
        if ($port !== "" && $this->host === "127.0.0.1" && !getenv('DB_PORT')) {
            $this->port = $port;
        }
    }

    /**
     * Método público para obtener la conexión activa a la base de datos db_sistema_u4
     * Configura atributos de seguridad para sentencias preparadas reales y manejo de excepciones
     *
     * @return PDO Objeto de conexión activa a la base de datos
     */
    public function conectar(): PDO {
        if ($this->pdo !== null) {
            return $this->pdo;
        }

        $opciones = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // Lanzar excepciones en errores SQL
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // Retornar arreglos asociativos
            PDO::ATTR_EMULATE_PREPARES   => false,                  // Sentencias preparadas nativas (Anti SQL Injection)
            PDO::ATTR_TIMEOUT            => 4,                      // Tiempo límite limpio sin bloqueos
        ];

        // A) Si está montado en un Hosting Web 24/7 (host distinto de localhost/127.0.0.1)
        if ($this->host !== "127.0.0.1" && $this->host !== "localhost") {
            $dsn = "mysql:host={$this->host};port={$this->port};dbname={$this->dbName};charset={$this->charset}";
            $this->pdo = new PDO($dsn, $this->username, $this->password, $opciones);
            $this->inicializarTablaMySQL();
            return $this->pdo;
        }

        // B) Entorno local (XAMPP / MariaDB)
        $passwordsComunes = array_values(array_unique([$this->password, "", "root", "1234", "123456", "admin"]));
        $puertosComunes = array_values(array_unique([$this->port, "3307", "3306"]));

        foreach ($puertosComunes as $puerto) {
            // Verificación rápida del puerto TCP para no bloquear PHP si el servicio está detenido
            $socket = @fsockopen($this->host, (int)$puerto, $errno, $errstr, 0.5);
            if (!$socket) {
                continue;
            }
            fclose($socket);

            foreach ($passwordsComunes as $pass) {
                try {
                    // 1. Conectar al motor MySQL/MariaDB y asegurar que exista db_sistema_u4
                    $dsnBase = "mysql:host={$this->host};port={$puerto};charset={$this->charset}";
                    $pdoTemp = new PDO($dsnBase, $this->username, $pass, $opciones);
                    $pdoTemp->exec("CREATE DATABASE IF NOT EXISTS `{$this->dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

                    // 2. Conectar directamente a la base de datos db_sistema_u4
                    $dsn = "mysql:host={$this->host};port={$puerto};dbname={$this->dbName};charset={$this->charset}";
                    $this->pdo = new PDO($dsn, $this->username, $pass, $opciones);

                    // 3. Asegurar que la tabla 'prendas' exista y tenga datos iniciales si es nueva
                    $this->inicializarTablaMySQL();
                    return $this->pdo;
                } catch (PDOException $e) {
                    // Continuar probando siguiente combinación local
                    continue;
                }
            }
        }

        // Respaldo relacional local (SQLite PDO) si el demonio de MySQL está detenido
        $rutaSqlite = __DIR__ . "/db_sistema_u4.sqlite";
        $this->pdo = new PDO("sqlite:" . $rutaSqlite, null, null, $opciones);
        $this->inicializarTablaSQLite();
        return $this->pdo;
    }

    /**
     * Crea la tabla 'prendas' en MySQL/MariaDB si aún no existe e inserta el catálogo inicial
     */
    private function inicializarTablaMySQL(): void {
        $sqlTabla = "CREATE TABLE IF NOT EXISTS prendas (
            id INT AUTO_INCREMENT PRIMARY KEY,
            usuario_id INT NOT NULL DEFAULT 1,
            nombre VARCHAR(120) NOT NULL,
            categoria ENUM('Superior', 'Inferior', 'Calzado', 'Abrigo', 'Accesorio') NOT NULL DEFAULT 'Superior',
            descripcion VARCHAR(255) NOT NULL,
            precio DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
            stock INT NOT NULL DEFAULT 1,
            genero ENUM('Mujer', 'Hombre', 'Unisex') NOT NULL DEFAULT 'Mujer',
            fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

        CREATE TABLE IF NOT EXISTS usuarios (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nombre VARCHAR(120) NOT NULL,
            email VARCHAR(160) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            rol ENUM('admin', 'cliente') NOT NULL DEFAULT 'cliente',
            genero ENUM('mujer', 'hombre', 'auto') NOT NULL DEFAULT 'mujer',
            telefono VARCHAR(20) DEFAULT NULL,
            fecha_nacimiento DATE DEFAULT NULL,
            fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;";

        $this->pdo->exec($sqlTabla);
        $this->asegurarColumnaUsuarioIdMySQL();
        $this->insertarSemillaInicial();
        $this->insertarUsuarioSemilla();
    }

    /**
     * Migración segura: agrega la columna usuario_id a prendas si aún no existe,
     * preservando todas las prendas existentes asignadas al administrador (id = 1).
     */
    private function asegurarColumnaUsuarioIdMySQL(): void {
        try {
            $stmt = $this->pdo->query("SHOW COLUMNS FROM prendas LIKE 'usuario_id'");
            if (!$stmt->fetch()) {
                $this->pdo->exec("ALTER TABLE prendas ADD COLUMN usuario_id INT NOT NULL DEFAULT 1 AFTER id");
                $this->pdo->exec("CREATE INDEX idx_prendas_usuario_id ON prendas (usuario_id)");
            }
        } catch (PDOException $e) {}
    }

    /**
     * Inserta un usuario administrador inicial con contraseña encriptada (BCRYPT) si la tabla está vacía
     */
    private function insertarUsuarioSemilla(): void {
        try {
            $stmt = $this->pdo->query("SELECT COUNT(*) FROM usuarios");
            if ((int)$stmt->fetchColumn() === 0) {
                $hashFrida = password_hash("Frida1234", PASSWORD_BCRYPT);
                $sql = "INSERT INTO usuarios (nombre, email, password_hash, rol, genero, telefono) 
                        VALUES ('Frida Vega', 'fridavega08@gmail.com', :hash, 'admin', 'mujer', '4421234567')";
                $stmtInsert = $this->pdo->prepare($sql);
                $stmtInsert->execute([':hash' => $hashFrida]);
            }
        } catch (PDOException $e) {}
    }

    /**
     * Crea la tabla 'prendas' en SQLite si se usa como motor relacional de respaldo
     */
    private function inicializarTablaSQLite(): void {
        $sqlTabla = "CREATE TABLE IF NOT EXISTS prendas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            usuario_id INTEGER NOT NULL DEFAULT 1,
            nombre TEXT NOT NULL,
            categoria TEXT NOT NULL DEFAULT 'Superior',
            descripcion TEXT NOT NULL,
            precio REAL NOT NULL DEFAULT 0.00,
            stock INTEGER NOT NULL DEFAULT 1,
            genero TEXT NOT NULL DEFAULT 'Mujer',
            fecha_creacion DATETIME DEFAULT (datetime('now', 'localtime'))
        );";

        $this->pdo->exec($sqlTabla);
        $this->insertarSemillaInicial();
    }

    /**
     * Inserta los registros iniciales del guardarropa solo si la tabla se encuentra vacía
     */
    private function insertarSemillaInicial(): void {
        $stmtCount = $this->pdo->query("SELECT COUNT(*) AS total FROM prendas");
        $fila = $stmtCount->fetch();

        if ($fila && (int)$fila['total'] === 0) {
            $sqlInsert = "INSERT INTO prendas (nombre, categoria, descripcion, precio, stock, genero)
                          VALUES (:nombre, :categoria, :descripcion, :precio, :stock, :genero)";
            $stmt = $this->pdo->prepare($sqlInsert);

            $semillas = [
                ['Top con tirantes lunares', 'Superior', 'Top fresco de corte ajustado con estampado de lunares blancos sobre fondo obscuro', 380.00, 3, 'Mujer'],
                ['Blusa de manga larga naranja', 'Superior', 'Blusa formal de tela ligera color naranja vibrante ideal para universidad u oficina', 520.00, 2, 'Mujer'],
                ['Minifalda tableada negra', 'Inferior', 'Minifalda de corte escolar tableado en tela sastre color negro', 450.00, 4, 'Mujer'],
                ['Pantalón de vestir negro', 'Inferior', 'Pantalón sastre de tiro alto y corte recto formal en color negro', 690.00, 5, 'Mujer'],
                ['Chaleco blazer rosa', 'Abrigo', 'Chaleco tipo blazer estructurado en tono rosa pastel para look ejecutivo', 750.00, 2, 'Mujer'],
                ['Zapatos de tacón stiletto negros', 'Calzado', 'Calzado formal de tacón aguja en acabado charol negro', 890.00, 2, 'Mujer']
            ];

            foreach ($semillas as $item) {
                $stmt->execute([
                    ':nombre'      => $item[0],
                    ':categoria'   => $item[1],
                    ':descripcion' => $item[2],
                    ':precio'      => $item[3],
                    ':stock'       => $item[4],
                    ':genero'      => $item[5]
                ]);
            }
        }
    }

    /**
     * Cierra explícitamente la conexión encapsulada
     */
    public function desconectar(): void {
        $this->pdo = null;
    }
}
?>

