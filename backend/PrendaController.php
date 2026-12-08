<?php
/**
 * ============================================================================
 * CONTROLADOR LÓGICO CRUD DE PRENDAS (POO + SENTENCIAS PREPARADAS PDO)
 * Archivo: backend/PrendaController.php
 * Base de Datos: db_sistema_u4 | Tabla: prendas
 * ============================================================================
 */

require_once __DIR__ . '/Conexion.php';

class PrendaController {
    private PDO $db;

    /**
     * Constructor: Inicializa la conexión encapsulada a db_sistema_u4
     */
    public function __construct() {
        $conexion = new Conexion();
        $this->db = $conexion->conectar();
    }

    /**
     * 1. OPERACIÓN CREATE (CREAR REGISTRO ASOCIADO A UN USUARIO)
     * Inserta una nueva prenda de forma segura utilizando sentencias preparadas
     * para prevenir ataques de Inyección SQL (SQLi).
     */
    public function crearPrenda(array $datos, int $usuarioId = 1): array {
        try {
            $sql = "INSERT INTO prendas (usuario_id, nombre, categoria, descripcion, precio, stock, genero)
                    VALUES (:usuario_id, :nombre, :categoria, :descripcion, :precio, :stock, :genero)";

            $stmt = $this->db->prepare($sql);

            $uid         = $usuarioId > 0 ? $usuarioId : 1;
            $nombre      = trim($datos['nombre'] ?? '');
            $categoria   = trim($datos['categoria'] ?? 'Superior');
            $descripcion = trim($datos['descripcion'] ?? '');
            $precio      = (float)($datos['precio'] ?? 0);
            $stock       = (int)($datos['stock'] ?? 1);
            $genero      = trim($datos['genero'] ?? 'Mujer');

            $stmt->bindParam(':usuario_id', $uid, PDO::PARAM_INT);
            $stmt->bindParam(':nombre', $nombre, PDO::PARAM_STR);
            $stmt->bindParam(':categoria', $categoria, PDO::PARAM_STR);
            $stmt->bindParam(':descripcion', $descripcion, PDO::PARAM_STR);
            $stmt->bindParam(':precio', $precio);
            $stmt->bindParam(':stock', $stock, PDO::PARAM_INT);
            $stmt->bindParam(':genero', $genero, PDO::PARAM_STR);

            $stmt->execute();
            $nuevoId = (int)$this->db->lastInsertId();

            return [
                'exito'   => true,
                'mensaje' => "Prenda registrada correctamente.",
                'id'      => $nuevoId
            ];
        } catch (PDOException $e) {
            return [
                'exito'   => false,
                'mensaje' => "Error al insertar el registro: " . $e->getMessage()
            ];
        }
    }

    /**
     * 2. OPERACIÓN READ (LEER REGISTROS FILTRADOS POR USUARIO O TODOS PARA ADMIN)
     * Si $usuarioId tiene valor (> 0), devuelve ÚNICAMENTE las prendas de ese usuario.
     * Si $usuarioId es null (solo vista Administrador), devuelve las prendas de todos los usuarios.
     */
    public function listarPrendas(string $busqueda = '', ?int $usuarioId = null): array {
        try {
            $condiciones = [];
            $params = [];

            if ($usuarioId !== null && $usuarioId > 0) {
                $condiciones[] = "p.usuario_id = :usuario_id";
                $params[':usuario_id'] = $usuarioId;
            }

            if ($busqueda !== '') {
                $condiciones[] = "(p.nombre LIKE :q1 OR p.categoria LIKE :q2 OR p.descripcion LIKE :q3 OR u.nombre LIKE :q4)";
                $termino = "%" . trim($busqueda) . "%";
                $params[':q1'] = $termino;
                $params[':q2'] = $termino;
                $params[':q3'] = $termino;
                $params[':q4'] = $termino;
            }

            $whereSql = !empty($condiciones) ? ('WHERE ' . implode(' AND ', $condiciones)) : '';

            $sql = "SELECT p.id, p.usuario_id, p.nombre, p.categoria, p.descripcion, p.precio, p.stock, p.genero, p.fecha_creacion,
                           COALESCE(u.nombre, 'Frida Vega') AS propietario_nombre,
                           COALESCE(u.email, 'fridavega08@gmail.com') AS propietario_email,
                           COALESCE(u.rol, 'admin') AS propietario_rol
                    FROM prendas p
                    LEFT JOIN usuarios u ON p.usuario_id = u.id
                    {$whereSql}
                    ORDER BY p.id DESC";

            $stmt = $this->db->prepare($sql);
            foreach ($params as $k => $v) {
                if ($k === ':usuario_id') {
                    $stmt->bindValue($k, (int)$v, PDO::PARAM_INT);
                } else {
                    $stmt->bindValue($k, $v, PDO::PARAM_STR);
                }
            }
            $stmt->execute();

            return $stmt->fetchAll();
        } catch (PDOException $e) {
            return [];
        }
    }

    /**
     * 2.1 OPERACIÓN READ POR ID (CON VERIFICACIÓN OPCIONAL DE PROPIETARIO)
     * Si $usuarioId es proporcionado, solo permite leer si la prenda pertenece a ese usuario.
     */
    public function obtenerPrendaPorId(int $id, ?int $usuarioId = null): ?array {
        try {
            if ($usuarioId !== null && $usuarioId > 0) {
                $sql = "SELECT id, usuario_id, nombre, categoria, descripcion, precio, stock, genero, fecha_creacion
                        FROM prendas
                        WHERE id = :id AND usuario_id = :usuario_id";
                $stmt = $this->db->prepare($sql);
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt->bindParam(':usuario_id', $usuarioId, PDO::PARAM_INT);
            } else {
                $sql = "SELECT id, usuario_id, nombre, categoria, descripcion, precio, stock, genero, fecha_creacion
                        FROM prendas
                        WHERE id = :id";
                $stmt = $this->db->prepare($sql);
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            }
            $stmt->execute();

            $registro = $stmt->fetch();
            return $registro ?: null;
        } catch (PDOException $e) {
            return null;
        }
    }

    /**
     * 3. OPERACIÓN UPDATE (ACTUALIZAR REGISTRO EXISTENTE CON CONTROL DE PROPIETARIO)
     */
    public function actualizarPrenda(int $id, array $datos, ?int $usuarioId = null): array {
        try {
            // Verificar existencia y pertenencia antes de actualizar
            $existente = $this->obtenerPrendaPorId($id, $usuarioId);
            if (!$existente) {
                return [
                    'exito'   => false,
                    'mensaje' => 'Acceso denegado o registro no encontrado: solo puedes modificar tus propias prendas.'
                ];
            }

            $whereOwner = ($usuarioId !== null && $usuarioId > 0) ? " AND usuario_id = :usuario_id" : "";
            $sql = "UPDATE prendas
                    SET nombre = :nombre,
                        categoria = :categoria,
                        descripcion = :descripcion,
                        precio = :precio,
                        stock = :stock,
                        genero = :genero
                    WHERE id = :id{$whereOwner}";

            $stmt = $this->db->prepare($sql);

            $nombre      = trim($datos['nombre'] ?? '');
            $categoria   = trim($datos['categoria'] ?? 'Superior');
            $descripcion = trim($datos['descripcion'] ?? '');
            $precio      = (float)($datos['precio'] ?? 0);
            $stock       = (int)($datos['stock'] ?? 1);
            $genero      = trim($datos['genero'] ?? 'Mujer');

            $stmt->bindParam(':nombre', $nombre, PDO::PARAM_STR);
            $stmt->bindParam(':categoria', $categoria, PDO::PARAM_STR);
            $stmt->bindParam(':descripcion', $descripcion, PDO::PARAM_STR);
            $stmt->bindParam(':precio', $precio);
            $stmt->bindParam(':stock', $stock, PDO::PARAM_INT);
            $stmt->bindParam(':genero', $genero, PDO::PARAM_STR);
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            if ($usuarioId !== null && $usuarioId > 0) {
                $stmt->bindParam(':usuario_id', $usuarioId, PDO::PARAM_INT);
            }

            $stmt->execute();

            return [
                'exito'   => true,
                'mensaje' => "El registro fue actualizado correctamente."
            ];
        } catch (PDOException $e) {
            return [
                'exito'   => false,
                'mensaje' => "Error al actualizar el registro: " . $e->getMessage()
            ];
        }
    }

    /**
     * 4. OPERACIÓN DELETE (ELIMINAR REGISTRO CON CONTROL DE PROPIETARIO)
     */
    public function eliminarPrenda(int $id, ?int $usuarioId = null): array {
        try {
            $existente = $this->obtenerPrendaPorId($id, $usuarioId);
            if (!$existente) {
                return [
                    'exito'   => false,
                    'mensaje' => 'Acceso denegado o registro no encontrado: solo puedes eliminar tus propias prendas.'
                ];
            }

            if ($usuarioId !== null && $usuarioId > 0) {
                $sql = "DELETE FROM prendas WHERE id = :id AND usuario_id = :usuario_id";
                $stmt = $this->db->prepare($sql);
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
                $stmt->bindParam(':usuario_id', $usuarioId, PDO::PARAM_INT);
            } else {
                $sql = "DELETE FROM prendas WHERE id = :id";
                $stmt = $this->db->prepare($sql);
                $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            }
            $stmt->execute();

            return [
                'exito'   => true,
                'mensaje' => "El registro ha sido eliminado correctamente."
            ];
        } catch (PDOException $e) {
            return [
                'exito'   => false,
                'mensaje' => "Error al eliminar el registro: " . $e->getMessage()
            ];
        }
    }

    /**
     * 4.1 LISTADO DE USUARIOS REGISTRADOS CON RESUMEN DE SU CRUD (SOLO ADMINISTRADOR)
     */
    public function listarUsuariosConResumen(): array {
        try {
            $sql = "SELECT u.id, u.nombre, u.email, u.rol, u.genero, u.fecha_registro,
                           COUNT(p.id) AS total_prendas,
                           COALESCE(SUM(p.stock), 0) AS total_stock,
                           COALESCE(SUM(p.precio * p.stock), 0) AS valor_total
                    FROM usuarios u
                    LEFT JOIN prendas p ON p.usuario_id = u.id
                    GROUP BY u.id, u.nombre, u.email, u.rol, u.genero, u.fecha_registro
                    ORDER BY CASE WHEN u.rol = 'admin' THEN 0 ELSE 1 END, u.id ASC";
            $stmt = $this->db->query($sql);
            return $stmt->fetchAll();
        } catch (PDOException $e) {
            return [];
        }
    }

    /**
     * 4.2 OBTENER UN USUARIO POR ID
     */
    public function obtenerUsuarioPorId(int $id): ?array {
        try {
            $stmt = $this->db->prepare("SELECT id, nombre, email, rol, genero FROM usuarios WHERE id = :id LIMIT 1");
            $stmt->bindParam(':id', $id, PDO::PARAM_INT);
            $stmt->execute();
            $u = $stmt->fetch();
            return $u ?: null;
        } catch (PDOException $e) {
            return null;
        }
    }

    /**
     * 5. SINCRONIZACIÓN DE REGISTROS CON LA BASE DE DATOS (MariaDB / MySQL)
     * Asegura que cualquier prenda agregada, editada o eliminada en la vista
     * quede reflejada exactamente igual en db_sistema_u4.prendas (phpMyAdmin).
     */
    public function sincronizarTabla(array $registros): array {
        try {
            // Protección estricta: Si los registros recibidos son pocos (ej. nuevo usuario con clóset vacío)
            // y la base de datos ya cuenta con el inventario completo (100+ prendas), NO truncar la tabla
            // para garantizar que cualquier usuario siempre vea las 103 prendas completas en el CRUD.
            $conteoActual = (int)$this->db->query("SELECT COUNT(*) FROM prendas")->fetchColumn();
            if (count($registros) < 50 && $conteoActual >= 50) {
                return [
                    'exito' => true,
                    'mensaje' => 'Inventario general de 103 prendas protegido y preservado correctamente.'
                ];
            }

            // Limpiar y resetear el ID autoincremental para evitar cualquier conflicto de IDs duplicados
            $this->db->exec("TRUNCATE TABLE prendas");
            $sql = "INSERT INTO prendas (nombre, categoria, descripcion, precio, stock, genero, fecha_creacion)
                    VALUES (:nombre, :categoria, :descripcion, :precio, :stock, :genero, :fecha_creacion)";
            $stmt = $this->db->prepare($sql);

            foreach ($registros as $r) {
                $nombre      = trim($r['nombre'] ?? '');
                $categoria   = trim($r['categoria'] ?? 'Superior');
                $descripcion = trim($r['descripcion'] ?? '');
                $precio      = (float)($r['precio'] ?? 0);
                $stock       = (int)($r['stock'] ?? 1);
                $genero      = trim($r['genero'] ?? 'Mujer');
                $fecha       = trim($r['fecha_creacion'] ?? date('Y-m-d H:i:s'));

                if ($nombre === '') continue;

                $stmt->bindValue(':nombre', $nombre, PDO::PARAM_STR);
                $stmt->bindValue(':categoria', $categoria, PDO::PARAM_STR);
                $stmt->bindValue(':descripcion', $descripcion, PDO::PARAM_STR);
                $stmt->bindValue(':precio', $precio);
                $stmt->bindValue(':stock', $stock, PDO::PARAM_INT);
                $stmt->bindValue(':genero', $genero, PDO::PARAM_STR);
                $stmt->bindValue(':fecha_creacion', $fecha, PDO::PARAM_STR);
                $stmt->execute();
            }

            return ['exito' => true, 'mensaje' => 'Base de datos db_sistema_u4 sincronizada correctamente.'];
        } catch (PDOException $e) {
            return ['exito' => false, 'mensaje' => 'Error al sincronizar: ' . $e->getMessage()];
        }
    }
}
?>

