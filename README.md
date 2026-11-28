# Aura & Esencia CRM — Gestión de Clientes

Aplicación web Full Stack (HTML, CSS, JavaScript puro, PHP con PDO y MySQL) diseñada para gestionar los clientes de un negocio de belleza y bienestar.

---

## Requisitos previos

- **Windows** con **XAMPP** instalado (incluye Apache, PHP 8+ y MySQL/MariaDB + phpMyAdmin).
- Un navegador web moderno (Chrome, Edge, Firefox, etc.).

---

## Instalación paso a paso en XAMPP (Windows)

### Paso 1: Instalar XAMPP
1. Descarga XAMPP desde su sitio oficial: https://www.apachefriends.org/es/index.html
2. Ejecuta el instalador y deja marcados al menos **Apache**, **MySQL**, **PHP** y **phpMyAdmin**.
3. Instala en la ruta recomendada por defecto: `C:\xampp`.

### Paso 2: Ubicar el proyecto en `htdocs`
Apache solo sirve páginas web que estén dentro de la carpeta `htdocs` de XAMPP.
1. Asegúrate de que la carpeta del proyecto esté en:
   ```text
   C:\xampp\htdocs\belleza-crm
   ```
2. Dentro de ella deben estar `index.html`, `api/`, `config/`, `css/`, `js/` y `sql/`.

### Paso 3: Iniciar Apache y MySQL
1. Abre **XAMPP Control Panel** (búscalo en el menú Inicio de Windows).
2. Haz clic en **Start** junto a **Apache**.
3. Haz clic en **Start** junto a **MySQL**.
4. Ambos módulos deben mostrarse en **verde** (indicando que están ejecutándose y tienen asignados sus puertos).

### Paso 4: Importar la base de datos (`database.sql`) en phpMyAdmin
1. En el Panel de Control de XAMPP, haz clic en el botón **Admin** de la fila **MySQL** (o abre en tu navegador `http://localhost/phpmyadmin`).
2. En la parte superior de phpMyAdmin, haz clic en la pestaña **Importar** (*Import*).
3. Haz clic en **Seleccionar archivo** y elige:
   ```text
   C:\xampp\htdocs\belleza-crm\sql\database.sql
   ```
4. Desplázate hasta abajo y presiona **Importar** (*Go* / *Continuar*).
5. Verás un mensaje verde confirmando que se creó la base de datos `belleza_crm`, la tabla `clientes` y los 5 clientes de ejemplo.

### Paso 5: Abrir la aplicación en el navegador
1. Abre tu navegador web.
2. Escribe en la barra de direcciones:
   ```text
   http://localhost/belleza-crm
   ```
3. ¡Listo! Ya puedes registrar, buscar, editar y eliminar clientes conectados a MySQL real.

> **Importante:** Nunca abras `index.html` haciendo doble clic desde el Explorador de archivos (`file:///C:/xampp/...`). Si lo haces así, Apache no ejecutará PHP y las peticiones a `api/clientes.php` fallarán. Siempre entra por `http://localhost/belleza-crm`.

---

## Estructura del proyecto

```text
belleza-crm/
├── index.html          # Estructura HTML de la aplicación
├── README.md           # Guía de instalación y solución de problemas
├── EXPLICACION.md      # Explicación técnica y didáctica archivo por archivo
├── config/
│   └── database.php    # Parámetros de conexión y función PDO
├── api/
│   └── clientes.php    # API REST que responde JSON (GET, POST, PUT, DELETE)
├── css/
│   └── styles.css      # Estilos claros y diseño responsive (tabla → tarjetas)
├── js/
│   └── app.js          # Validaciones, fetch() y actualización dinámica del DOM
└── sql/
    └── database.sql    # Creación de la BD, tabla clientes y registros iniciales
```

---

## Problemas comunes y cómo solucionarlos

### 1. Error de conexión a la base de datos (`500` o *"Verifica la conexión con la base de datos"*)
- **Causa A: MySQL está apagado.**
  - *Solución:* Abre XAMPP Control Panel y verifica que **MySQL** esté en verde (*Running*).
- **Causa B: No has importado `sql/database.sql`.**
  - *Solución:* Entra a `http://localhost/phpmyadmin` y verifica en el panel izquierdo si existe la base de datos `belleza_crm` con la tabla `clientes`. Si no existe, sigue el **Paso 4**.
- **Causa C: Tu usuario `root` tiene contraseña o usas otro puerto.**
  - *Solución:* Abre `config/database.php` y ajusta `DB_USER`, `DB_PASS` o `DB_PORT` según tu configuración local.

### 2. Puerto `3306` ocupado (MySQL no arranca en XAMPP)
Ocurre cuando ya tienes otro servicio de MySQL o MariaDB instalado en Windows (por ejemplo, MySQL Workbench/Server o Laragon).
- **Opción A (recomendada si no usas el otro MySQL):**
  1. Presiona `Win + R`, escribe `services.msc` y pulsa Enter.
  2. Busca servicios llamados `MySQL` o `MariaDB` (que no sean de XAMPP), haz clic derecho → **Detener**.
  3. Vuelve a XAMPP y presiona **Start** en MySQL.
- **Opción B (cambiar el puerto de MySQL en XAMPP, por ejemplo a `3307`):**
  1. En XAMPP Control Panel, en la fila de MySQL haz clic en **Config → my.ini**.
  2. Cambia `port=3306` por `port=3307` (en las secciones `[client]` y `[mysqld]`).
  3. Guarda, reinicia MySQL en XAMPP y actualiza `define('DB_PORT', '3307');` en `config/database.php`.

### 3. Página en blanco o el formulario no hace nada
- **Causa A: Abriste el archivo con `file://` en vez de `http://localhost/belleza-crm`.**
  - *Solución:* Usa siempre la URL de Apache (`http://localhost/belleza-crm`).
- **Causa B: Error de sintaxis o extensión PDO desactivada.**
  - *Solución:* Presiona `F12` en el navegador → pestaña **Console** y pestaña **Network (Red)** para ver qué respondió `api/clientes.php`. También puedes revisar los logs de Apache en XAMPP haciendo clic en **Logs → PHP (php_error_log)**.
- **Causa C: Apache no inicia porque el puerto `80` está ocupado.**
  - *Solución:* En XAMPP → **Config → Apache (httpd.conf)** cambia `Listen 80` por `Listen 8080` y `ServerName localhost:80` por `ServerName localhost:8080`. Luego abre la app en `http://localhost:8080/belleza-crm`.
