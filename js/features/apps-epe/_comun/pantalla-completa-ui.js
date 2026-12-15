/**
 * pantalla-completa-ui.js
 * Conecta la pantalla completa con la página: cualquier botón con el atributo
 * `data-pantalla-completa` entra y sale, y Alt + Enter hace lo mismo.
 *
 * - Los clics se atienden por delegación en el documento, y un observador
 *   avisa cuando aparece un botón nuevo (Dinero arma su cabecera con script).
 * - El botón arranca oculto (`hidden`) y se muestra solo si hay soporte.
 * - Responde al clic y no al apoyar el dedo: el navegador solo cuenta como
 *   gesto el toque ya completo, no el `pointerdown` de un dedo.
 * - Los textos de estado se escriben con textContent.
 *
 * Se carga con <script type="module"> y se inicia solo.
 */
import {
  alternar,
  esAtajo,
  estaEnPantallaCompleta,
  etiqueta,
  haySoporte,
  mensajeError,
} from './pantalla-completa.js';

const SELECTOR = '[data-pantalla-completa]';
const AVISO_MS = 4000;

/** @type {HTMLElement|null} */
let avisoEl = null;
/** @type {ReturnType<typeof setTimeout>|undefined} */
let avisoTimer;

/** @param {Document} doc */
function sincronizar(doc) {
  const activa = estaEnPantallaCompleta(doc);
  const hay = haySoporte(doc);
  doc.querySelectorAll(SELECTOR).forEach((b) => {
    const boton = /** @type {HTMLElement} */ (b);
    boton.hidden = !hay;
    boton.classList.toggle('is-activo', activa);
    boton.title = etiqueta(activa);
    const texto = boton.querySelector('.epe-pc-texto');
    if (texto && texto.textContent !== etiqueta(activa)) texto.textContent = etiqueta(activa);
  });
}

/**
 * @param {Document} doc
 * @param {string} mensaje
 */
function avisar(doc, mensaje) {
  if (!avisoEl) {
    avisoEl = doc.createElement('div');
    avisoEl.className = 'epe-pc-aviso';
    avisoEl.setAttribute('role', 'status');
    avisoEl.setAttribute('aria-live', 'polite');
    doc.body.appendChild(avisoEl);
  }
  avisoEl.textContent = mensaje;
  avisoEl.classList.add('is-visible');
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => avisoEl?.classList.remove('is-visible'), AVISO_MS);
}

/** @param {Document} doc */
function cambiar(doc) {
  alternar(doc).catch((err) => avisar(doc, mensajeError(err)));
}

/**
 * ¿Este nodo recién agregado es un botón de pantalla completa o lo contiene?
 * @param {Node} nodo
 */
function traeBoton(nodo) {
  if (nodo.nodeType !== 1) return false;
  const e = /** @type {Element} */ (nodo);
  return e.matches(SELECTOR) || e.querySelector(SELECTOR) !== null;
}

/** @param {Document} doc */
export function iniciar(doc) {
  sincronizar(doc);

  doc.addEventListener('click', (ev) => {
    const destino = /** @type {Element|null} */ (ev.target);
    if (destino?.closest?.(SELECTOR)) cambiar(doc);
  });

  ['fullscreenchange', 'webkitfullscreenchange'].forEach((nombre) =>
    doc.addEventListener(nombre, () => sincronizar(doc)),
  );
  ['fullscreenerror', 'webkitfullscreenerror'].forEach((nombre) =>
    doc.addEventListener(nombre, () => avisar(doc, mensajeError(null))),
  );

  // En captura y antes que las apps: Alt + Enter no llega como un Enter común.
  window.addEventListener(
    'keydown',
    (ev) => {
      if (!esAtajo(ev) || !haySoporte(doc)) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      cambiar(doc);
    },
    true,
  );

  // Botones que aparecen después de cargar la página.
  new MutationObserver((cambios) => {
    if (cambios.some((c) => Array.from(c.addedNodes).some(traeBoton))) sincronizar(doc);
  }).observe(doc.body, { childList: true, subtree: true });
}

if (typeof document !== 'undefined') iniciar(document);
