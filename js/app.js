/**
 * Lógica del Frontend para Aura & Esencia CRM.
 *
 * Responsabilidades:
 * 1. Escuchar las interacciones del usuario (enviar formulario, buscar, editar, eliminar).
 * 2. Validar los campos antes de enviarlos al servidor (feedback inmediato).
 * 3. Comunicarse con la API PHP mediante fetch() usando JSON.
 * 4. Actualizar la pantalla (tabla/tarjetas, contadores y alertas) sin recargar la página.
 */

'use strict';

// Ruta relativa al endpoint de la API PHP
const API_URL = 'api/clientes.php';

// Referencias a los elementos del DOM que manipularemos
const formulario = document.getElementById('formulario-cliente');
const inputId = document.getElementById('cliente-id');
const inputNombre = document.getElementById('nombre_completo');
const inputTelefono = document.getElementById('telefono');
const inputCorreo = document.getElementById('correo');

const tituloFormulario = document.getElementById('titulo-formulario');
const badgeModo = document.getElementById('badge-modo');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelarEdicion = document.getElementById('btn-cancelar-edicion');
const btnLimpiar = document.getElementById('btn-limpiar');

const inputBuscador = document.getElementById('buscador');
const btnLimpiarBusqueda = document.getElementById('btn-limpiar-busqueda');
const cuerpoTabla = document.getElementById('cuerpo-tabla');
const tablaContenedor = document.getElementById('tabla-contenedor');
const estadoCarga = document.getElementById('estado-carga');
const estadoVacio = document.getElementById('estado-vacio');
const textoEstadoVacio = document.getElementById('texto-estado-vacio');
const subtituloListado = document.getElementById('subtitulo-listado');
const contadorTotal = document.getElementById('contador-total');

const alertaGlobal = document.getElementById('alerta-global');
const alertaIcono = document.getElementById('alerta-icono');
const alertaMensaje = document.getElementById('alerta-mensaje');
const btnCerrarAlerta = document.getElementById('btn-cerrar-alerta');

const modalEliminar = document.getElementById('modal-eliminar');
const modalNombreCliente = document.getElementById('modal-nombre-cliente');
const modalCorreoCliente = document.getElementById('modal-correo-cliente');
const btnModalCancelar = document.getElementById('btn-modal-cancelar');
const btnModalConfirmar = document.getElementById('btn-modal-confirmar');

// Estado en memoria de la aplicación
let listaClientes = [];
let idPendienteEliminar = null;
let temporizadorBusqueda = null;
let temporizadorAlerta = null;

// ============================================================================
// Inicialización cuando el HTML termina de cargarse
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
    cargarClientes();
    registrarEventos();
});

/**
 * Conecta todos los eventos de botones, formularios e inputs.
 */
function registrarEventos() {
    formulario.addEventListener('submit', manejarEnvioFormulario);
    btnCancelarEdicion.addEventListener('click', salirModoEdicion);
    btnLimpiar.addEventListener('click', () => {
        limpiarFormulario();
        limpiarErroresCampos();
    });

    // Validación suave mientras el usuario corrige un campo que tenía error
    [inputNombre, inputTelefono, inputCorreo].forEach((campo) => {
        campo.addEventListener('input', () => {
            limpiarErrorCampo(campo.id);
        });
    });

    // Búsqueda con pequeño retraso (debounce) para no saturar al servidor en cada tecla
    inputBuscador.addEventListener('input', () => {
        const termino = inputBuscador.value.trim();
        btnLimpiarBusqueda.classList.toggle('oculto', termino === '');

        clearTimeout(temporizadorBusqueda);
        temporizadorBusqueda = setTimeout(() => {
            cargarClientes(termino);
        }, 250);
    });

    btnLimpiarBusqueda.addEventListener('click', () => {
        inputBuscador.value = '';
        btnLimpiarBusqueda.classList.add('oculto');
        cargarClientes('');
        inputBuscador.focus();
    });

    btnCerrarAlerta.addEventListener('click', ocultarAlerta);

    // Eventos del modal de confirmación para eliminar
    btnModalCancelar.addEventListener('click', cerrarModalEliminar);
    btnModalConfirmar.addEventListener('click', confirmarEliminacion);

    // Cerrar el modal si el usuario hace clic en el fondo oscuro
    modalEliminar.addEventListener('click', (evento) => {
        if (evento.target === modalEliminar) {
            cerrarModalEliminar();
        }
    });

    // Cerrar el modal al presionar la tecla Escape
    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape' && !modalEliminar.classList.contains('oculto')) {
            cerrarModalEliminar();
        }
    });
}

// ============================================================================
// Comunicación con la API (CRUD)
// ============================================================================

/**
 * READ: Obtiene los clientes desde PHP/MySQL, con filtro opcional de búsqueda.
 *
 * @param {string} termino Texto a buscar por nombre, teléfono o correo.
 */
async function cargarClientes(termino = '') {
    mostrarCarga(true);

    try {
        const url = termino !== ''
            ? `${API_URL}?q=${encodeURIComponent(termino)}`
            : API_URL;

        const respuesta = await fetch(url, {
            method: 'GET',
            headers: { Accept: 'application/json' },
        });

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exito) {
            throw new Error(datos.mensaje || 'No se pudieron cargar los clientes.');
        }

        listaClientes = Array.isArray(datos.clientes) ? datos.clientes : [];
        renderizarTabla(listaClientes, termino);
    } catch (error) {
        mostrarAlerta('error', error.message || 'Error de conexión al consultar los clientes.');
        renderizarTabla([], termino);
    } finally {
        mostrarCarga(false);
    }
}

/**
 * CREATE / UPDATE: Valida el formulario y envía la petición POST o PUT al backend.
 *
 * @param {SubmitEvent} evento Evento de envío del formulario.
 */
async function manejarEnvioFormulario(evento) {
    evento.preventDefault();
    ocultarAlerta();

    const datosFormulario = {
        nombre_completo: inputNombre.value.trim(),
        telefono: inputTelefono.value.trim(),
        correo: inputCorreo.value.trim().toLowerCase(),
    };

    // 1. Validación en el frontend antes de llamar al servidor
    const erroresLocales = validarDatosEnFrontend(datosFormulario);
    if (Object.keys(erroresLocales).length > 0) {
        mostrarErroresCampos(erroresLocales);
        mostrarAlerta('error', 'Por favor corrige los campos marcados en rojo.');
        return;
    }

    const idEditando = inputId.value.trim();
    const esEdicion = idEditando !== '';
    const metodo = esEdicion ? 'PUT' : 'POST';

    if (esEdicion) {
        datosFormulario.id = Number(idEditando);
    }

    establecerEstadoGuardando(true, esEdicion);

    try {
        const respuesta = await fetch(API_URL, {
            method: metodo,
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify(datosFormulario),
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.exito) {
            // Si el backend devuelve errores específicos por campo (ej. 400 o 409 correo duplicado)
            if (resultado.errores && typeof resultado.errores === 'object') {
                mostrarErroresCampos(resultado.errores);
            }
            mostrarAlerta('error', resultado.mensaje || 'No fue posible guardar el cliente.');
            return;
        }

        // Operación exitosa (201 Created o 200 OK)
        mostrarAlerta('exito', resultado.mensaje);
        salirModoEdicion();
        await cargarClientes(inputBuscador.value.trim());
    } catch (error) {
        mostrarAlerta('error', 'No se pudo conectar con el servidor. Verifica que Apache y MySQL estén activos.');
    } finally {
        establecerEstadoGuardando(false, inputId.value.trim() !== '');
    }
}

/**
 * DELETE: Ejecuta la eliminación del cliente confirmado en el modal.
 */
async function confirmarEliminacion() {
    if (!idPendienteEliminar) {
        return;
    }

    btnModalConfirmar.disabled = true;
    btnModalConfirmar.textContent = 'Eliminando...';

    try {
        const respuesta = await fetch(API_URL, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify({ id: idPendienteEliminar }),
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok || !resultado.exito) {
            mostrarAlerta('error', resultado.mensaje || 'No se pudo eliminar el cliente.');
            cerrarModalEliminar();
            return;
        }

        // Si el cliente eliminado estaba cargado en el formulario de edición, reiniciamos el formulario
        if (Number(inputId.value) === idPendienteEliminar) {
            salirModoEdicion();
        }

        cerrarModalEliminar();
        mostrarAlerta('exito', resultado.mensaje);
        await cargarClientes(inputBuscador.value.trim());
    } catch (error) {
        cerrarModalEliminar();
        mostrarAlerta('error', 'Error de red al intentar eliminar el cliente.');
    } finally {
        btnModalConfirmar.disabled = false;
        btnModalConfirmar.textContent = 'Sí, eliminar';
    }
}

// ============================================================================
// Validación en el Frontend
// ============================================================================

/**
 * Valida las reglas de negocio en JavaScript antes de enviar la petición.
 *
 * @param {{nombre_completo: string, telefono: string, correo: string}} datos
 * @returns {Object.<string, string>} Objeto con mensajes de error por campo.
 */
function validarDatosEnFrontend(datos) {
    const errores = {};

    // Nombre completo: obligatorio, 3 a 100 caracteres
    if (datos.nombre_completo === '') {
        errores.nombre_completo = 'El nombre completo es obligatorio.';
    } else if (datos.nombre_completo.length < 3 || datos.nombre_completo.length > 100) {
        errores.nombre_completo = 'El nombre debe tener entre 3 y 100 caracteres.';
    }

    // Teléfono: obligatorio, solo dígitos, entre 7 y 15
    if (datos.telefono === '') {
        errores.telefono = 'El teléfono es obligatorio.';
    } else if (!/^\d{7,15}$/.test(datos.telefono)) {
        errores.telefono = 'El teléfono debe contener solo dígitos (entre 7 y 15 números).';
    }

    // Correo electrónico: obligatorio y con formato válido
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (datos.correo === '') {
        errores.correo = 'El correo electrónico es obligatorio.';
    } else if (datos.correo.length > 150 || !regexCorreo.test(datos.correo)) {
        errores.correo = 'Ingresa un correo electrónico válido (ejemplo@dominio.com).';
    }

    return errores;
}

/**
 * Muestra los mensajes de error debajo de cada campo correspondiente.
 *
 * @param {Object.<string, string>} errores
 */
function mostrarErroresCampos(errores) {
    limpiarErroresCampos();

    Object.entries(errores).forEach(([campo, mensaje]) => {
        const input = document.getElementById(campo);
        const spanError = document.getElementById(`error-${campo}`);

        if (input) {
            input.classList.add('input-invalido');
        }
        if (spanError) {
            spanError.textContent = mensaje;
        }
    });
}

function limpiarErrorCampo(nombreCampo) {
    const input = document.getElementById(nombreCampo);
    const spanError = document.getElementById(`error-${nombreCampo}`);

    if (input) {
        input.classList.remove('input-invalido');
    }
    if (spanError) {
        spanError.textContent = '';
    }
}

function limpiarErroresCampos() {
    ['nombre_completo', 'telefono', 'correo'].forEach(limpiarErrorCampo);
}

// ============================================================================
// Renderizado de la interfaz y actualización del DOM
// ============================================================================

/**
 * Dibuja las filas de la tabla usando createElement y textContent para evitar XSS.
 *
 * @param {Array} clientes Lista de clientes recibida desde la API.
 * @param {string} termino Término de búsqueda actual.
 */
function renderizarTabla(clientes, termino = '') {
    cuerpoTabla.innerHTML = '';

    // Actualizar contador y subtítulo
    contadorTotal.textContent = String(clientes.length);
    if (termino !== '') {
        subtituloListado.textContent = `Resultados para "${termino}": ${clientes.length} cliente(s).`;
    } else {
        subtituloListado.textContent = `Mostrando ${clientes.length} cliente(s) registrado(s).`;
    }

    if (clientes.length === 0) {
        tablaContenedor.classList.add('oculto');
        estadoVacio.classList.remove('oculto');
        textoEstadoVacio.textContent = termino !== ''
            ? `No se encontraron clientes que coincidan con "${termino}".`
            : 'Aún no hay clientes registrados. ¡Agrega el primero usando el formulario!';
        return;
    }

    estadoVacio.classList.add('oculto');
    tablaContenedor.classList.remove('oculto');

    clientes.forEach((cliente) => {
        const fila = document.createElement('tr');

        // Celda ID
        const tdId = document.createElement('td');
        tdId.className = 'celda-id';
        tdId.dataset.label = 'ID';
        tdId.textContent = `#${cliente.id}`;

        // Celda Nombre
        const tdNombre = document.createElement('td');
        tdNombre.className = 'celda-nombre';
        tdNombre.dataset.label = 'Nombre';
        tdNombre.textContent = cliente.nombre_completo;

        // Celda Teléfono
        const tdTelefono = document.createElement('td');
        tdTelefono.dataset.label = 'Teléfono';
        tdTelefono.textContent = cliente.telefono;

        // Celda Correo
        const tdCorreo = document.createElement('td');
        tdCorreo.dataset.label = 'Correo';
        tdCorreo.textContent = cliente.correo;

        // Celda Fecha de registro formateada
        const tdFecha = document.createElement('td');
        tdFecha.dataset.label = 'Registro';
        tdFecha.textContent = formatearFecha(cliente.fecha_registro);

        // Celda Acciones (Editar / Eliminar)
        const tdAcciones = document.createElement('td');
        tdAcciones.dataset.label = 'Acciones';

        const grupoBotones = document.createElement('div');
        grupoBotones.className = 'grupo-acciones-tabla';

        const btnEditar = document.createElement('button');
        btnEditar.type = 'button';
        btnEditar.className = 'btn btn-editar';
        btnEditar.textContent = 'Editar';
        btnEditar.addEventListener('click', () => activarModoEdicion(cliente));

        const btnEliminar = document.createElement('button');
        btnEliminar.type = 'button';
        btnEliminar.className = 'btn btn-eliminar';
        btnEliminar.textContent = 'Eliminar';
        btnEliminar.addEventListener('click', () => abrirModalEliminar(cliente));

        grupoBotones.appendChild(btnEditar);
        grupoBotones.appendChild(btnEliminar);
        tdAcciones.appendChild(grupoBotones);

        fila.appendChild(tdId);
        fila.appendChild(tdNombre);
        fila.appendChild(tdTelefono);
        fila.appendChild(tdCorreo);
        fila.appendChild(tdFecha);
        fila.appendChild(tdAcciones);

        cuerpoTabla.appendChild(fila);
    });
}

/**
 * Carga los datos de un cliente en el formulario para editarlo.
 *
 * @param {Object} cliente Objeto cliente seleccionado.
 */
function activarModoEdicion(cliente) {
    limpiarErroresCampos();
    ocultarAlerta();

    inputId.value = String(cliente.id);
    inputNombre.value = cliente.nombre_completo;
    inputTelefono.value = cliente.telefono;
    inputCorreo.value = cliente.correo;

    tituloFormulario.textContent = 'Editar cliente';
    badgeModo.classList.remove('oculto');
    btnGuardar.textContent = 'Actualizar cliente';
    btnCancelarEdicion.classList.remove('oculto');

    // En móvil, desplazamos suavemente hacia el formulario para que el usuario lo vea
    formulario.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    inputNombre.focus();
}

/**
 * Restaura el formulario al modo normal de registro.
 */
function salirModoEdicion() {
    limpiarFormulario();
    limpiarErroresCampos();

    inputId.value = '';
    tituloFormulario.textContent = 'Registrar nuevo cliente';
    badgeModo.classList.add('oculto');
    btnGuardar.textContent = 'Registrar cliente';
    btnCancelarEdicion.classList.add('oculto');
}

function limpiarFormulario() {
    formulario.reset();
    if (inputId.value !== '') {
        // Si estaba editando, el botón "Limpiar" vacía los inputs sin perder el modo edición
        inputNombre.value = '';
        inputTelefono.value = '';
        inputCorreo.value = '';
    }
}

function abrirModalEliminar(cliente) {
    idPendienteEliminar = Number(cliente.id);
    modalNombreCliente.textContent = cliente.nombre_completo;
    modalCorreoCliente.textContent = cliente.correo;
    modalEliminar.classList.remove('oculto');
    btnModalCancelar.focus();
}

function cerrarModalEliminar() {
    idPendienteEliminar = null;
    modalEliminar.classList.add('oculto');
}

function mostrarCarga(visible) {
    estadoCarga.classList.toggle('oculto', !visible);
    if (visible) {
        estadoVacio.classList.add('oculto');
    }
}

function establecerEstadoGuardando(guardando, esEdicion) {
    btnGuardar.disabled = guardando;
    if (guardando) {
        btnGuardar.textContent = esEdicion ? 'Actualizando...' : 'Guardando...';
    } else {
        btnGuardar.textContent = esEdicion ? 'Actualizar cliente' : 'Registrar cliente';
    }
}

/**
 * Muestra el banner superior con un mensaje de éxito o error.
 *
 * @param {'exito'|'error'} tipo Tipo de alerta.
 * @param {string} mensaje Texto a mostrar al usuario.
 */
function mostrarAlerta(tipo, mensaje) {
    clearTimeout(temporizadorAlerta);

    alertaGlobal.classList.remove('oculto', 'alerta-exito', 'alerta-error');
    alertaGlobal.classList.add(tipo === 'exito' ? 'alerta-exito' : 'alerta-error');
    alertaIcono.textContent = tipo === 'exito' ? '✓' : '!';
    alertaMensaje.textContent = mensaje;

    // Ocultar automáticamente las alertas de éxito después de 5 segundos
    if (tipo === 'exito') {
        temporizadorAlerta = setTimeout(ocultarAlerta, 5000);
    }
}

function ocultarAlerta() {
    alertaGlobal.classList.add('oculto');
}

/**
 * Convierte la fecha SQL ("2026-11-20 10:20:00") a un formato legible en español.
 *
 * @param {string} fechaSql Fecha devuelta por MySQL.
 * @returns {string}
 */
function formatearFecha(fechaSql) {
    if (!fechaSql) {
        return '-';
    }

    // Reemplazar espacio por 'T' para compatibilidad estándar con Date en todos los navegadores
    const fecha = new Date(fechaSql.replace(' ', 'T'));
    if (Number.isNaN(fecha.getTime())) {
        return fechaSql;
    }

    return fecha.toLocaleDateString('es-CO', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
}
