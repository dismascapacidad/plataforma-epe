/**
 * escritura-directa.js
 * Escritura directa con el teclado, compartida por Barrido y Comunicación con
 * seguimiento de cabeza: mientras se usa el tablero, Retroceso borra la última
 * letra y Supr limpia todo, sin pasar por el método de selección. Por eso esas
 * dos teclas no se pueden asignar a otra función (ver validarTecla en
 * barrido/eventos.js y validarTeclaRecentrar en comunicacion-cabeza/config.js).
 *
 * Módulo puro: solo mira el evento que le pasan.
 */
import { normalizarTecla } from '../comunicacion-cabeza/config.js';

/** @type {Record<string, 'borrar'|'limpiar'>} */
const TECLAS_DIRECTAS = { backspace: 'borrar', delete: 'limpiar' };

/**
 * Si la tecla es una de las de escritura directa, qué acción hace. Con
 * cualquier modificador (Ctrl, Alt, Mayús, Meta) no cuenta: esas combinaciones
 * son del navegador o del sistema.
 * @param {{key:string, ctrlKey?:boolean, altKey?:boolean, shiftKey?:boolean, metaKey?:boolean}} ev
 * @returns {'borrar'|'limpiar'|null}
 */
export function accionDeTeclaDirecta(ev) {
  if (ev.ctrlKey || ev.altKey || ev.shiftKey || ev.metaKey) return null;
  return TECLAS_DIRECTAS[normalizarTecla(ev.key)] ?? null;
}

/**
 * ¿El foco está en un campo donde Retroceso y Supr tienen su uso normal?
 * @param {EventTarget|null|undefined} nodo
 */
export function esCampoDeTexto(nodo) {
  const n = /** @type {Element|null|undefined} */ (nodo);
  return !!n?.closest?.('input, textarea, select, [contenteditable="true"]');
}
