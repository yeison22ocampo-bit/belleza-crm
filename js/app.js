/* ============================================================
   Belleza CRM - Lógica de la aplicación (JavaScript)
   Recorrido de cada operación CRUD:
   usuario -> JS -> fetch al backend (API JSON) -> SQL -> respuesta -> pantalla
   ============================================================ */

'use strict';

import { validarCliente, limpiarErrores, mostrarErrores } from './validaciones.js';

// ----- Constantes y selectores -----
const API_URL = 'api/clientes.php';

const areaMensajes = document.getElementById('area-mensajes');
const contenedorClientes = document.getElementById('contenedorClientes');
const textoVacio = document.getElementById('textoVacio');

const formularioSeccion = document.getElementById('formulario-seccion');
const listaSeccion = document.getElementById('lista-seccion');
const tituloFormulario = document.getElementById('titulo-formulario');
const formCliente = document.getElementById('formCliente');
const clienteId = document.getElementById('clienteId');

const btnAbrirFormulario = document.getElementById('btnAbrirFormulario');
const btnCancelar = document.getElementById('btnCancelar');

const inputBuscar = document.getElementById('buscar');

// ----- Estado -----
let modoEdicion = false;

/* ---------- Utilidades ---------- */

/**
 * Muestra un mensaje temporal (éxito o error) en la parte superior.
 */
function mostrarMensaje(texto, tipo = 'exito') {
  areaMensajes.innerHTML = '';
  const div = document.createElement('div');
  div.className = `mensaje ${tipo}`;
  div.textContent = texto;
  areaMensajes.appendChild(div);

  setTimeout(() => {
    div.style.opacity = '0';
    setTimeout(() => { areaMensajes.innerHTML = ''; }, 300);
  }, 4000);
}

/**
 * Muestra u oculta el formulario según el modo.
 */
function alternarFormulario(mostrar, edicion = false) {
  modoEdicion = edicion;
  if (mostrar) {
    formularioSeccion.classList.remove('formulario-oculto');
    listaSeccion.classList.add('oculto');
    tituloFormulario.textContent = edicion ? 'Editar cliente' : 'Registrar cliente';
    btnAbrirFormulario.textContent = edicion ? 'Volver a la lista' : 'Nuevo cliente';
    if (!edicion) {
      formCliente.reset();
      clienteId.value = '';
      limpiarErrores();
    }
  } else {
    formularioSeccion.classList.add('formulario-oculto');
    listaSeccion.classList.remove('oculto');
    btnAbrirFormulario.textContent = 'Nuevo cliente';
    formCliente.reset();
    clienteId.value = '';
    limpiarErrores();
    cargarClientes();
  }
}

/* ---------- CRUD ---------- */

/**
 * READ: obtiene la lista de clientes desde el backend y la pinta en pantalla.
 * usuario -> JS (fetch GET) -> backend (SELECT) -> JSON -> pantalla
 */
async function cargarClientes() {
  const buscar = inputBuscar ? inputBuscar.value.trim() : '';
  const url = buscar
    ? `${API_URL}?buscar=${encodeURIComponent(buscar)}`
    : API_URL;

  try {
    const respuesta = await fetch(url);
    const datos = await respuesta.json();

    if (!datos.exito) {
      mostrarMensaje(datos.mensaje || 'No se pudo cargar la lista.', 'error');
      return;
    }

    renderizarClientes(datos.datos || []);
  } catch (error) {
    console.error(error);
    mostrarMensaje('Error de conexión con el servidor.', 'error');
  }
}

/**
 * Pinta la lista de clientes: tabla en desktop, tarjetas en móvil.
 */
function renderizarClientes(clientes) {
  contenedorClientes.innerHTML = '';
  textoVacio.classList.add('oculto');

  if (!clientes || clientes.length === 0) {
    textoVacio.classList.remove('oculto');
    return;
  }

  // Usamos tabla en desktop y tarjetas en móvil (CSS se encarga del cambio visual)
  const tabla = document.createElement('table');
  tabla.className = 'tabla-clientes';
  tabla.setAttribute('role', 'grid');
  tabla.setAttribute('aria-label', 'Lista de clientes');

  const thead = document.createElement('thead');
  thead.innerHTML = `
    <tr>
      <th scope="col">Nombre</th>
      <th scope="col">Teléfono</th>
      <th scope="col">Correo</th>
      <th scope="col">Fecha registro</th>
      <th scope="col">Acciones</th>
    </tr>
  `;
  tabla.appendChild(thead);

  const tbody = document.createElement('tbody');

  clientes.forEach((c) => {
    const tr = document.createElement('tr');

    const fecha = new Date(c.fecha_registro).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    tr.innerHTML = `
      <td data-label="Nombre">${escapeHtml(c.nombre_completo)}</td>
      <td data-label="Teléfono">${escapeHtml(c.telefono)}</td>
      <td data-label="Correo">${escapeHtml(c.correo)}</td>
      <td data-label="Fecha registro">${escapeHtml(fecha)}</td>
      <td data-label="Acciones">
        <div class="acciones-tabla">
          <button class="btn-editar" data-id="${c.id}" aria-label="Editar ${escapeHtml(c.nombre_completo)}">Editar</button>
          <button class="btn-eliminar" data-id="${c.id}" aria-label="Eliminar ${escapeHtml(c.nombre_completo)}">Eliminar</button>
        </div>
      </td>
    `;

    // Botones de acción dentro de la fila
    const btnEditar = tr.querySelector('.btn-editar');
    const btnEliminar = tr.querySelector('.btn-eliminar');

    btnEditar.addEventListener('click', () => cargarClienteParaEdicion(c));
    btnEliminar.addEventListener('click', () => eliminarCliente(c.id, c.nombre_completo));

    tbody.appendChild(tr);
  });

  tabla.appendChild(tbody);
  contenedorClientes.appendChild(tabla);
}

/**
 * CREATE: envía los datos al backend para crear un cliente.
 * usuario -> JS (fetch POST) -> backend (INSERT con PDO preparado) -> JSON -> pantalla
 */
async function crearCliente(datos) {
  try {
    const respuesta = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (resultado.exito) {
      mostrarMensaje(resultado.mensaje || 'Cliente registrado.');
      alternarFormulario(false);
      return true;
    }

    // Errores de validación del backend (400) o duplicado (409)
    if (resultado.errores) {
      mostrarErrores(resultado.errores.porCampo || {});
      if (resultado.errores.length) {
        mostrarMensaje(resultado.errores[0], 'error');
      }
      return false;
    }

    mostrarMensaje(resultado.mensaje || 'Error al registrar.', 'error');
    return false;
  } catch (error) {
    console.error(error);
    mostrarMensaje('Error de conexión al crear el cliente.', 'error');
    return false;
  }
}

/**
 * UPDATE: envía los datos al backend para actualizar un cliente existente.
 * usuario -> JS (fetch PUT) -> backend (UPDATE con PDO preparado) -> JSON -> pantalla
 */
async function actualizarCliente(id, datos) {
  try {
    const respuesta = await fetch(`${API_URL}?id=${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (resultado.exito) {
      mostrarMensaje(resultado.mensaje || 'Cliente actualizado.');
      alternarFormulario(false);
      return true;
    }

    if (resultado.errores) {
      mostrarErrores(resultado.errores.porCampo || {});
      if (resultado.errores.length) {
        mostrarMensaje(resultado.errores[0], 'error');
      }
      return false;
    }

    mostrarMensaje(resultado.mensaje || 'Error al actualizar.', 'error');
    return false;
  } catch (error) {
    console.error(error);
    mostrarMensaje('Error de conexión al actualizar el cliente.', 'error');
    return false;
  }
}

/**
 * DELETE: elimina un cliente tras confirmación.
 * usuario -> confirm() -> JS (fetch DELETE) -> backend (DELETE) -> JSON -> pantalla
 */
async function eliminarCliente(id, nombre) {
  if (!confirm(`¿Estás seguro de eliminar a "${nombre}"? Esta acción no se puede deshacer.`)) {
    return;
  }

  try {
    const respuesta = await fetch(`${API_URL}?id=${id}`, {
      method: 'DELETE'
    });

    const resultado = await respuesta.json();

    if (resultado.exito) {
      mostrarMensaje(resultado.mensaje || 'Cliente eliminado.');
      cargarClientes();
    } else {
      mostrarMensaje(resultado.mensaje || 'No se pudo eliminar.', 'error');
    }
  } catch (error) {
    console.error(error);
    mostrarMensaje('Error de conexión al eliminar el cliente.', 'error');
  }
}

/* ---------- Interacción con el formulario ---------- */

/**
 * Carga los datos de un cliente en el formulario para editarlo.
 */
function cargarClienteParaEdicion(cliente) {
  clienteId.value = cliente.id;
  document.getElementById('nombre').value = cliente.nombre_completo;
  document.getElementById('telefono').value = cliente.telefono;
  document.getElementById('correo').value = cliente.correo;

  alternarFormulario(true, true);
  document.getElementById('nombre').focus();
}

/* ---------- Escucha de eventos ---------- */

document.addEventListener('DOMContentLoaded', () => {
  // Cargar lista al iniciar
  cargarClientes();

  // Abrir / cerrar formulario
  btnAbrirFormulario.addEventListener('click', () => {
    if (modoEdicion || formularioSeccion.classList.contains('formulario-oculto')) {
      alternarFormulario(true, false);
    } else {
      alternarFormulario(false);
    }
  });

  btnCancelar.addEventListener('click', () => alternarFormulario(false));

  // Búsqueda en tiempo real (al soltar tecla)
  if (inputBuscar) {
    inputBuscar.addEventListener('input', () => {
      clearTimeout(window.temporizadorBusqueda);
      window.temporizadorBusqueda = setTimeout(() => {
        cargarClientes();
      }, 400);
    });
  }

  // Envío del formulario (CREATE o UPDATE)
  formCliente.addEventListener('submit', async (e) => {
    e.preventDefault();
    limpiarErrores();

    const datos = {
      nombre_completo: document.getElementById('nombre').value.trim(),
      telefono: document.getElementById('telefono').value.trim(),
      correo: document.getElementById('correo').value.trim()
    };

    // Validación frontend
    const validacion = validarCliente(datos);
    if (!validacion.valido) {
      mostrarErrores(validacion.porCampo);
      mostrarMensaje('Corrige los errores en los campos resaltados.', 'error');
      return;
    }

    const btnGuardar = document.getElementById('btnGuardar');
    const textoOriginal = btnGuardar.textContent;
    btnGuardar.disabled = true;
    btnGuardar.textContent = 'Guardando...';

    try {
      if (modoEdicion && clienteId.value) {
        await actualizarCliente(clienteId.value, datos);
      } else {
        await crearCliente(datos);
      }
    } finally {
      btnGuardar.disabled = false;
      btnGuardar.textContent = textoOriginal;
    }
  });

  // Año dinámico en el footer
  const anio = document.getElementById('anio');
  if (anio) anio.textContent = new Date().getFullYear();
});

/**
 * Escapa HTML para evitar XSS al insertar datos del backend en el DOM.
 */
function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}
