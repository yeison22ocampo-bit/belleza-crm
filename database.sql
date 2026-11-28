-- database.sql
-- Base de datos para el CRM de Belleza y Bienestar
-- Importa este archivo en phpMyAdmin o ejecuta en la consola de MySQL.

CREATE DATABASE IF NOT EXISTS belleza_crm
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE belleza_crm;

-- Tabla de clientes
CREATE TABLE IF NOT EXISTS clientes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_completo VARCHAR(100) NOT NULL,
    telefono VARCHAR(15) NOT NULL,
    correo VARCHAR(100) NOT NULL UNIQUE,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Índice para búsquedas rápidas por nombre, teléfono y correo
CREATE INDEX idx_clientes_busqueda ON clientes(nombre_completo, telefono, correo);

-- Datos de ejemplo (5 clientes)
INSERT INTO clientes (nombre_completo, telefono, correo) VALUES
('Ana María González', '3001234567', 'ana.gonzalez@correo.com'),
('Luis Carlos Ramírez', '3019876543', 'luis.ramirez@correo.com'),
('Sofía Andrea Herrera', '3021122334', 'sofia.herrera@correo.com'),
('Martín Esteban López', '3034455667', 'martin.lopez@correo.com'),
('Valentina Torres Díaz', '3047788990', 'valentina.torres@correo.com');
