# Belleza CRM - Sistema de Gestión de Clientes

Aplicación web CRUD completa para gestionar clientes de un negocio de belleza y bienestar.
Construida con HTML, CSS, JavaScript puro (frontend), PHP con PDO (backend) y MySQL (base de datos).

---

## Requisitos previos

- [XAMPP](https://www.apachefriends.org/) instalado en Windows.
- Apache y MySQL iniciados desde el panel de control de XAMPP.
- Navegador web (Chrome, Firefox, Edge o Safari).

---

## Instalación paso a paso

1. **Instalar XAMPP**
   Descarga e instala XAMPP desde https://www.apachefriends.org/
   Durante la instalación, mantén los componentes por defecto (Apache, MySQL, PHP, phpMyAdmin).

2. **Iniciar los servicios**
   Abre el **XAMPP Control Panel** y haz clic en **Start** de:
   - **Apache**
   - **MySQL**

3. **Copiar el proyecto**
   Copia la carpeta `belleza-crm` dentro de:
   ```
   C:\xampp\htdocs\belleza-crm\
   ```
   La ruta completa de `index.html` debe ser:
   ```
   C:\xampp\htdocs\belleza-crm\index.html
   ```

4. **Crear la base de datos**
   - Abre tu navegador y ve a: `http://localhost/phpmyadmin/`
   - Haz clic en **Nuevo** (New) y crea una base de datos llamada `belleza_crm` con cotejamiento `utf8mb4_unicode_ci`.
   - O bien, haz clic en **SQL** y pega el contenido del archivo `database.sql` incluido en el proyecto, luego presiona **Continuar**.
   - Alternativamente, selecciona la base de datos `belleza_crm`, ve a **Importar**, elige el archivo `database.sql` y da clic en **Continuar**.

   Esto creará:
   - La base de datos `belleza_crm`.
   - La tabla `clientes` con los campos: `id`, `nombre_completo`, `telefono`, `correo`, `fecha_registro`.
   - Un índice único en `correo` (no permite duplicados).
   - 5 clientes de ejemplo.

5. **Abrir la aplicación**
   En el navegador, visita:
   ```
   http://localhost/belleza-crm/
   ```

---

## Estructura del proyecto

```
belleza-crm/
├── index.html              # Vista principal
├── css/
│   └── style.css           # Estilos visuales
├── js/
│   ├── app.js              # Lógica CRUD y comunicación con el backend
│   └── validaciones.js     # Validaciones de frontend
├── api/
│   ├── clientes.php        # Endpoint JSON (GET, POST, PUT, DELETE)
│   └── conexion.php        # Conexión PDO a MySQL
├── config/
│   └── database.php        # Credenciales de conexión
├── database.sql            # Script SQL de la base de datos y datos de ejemplo
├── README.md               # Este archivo
└── EXPLICACION.md          # Explicación detallada de cada archivo y operación CRUD
```

---

## Problemas comunes

### 1. Error de conexión a la base de datos
- Verifica que **Apache** y **MySQL** estén iniciados en el panel de XAMPP.
- Revisa que el archivo `config/database.php` tenga los datos correctos:
  - `host`: `localhost`
  - `dbname`: `belleza_crm`
  - `username`: `root`
  - `password`: `` (vacío, valor por defecto de XAMPP)

### 2. Puerto 3306 ocupado (MySQL no inicia)
- Otro programa (por ejemplo, otro servidor MySQL o MariaDB) puede estar usando el puerto 3306.
- En el panel de XAMPP, haz clic en **Config** junto a MySQL y cambia el puerto a `3307`, luego actualiza `config/database.php` con el nuevo puerto en el DSN.

### 3. Página en blanco o error 500
- Revisa que el archivo `api/conexion.php` pueda leer `config/database.php`.
- Activa la visualización de errores temporalmente en PHP para ver el detalle real (solo en desarrollo).
- Asegúrate de haber importado el archivo `database.sql` en phpMyAdmin.

### 4. CORS o errores al consumir la API
- El proyecto está pensado para abrirse desde `http://localhost/belleza-crm/`.
- No abras `index.html` haciendo doble clic sobre el archivo (uso del protocolo `file://`), ya que las peticiones `fetch` a la API PHP no funcionarán correctamente. Usa siempre el servidor local de XAMPP.

---

## Autor
Sistema educativo para aprendizaje de Desarrollo de Software.
