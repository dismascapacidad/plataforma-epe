/**
 * pantalla-completa.js
 * Lógica de la pantalla completa, sin tocar el DOM de la página: qué soporte
 * hay, entrar, salir, alternar, el atajo de teclado y los textos. El botón y
 * los eventos están en pantalla-completa-ui.js.
 *
 * Notas del navegador que condicionan el diseño:
 *   - Pedir pantalla completa exige un gesto de la persona (clic, toque o
 *     tecla). Por eso no se puede entrar sola ni recordarla entre páginas.
 *   - iPhone no la ofrece para una página (sí iPad y Android): si no hay
 *     soporte, el botón se oculta en lugar de quedar muerto.
 *   - Safari usa el prefijo `webkit` en algunas versiones.
 *
 * Todas las funciones reciben el `document` (o uno de prueba) para poder
 * probarlas sin navegador.
 */

export const ETIQUETA_ENTRAR = 'Pantalla completa';
export const ETIQUETA_SALIR = 'Salir de pantalla completa';

/**
 * Elemento que está en pantalla completa ahora, o null.
 * @param {any} doc
 */
export function elementoEnPantallaCompleta(doc) {
  return doc?.fullscreenElement ?? doc?.webkitFullscreenElement ?? null;
}

/** @param {any} doc */
export function estaEnPantallaCompleta(doc) {
  return elementoEnPantallaCompleta(doc) !== null;
}

/**
 * ¿Puede esta página pasar a pantalla completa? Falso en iPhone y dentro de
 * un marco que no lo permite.
 * @param {any} doc
 */
export function haySoporte(doc) {
  const raiz = doc?.documentElement;
  if (!raiz) return false;
  const sabePedirla =
    typeof raiz.requestFullscreen === 'function' ||
    typeof raiz.webkitRequestFullscreen === 'function';
  const permitida = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled ?? false;
  return sabePedirla && permitida === true;
}

/**
 * Pide pantalla completa para toda la página (así los modales y el widget
 * quedan dentro). Tiene que llamarse desde un gesto de la persona.
 * @param {any} doc
 * @returns {Promise<void>}
 */
export function entrar(doc) {
  const raiz = doc.documentElement;
  try {
    const r = raiz.requestFullscreen
      ? raiz.requestFullscreen({ navigationUI: 'hide' })
      : raiz.webkitRequestFullscreen();
    return Promise.resolve(r);
  } catch (e) {
    return Promise.reject(e);
  }
}

/**
 * @param {any} doc
 * @returns {Promise<void>}
 */
export function salir(doc) {
  try {
    const r = doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen();
    return Promise.resolve(r);
  } catch (e) {
    return Promise.reject(e);
  }
}

/**
 * Entra si no está en pantalla completa y sale si ya está.
 * @param {any} doc
 * @returns {Promise<void>}
 */
export function alternar(doc) {
  return estaEnPantallaCompleta(doc) ? salir(doc) : entrar(doc);
}

/**
 * Texto del botón según el estado.
 * @param {boolean} activa
 */
export function etiqueta(activa) {
  return activa ? ETIQUETA_SALIR : ETIQUETA_ENTRAR;
}

/**
 * Atajo de teclado: Alt + Enter. Con modificador a propósito: las teclas
 * sueltas las usan las apps (piano, teclas asignadas) y los pulsadores que
 * emulan teclado nunca mandan modificadores, así que no se pisan.
 * @param {{key?: string, altKey?: boolean, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, repeat?: boolean}} ev
 */
export function esAtajo(ev) {
  return (
    ev?.key === 'Enter' &&
    ev.altKey === true &&
    !ev.ctrlKey &&
    !ev.metaKey &&
    !ev.shiftKey &&
    !ev.repeat
  );
}

/**
 * Mensaje para la persona cuando el navegador rechaza el pedido.
 * @param {any} err
 */
export function mensajeError(err) {
  if (err?.name === 'NotAllowedError' || err?.name === 'TypeError') {
    return 'El navegador no permitió pasar a pantalla completa. Probá de nuevo con el botón.';
  }
  return 'No se pudo cambiar la pantalla completa en este navegador.';
}
