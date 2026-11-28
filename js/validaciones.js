/* ============================================================
   Belleza CRM - Validaciones de frontend (JavaScript)
   Valida los campos del formulario antes de enviar al backend.
   ============================================================ */

'use strict';

/**
 * Valida los campos del formulario de cliente.
 * Devuelve un objeto con:
 *   - valido: boolean
 *   - errores: array de mensajes
 *   - porCampo: objeto con mensaje de error por cada campo (clave = id del input)
 */
export function validarCliente(datos) {
  const errores = [];
  const porCampo = {
    nombre: '',
    telefono: '',
    correo: ''
  };

  // Nombre: obligatorio, 3 a 100 caracteres
  const nombre = String(datos.nombre_completo || '').trim();
  if (nombre.length === 0) {
    porCampo.nombre = 'El nombre es obligatorio.';
    errores.push('El nombre es obligatorio.');
  } else if (nombre.length < 3 || nombre.length > 100) {
    porCampo.nombre = 'El nombre debe tener entre 3 y 100 caracteres.';
    errores.push(porCampo.nombre);
  }

  // Teléfono: obligatorio, solo dígitos, entre 7 y 15
  const telefono = String(datos.telefono || '').trim();
  if (telefono.length === 0) {
    porCampo.telefono = 'El teléfono es obligatorio.';
    errores.push('El teléfono es obligatorio.');
  } else if (!/^\d{7,15}$/.test(telefono)) {
    porCampo.telefono = 'El teléfono debe tener solo dígitos (7 a 15).';
    errores.push(porCampo.telefono);
  }

  // Correo: obligatorio, formato válido
  const correo = String(datos.correo || '').trim();
  if (correo.length === 0) {
    porCampo.correo = 'El correo electrónico es obligatorio.';
    errores.push('El correo electrónico es obligatorio.');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    porCampo.correo = 'Ingresa un correo electrónico válido.';
    errores.push(porCampo.correo);
  }

  return {
    valido: errores.length === 0,
    errores,
    porCampo
  };
}

/**
 * Limpia los mensajes de error de todos los campos del formulario.
 */
export function limpiarErrores() {
  ['nombre', 'telefono', 'correo'].forEach((campo) => {
    const input = document.getElementById(campo);
    const error = document.getElementById(`error-${campo}`);
    if (input) input.classList.remove('invalido');
    if (error) error.textContent = '';
  });
}

/**
 * Muestra los mensajes de error junto a cada campo.
 * @param {object} porCampo - objeto {nombre: '', telefono: '', correo: ''}
 */
export function mostrarErrores(porCampo) {
  Object.entries(porCampo).forEach(([campo, mensaje]) => {
    const input = document.getElementById(campo);
    const error = document.getElementById(`error-${campo}`);
    if (input) {
      if (mensaje) {
        input.classList.add('invalido');
      } else {
        input.classList.remove('invalido');
      }
    }
    if (error) error.textContent = mensaje;
  });
}
