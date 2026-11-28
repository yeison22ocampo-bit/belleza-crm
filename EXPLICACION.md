# EXPLICACION - Belleza CRM

Este documento explica qué hace cada archivo y cómo funciona cada operación CRUD, siguiendo el recorrido completo:

**acción del usuario → JavaScript → petición al backend → consulta SQL → respuesta → actualización de la pantalla**

---

## 1. Archivos del proyecto

### `index.html`
Vista única de la aplicación. Contiene:
- Cabecera con el logo y subtítulo.
- Área de mensajes (éxito/error) mostrada al usuario.
- Barra de acciones: buscador de clientes y botón "Nuevo cliente".
- Formulario oculto para registrar o editar un cliente (campos: nombre, teléfono, correo).
- Contenedor donde se inyecta la lista de clientes (tabla en desktop, tarjetas en móvil).
- Pie de página con el año dinámico.

Carga los scripts `js/validaciones.js` y `js/app.js` al final.

### `css/style.css`
Hojas de estilo con diseño moderno y profesional en tonos suaves de belleza y bienestar (violetas y rosas claros).
- Variables CSS para colores, radios, sombras y transiciones.
- Diseño responsive: la tabla se convierte en tarjetas apiladas en pantallas menores a 768 px.
- Estilos para formularios, mensajes, botones, tabla y tarjetas de cliente.

### `js/validaciones.js`
Contiene las funciones de validación de frontend (JavaScript):
- `validarCliente(datos)`: valida nombre (3-100 caracteres), teléfono (7-15 dígitos) y correo (formato válido). Devuelve `valido`, `errores` y `porCampo`.
- `limpiarErrores()`: quita resaltados y mensajes de error de los campos.
- `mostrarErrores(porCampo)`: muestra el mensaje de error junto a cada campo inválido.

### `js/app.js`
Lógica principal de la aplicación. Gestiona:
- Carga y renderizado de la lista de clientes (READ).
- Registro de nuevos clientes (CREATE).
- Edición de clientes existentes (UPDATE).
- Eliminación con confirmación (DELETE).
- Búsqueda por nombre, teléfono o correo.
- Alternancia entre formulario y lista.
- Envío de peticiones `fetch` al backend (`api/clientes.php`) y manejo de respuestas JSON.

### `api/clientes.php`
Endpoint JSON que expone las operaciones CRUD. Recibe peticiones HTTP y responde con códigos de estado adecuados:

| Método | URL | Acción |
|--------|-----|--------|
| GET | `api/clientes.php?buscar=texto` | Lista todos los clientes o filtra por búsqueda |
| POST | `api/clientes.php` | Crea un nuevo cliente |
| PUT | `api/clientes.php?id=X` | Actualiza el cliente con id X |
| DELETE | `api/clientes.php?id=X` | Elimina el cliente con id X |

Responde JSON con claves `exito`, `mensaje`, `datos` o `errores`.
Códigos HTTP: 200 (OK), 201 (creado), 400 (error de validación), 404 (no encontrado), 409 (conflicto/correo duplicado), 500 (error interno).

### `api/conexion.php`
Establece la conexión PDO a MySQL usando las credenciales de `config/database.php`.
- Usa `PDO::ERRMODE_EXCEPTION` para capturar errores con `try/catch`.
- `PDO::ATTR_EMULATE_PREPARES = false` para usar sentencias preparadas nativas (evita inyección SQL).
- Si falla la conexión, responde JSON con error 500 y un mensaje genérico (sin exponer detalles internos).

### `config/database.php`
Archivo de configuración con los datos de conexión:
- `host`: `localhost`
- `dbname`: `belleza_crm`
- `username`: `root`
- `password`: `` (vacío en XAMPP por defecto)
- `charset`: `utf8mb4`

### `database.sql`
Script SQL que:
1. Crea la base de datos `belleza_crm` con codificación `utf8mb4`.
2. Crea la tabla `clientes` con campos:
   - `id` (autoincremental, clave primaria)
   - `nombre_completo` (VARCHAR 100, obligatorio)
   - `telefono` (VARCHAR 15, obligatorio)
   - `correo` (VARCHAR 100, obligatorio y UNIQUE)
   - `fecha_registro` (TIMESTAMP, se genera automáticamente)
3. Crea un índice para búsquedas rápidas.
4. Inserta 5 clientes de ejemplo.

---

## 2. Recorrido de cada operación CRUD

### CREATE — Registrar cliente

1. **Usuario:** llena el formulario (nombre, teléfono, correo) y hace clic en "Guardar cliente".
2. **JavaScript (`app.js`):**
   - Llama a `validarCliente()` para validar campos en el frontend.
   - Si hay errores, los muestra junto a cada campo y detiene el envío.
   - Si es válido, envía `fetch POST` a `api/clientes.php` con los datos en JSON.
3. **Backend (`clientes.php` → `conexion.php`):**
   - Recibe el JSON del cuerpo de la petición.
   - Valida nuevamente en el backend (nunca confía solo en el frontend).
   - Verifica que el correo no exista ya (restricción `UNIQUE` en BD).
   - Ejecuta `INSERT INTO clientes ...` con sentencia preparada de PDO.
4. **Base de datos:** inserta la fila y genera automáticamente `fecha_registro`.
5. **Respuesta:** PHP devuelve JSON con código 201 y mensaje de éxito.
6. **Pantalla:** JavaScript muestra un mensaje de éxito, oculta el formulario y recarga la lista de clientes.

### READ — Consultar clientes

1. **Usuario:** abre la página o escribe en el buscador.
2. **JavaScript (`app.js`):**
   - Envía `fetch GET` a `api/clientes.php` (con parámetro `buscar` si hay texto).
3. **Backend:**
   - Ejecuta `SELECT` con `LIKE` en nombre, teléfono o correo si hay búsqueda; si no, trae todos.
   - Ordena por `fecha_registro DESC`.
4. **Base de datos:** devuelve los registros coincidentes.
5. **Respuesta:** PHP devuelve JSON con la lista de clientes.
6. **Pantalla:** JavaScript pinta la tabla (desktop) o tarjetas (móvil) con los datos y la fecha formateada.

### UPDATE — Editar cliente

1. **Usuario:** hace clic en "Editar" de un cliente en la lista.
2. **JavaScript (`app.js`):**
   - Carga los datos del cliente en el formulario y muestra el formulario en modo edición.
   - El usuario modifica los campos y hace clic en "Guardar cliente".
   - Envía `fetch PUT` a `api/clientes.php?id=X` con los nuevos datos en JSON.
3. **Backend:**
   - Verifica que el cliente exista (`SELECT` por id).
   - Valida los datos.
   - Verifica que el correo no esté duplicado en otro cliente (excluyendo al propio id).
   - Ejecuta `UPDATE clientes SET ... WHERE id = :id` con sentencia preparada.
4. **Base de datos:** actualiza la fila correspondiente.
5. **Respuesta:** PHP devuelve JSON con código 200 y mensaje de éxito.
6. **Pantalla:** JavaScript muestra mensaje de éxito, oculta el formulario y recarga la lista.

### DELETE — Eliminar cliente

1. **Usuario:** hace clic en "Eliminar" de un cliente.
2. **JavaScript (`app.js`):**
   - Muestra una ventana de confirmación (`confirm()`).
   - Si el usuario acepta, envía `fetch DELETE` a `api/clientes.php?id=X`.
3. **Backend:**
   - Verifica que el cliente exista.
   - Ejecuta `DELETE FROM clientes WHERE id = :id` con sentencia preparada.
4. **Base de datos:** elimina la fila.
5. **Respuesta:** PHP devuelve JSON con código 200 y mensaje de éxito.
6. **Pantalla:** JavaScript muestra mensaje de éxito y recarga la lista sin el cliente eliminado.

---

## 3. Seguridad y buenas prácticas aplicadas

- **Sentencias preparadas con PDO** en todas las consultas SQL (evita inyección SQL).
- **Validación en frontend y backend:** el frontend da respuesta rápida al usuario; el backend valida de nuevo porque nunca se confía solo en el cliente.
- **Correo único:** restricción `UNIQUE` en la base de datos y verificación previa en PHP con mensaje claro (código 409).
- **Manejo de errores con `try/catch`:** los errores internos no se exponen al usuario; se muestra un mensaje genérico.
- **Códigos HTTP correctos:** 200, 201, 400, 404, 409, 500 según el resultado de la operación.
- **Escape de HTML:** los datos del backend se escapan antes de insertarse en el DOM para evitar XSS.
