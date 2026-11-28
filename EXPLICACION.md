# Explicación Técnica y Didáctica del Proyecto

Esta guía explica **qué hace cada archivo** y **cómo viajan los datos desde que haces clic en la pantalla hasta que se guardan o consultan en MySQL**.

---

## 1. ¿Qué hace cada archivo?

### `sql/database.sql`
Es el plano inicial de la base de datos:
- Crea la base de datos `belleza_crm` usando `utf8mb4` para aceptar tildes, eñes y caracteres especiales sin errores.
- Crea la tabla `clientes` con:
  - `id`: número entero autoincremental y clave primaria (`PRIMARY KEY`).
  - `nombre_completo`: texto de hasta 100 caracteres (`NOT NULL`).
  - `telefono`: texto de hasta 15 caracteres (`NOT NULL`). Se guarda como `VARCHAR` (texto) y no como número para no perder ceros iniciales si algún teléfono empieza por `0`.
  - `correo`: texto de hasta 150 caracteres con restricción `UNIQUE KEY`, lo que impide a nivel de base de datos que dos clientes compartan el mismo correo.
  - `fecha_registro`: fecha y hora que MySQL rellena sola gracias a `DEFAULT CURRENT_TIMESTAMP`.
- Inserta 5 clientes de ejemplo usando `INSERT IGNORE`.

### `config/database.php`
Se encarga exclusivamente de **conectar PHP con MySQL** usando **PDO (PHP Data Objects)**.
- Define las constantes de conexión (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_CHARSET`).
- La función `obtenerConexion()` devuelve una instancia de `PDO` configurada con tres reglas importantes:
  1. `ERRMODE_EXCEPTION`: si ocurre un fallo SQL, lanza una excepción para poder atraparla con `try/catch`.
  2. `DEFAULT_FETCH_MODE => FETCH_ASSOC`: entrega los resultados como arreglos asociativos limpios (`['nombre_completo' => 'Camila...']`).
  3. `EMULATE_PREPARES => false`: obliga a MySQL a usar **consultas preparadas nativas**, la defensa principal contra inyección SQL.

### `api/clientes.php`
Es el **cerebro del backend**. Funciona como una **API REST** que siempre recibe y responde **JSON** (no devuelve HTML).
- Lee el método HTTP de la petición (`GET`, `POST`, `PUT`, `DELETE`).
- Valida todos los datos en el servidor (`validarCliente()` y `validarId()`), sin confiar en lo que envió el navegador.
- Ejecuta consultas SQL preparadas mediante PDO.
- Devuelve el código de estado HTTP correcto según el resultado:
  - `200 OK`: lectura, actualización o eliminación exitosa.
  - `201 Created`: nuevo cliente creado correctamente.
  - `400 Bad Request`: faltan campos o algún dato no cumple las reglas.
  - `404 Not Found`: el ID que se intentó editar o eliminar no existe en la tabla.
  - `409 Conflict`: se intentó guardar o editar usando un correo que ya pertenece a otro cliente (error SQL `23000` / `1062`).
  - `500 Internal Server Error`: fallo inesperado (por ejemplo, MySQL apagado); registra el detalle real en el log del servidor con `error_log()`, pero al usuario solo le muestra un mensaje amigable y seguro.

### `index.html`
Es la **estructura visual** de la aplicación:
- Contiene el encabezado, el contenedor de alertas globales (`#alerta-global`), el formulario de cliente, el buscador, la tabla de clientes y el modal de confirmación para borrar.
- Usa `novalidate` en el `<form>` para que los errores de validación se muestren de manera uniforme y estética debajo de cada campo, controlados por `js/app.js`.

### `css/styles.css`
Define la **apariencia visual** con tonos suaves (marfil, rosa empolvado y verde salvia) y el comportamiento **responsive**:
- En pantallas grandes muestra una rejilla de 2 columnas (formulario a la izquierda, tabla a la derecha).
- En pantallas menores a `720px` (celulares), oculta la cabecera `<thead>` de la tabla y convierte cada fila `<tr>` en una tarjeta individual usando `data-label` en CSS (`td::before { content: attr(data-label); }`).

### `js/app.js`
Es el **puente interactivo** en el navegador:
- Escucha clics, envíos de formulario y escritura en el buscador.
- Valida los datos antes de enviarlos para dar respuesta inmediata al usuario.
- Usa `fetch()` con `async/await` para comunicarse con `api/clientes.php` sin recargar la página.
- Construye las filas de la tabla con `document.createElement()` y `textContent` (lo que evita vulnerabilidades XSS si alguien escribe etiquetas HTML en un campo).

---

## 2. Recorrido completo de cada operación CRUD

### A. CREATE (Registrar un cliente)
1. **Acción del usuario:** El usuario llena Nombre, Teléfono y Correo y pulsa **Registrar cliente**.
2. **JavaScript (`js/app.js`):**
   - `manejarEnvioFormulario()` detiene la recarga clásica del navegador con `evento.preventDefault()`.
   - `validarDatosEnFrontend()` revisa longitud del nombre (3–100), dígitos del teléfono (7–15) y formato de correo. Si algo falla, pinta el error junto al campo y no llama al servidor.
   - Si todo es válido, envía una petición HTTP `POST` a `api/clientes.php` con los datos en formato JSON.
3. **Petición al backend (`api/clientes.php`):**
   - Entra en el `case 'POST'`, lee el JSON con `leerCuerpoJson()` y vuelve a validar con `validarCliente()`.
4. **Consulta SQL (PDO):**
   - Ejecuta `INSERT INTO clientes (nombre_completo, telefono, correo) VALUES (:nombre_completo, :telefono, :correo)`.
   - Si el correo ya existe, MySQL rechaza el `INSERT` por la restricción `UNIQUE` (código `23000`). PHP lo captura en el `catch (PDOException $e)` y responde `409 Conflict`.
   - Si se inserta bien, obtiene el `id` recién creado con `$pdo->lastInsertId()` y consulta el registro completo.
5. **Respuesta:** PHP envía código HTTP `201` y JSON `{ "exito": true, "mensaje": "Cliente registrado correctamente.", "cliente": {...} }`.
6. **Actualización de la pantalla:** `js/app.js` muestra el aviso verde de éxito, limpia el formulario y llama a `cargarClientes()` para refrescar la tabla y el contador.

---

### B. READ (Consultar y buscar clientes)
1. **Acción del usuario:** Al cargar la página por primera vez, o al escribir en el cuadro **Buscar por nombre, teléfono o correo...**.
2. **JavaScript (`js/app.js`):**
   - Al escribir en el buscador, espera `250 ms` (técnica *debounce*) para no hacer una petición por cada letra tecleada de golpe, y llama a `cargarClientes(termino)`.
   - Envía una petición `GET` a `api/clientes.php` (o `api/clientes.php?q=camila` si hay búsqueda).
3. **Petición al backend (`api/clientes.php`):**
   - Entra en `case 'GET'` y lee `$_GET['q']`.
4. **Consulta SQL (PDO):**
   - Sin búsqueda: `SELECT ... FROM clientes ORDER BY id DESC`.
   - Con búsqueda: `SELECT ... FROM clientes WHERE nombre_completo LIKE :q_nombre OR telefono LIKE :q_telefono OR correo LIKE :q_correo ORDER BY id DESC` usando `%termino%`.
5. **Respuesta:** PHP responde código `200` con `{ "exito": true, "clientes": [...], "total": N }`.
6. **Actualización de la pantalla:** `renderizarTabla()` vacía `<tbody>` y crea una fila (o tarjeta en móvil) por cada cliente recibido, actualizando también el contador superior.

---

### C. UPDATE (Editar un cliente)
1. **Acción del usuario:** Pulsa el botón **Editar** en la fila de un cliente, modifica algún dato y presiona **Actualizar cliente**.
2. **JavaScript (`js/app.js`):**
   - Al pulsar **Editar**, `activarModoEdicion(cliente)` rellena el campo oculto `#cliente-id` y los inputs del formulario, y cambia el botón a **Actualizar cliente**.
   - Al enviar el formulario, al detectar que `#cliente-id` tiene un número, `manejarEnvioFormulario()` envía una petición `PUT` (en lugar de `POST`) con `{ id, nombre_completo, telefono, correo }`.
3. **Petición al backend (`api/clientes.php`):**
   - Entra en `case 'PUT'`, valida el `id` con `validarId()` y los campos con `validarCliente()`.
   - Verifica que el cliente exista en la base de datos; si no existe, responde `404`.
4. **Consulta SQL (PDO):**
   - Ejecuta `UPDATE clientes SET nombre_completo = :nombre_completo, telefono = :telefono, correo = :correo WHERE id = :id`.
   - Si el nuevo correo ya pertenece a otra persona, MySQL lanza error `23000` y PHP responde `409`.
5. **Respuesta:** PHP responde código `200` con `{ "exito": true, "mensaje": "Datos del cliente actualizados correctamente.", "cliente": {...} }`.
6. **Actualización de la pantalla:** `js/app.js` muestra el mensaje de éxito, sale del modo edición (`salirModoEdicion()`) y recarga la lista desde el servidor.

---

### D. DELETE (Eliminar un cliente)
1. **Acción del usuario:** Pulsa **Eliminar** en un cliente. Aparece el modal de confirmación; el usuario pulsa **Sí, eliminar**.
2. **JavaScript (`js/app.js`):**
   - `abrirModalEliminar(cliente)` guarda el `id` en memoria (`idPendienteEliminar`) y muestra el modal con el nombre y correo del cliente para evitar borrados accidentales.
   - Al confirmar, `confirmarEliminacion()` envía una petición `DELETE` a `api/clientes.php` con `{ id: idPendienteEliminar }`.
3. **Petición al backend (`api/clientes.php`):**
   - Entra en `case 'DELETE'` y valida que el `id` sea un entero positivo.
4. **Consulta SQL (PDO):**
   - Ejecuta `DELETE FROM clientes WHERE id = :id`.
   - Comprueba `$stmt->rowCount()`: si es `0`, significa que ese ID no existía y devuelve `404`.
5. **Respuesta:** PHP responde código `200` con `{ "exito": true, "mensaje": "Cliente eliminado correctamente." }`.
6. **Actualización de la pantalla:** `js/app.js` cierra el modal, muestra la alerta verde, limpia el formulario si justo se estaba editando a ese cliente, y recarga la tabla.
