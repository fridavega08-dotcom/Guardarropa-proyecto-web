-- ============================================================================
-- SCRIPT DE BASE DE DATOS: UNIDAD 4 - APLICACIÓN CRUD CONECTADA A BD
-- Materia: Programación Web | Profesor: Oscar Valencia Peña
-- Proyecto: SmartWardrobe AI - Gestión de Inventario de Prendas
-- ============================================================================

CREATE DATABASE IF NOT EXISTS db_sistema_u4
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE db_sistema_u4;

-- Tabla principal para gestionar las prendas y artículos del guardarropa
CREATE TABLE IF NOT EXISTS prendas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    categoria ENUM('Superior', 'Inferior', 'Calzado', 'Abrigo', 'Accesorio') NOT NULL DEFAULT 'Superior',
    descripcion VARCHAR(255) NOT NULL,
    precio DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 1,
    genero ENUM('Mujer', 'Hombre', 'Unisex') NOT NULL DEFAULT 'Mujer',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla para gestionar la autenticación y sesiones de usuarios (Práctica 2 - Unidad 4)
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Registros iniciales de demostración (Estado Inicial de la Base de Datos)
INSERT INTO prendas (nombre, categoria, descripcion, precio, stock, genero) VALUES
('Top con tirantes lunares', 'Superior', 'Top fresco de corte ajustado con estampado de lunares blancos sobre fondo obscuro', 380.00, 3, 'Mujer'),
('Blusa de manga larga naranja', 'Superior', 'Blusa formal de tela ligera color naranja vibrante ideal para universidad u oficina', 520.00, 2, 'Mujer'),
('Minifalda tableada negra', 'Inferior', 'Minifalda de corte escolar tableado en tela sastre color negro', 450.00, 4, 'Mujer'),
('Pantalón de vestir negro', 'Inferior', 'Pantalón sastre de tiro alto y corte recto formal en color negro', 690.00, 5, 'Mujer'),
('Chaleco blazer rosa', 'Abrigo', 'Chaleco tipo blazer estructurado en tono rosa pastel para look ejecutivo', 750.00, 2, 'Mujer'),
('Zapatos de tacón stiletto negros', 'Calzado', 'Calzado formal de tacón aguja en acabado charol negro', 890.00, 2, 'Mujer');

