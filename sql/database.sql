-- ============================================================================
-- Script de inicialización de la base de datos para "Belleza & Bienestar CRM"
-- Motor: MySQL / MariaDB (XAMPP)
-- Codificación: utf8mb4 (permite tildes, eñes y caracteres especiales)
-- ============================================================================

-- 1. Crear la base de datos si todavía no existe
CREATE DATABASE IF NOT EXISTS `belleza_crm`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Seleccionar la base de datos recién creada para trabajar sobre ella
USE `belleza_crm`;

-- 2. Crear la tabla de clientes
-- Se usa InnoDB para soportar integridad transaccional y llaves únicas.
CREATE TABLE IF NOT EXISTS `clientes` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'Identificador único autoincremental',
    `nombre_completo` VARCHAR(100) NOT NULL COMMENT 'Nombre y apellidos del cliente (3 a 100 caracteres)',
    `telefono` VARCHAR(15) NOT NULL COMMENT 'Teléfono solo dígitos (7 a 15 dígitos)',
    `correo` VARCHAR(150) NOT NULL COMMENT 'Correo electrónico único del cliente',
    `fecha_registro` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Fecha y hora automática de registro',
    PRIMARY KEY (`id`),
    -- Restricción UNIQUE: la base de datos impide guardar dos clientes con el mismo correo
    UNIQUE KEY `uk_clientes_correo` (`correo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Insertar datos de ejemplo para pruebas iniciales
-- INSERT IGNORE evita que el script falle si estos correos ya fueron insertados antes.
INSERT IGNORE INTO `clientes` (`nombre_completo`, `telefono`, `correo`, `fecha_registro`) VALUES
    ('Camila Restrepo Morales', '3104567890', 'camila.restrepo@ejemplo.com', '2026-10-12 09:30:00'),
    ('Valentina Gómez Silva', '3159876543', 'valentina.gomez@ejemplo.com', '2026-10-18 14:15:00'),
    ('Sofía Herrera Mendoza', '3201122334', 'sofia.herrera@ejemplo.com', '2026-11-02 11:00:00'),
    ('Mateo Castillo Rojas', '3015544332', 'mateo.castillo@ejemplo.com', '2026-11-10 16:45:00'),
    ('Isabela Navarro Pérez', '3187766554', 'isabela.navarro@ejemplo.com', '2026-11-20 10:20:00');
