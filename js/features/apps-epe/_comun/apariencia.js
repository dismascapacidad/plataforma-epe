/**
 * apariencia.js
 * Apariencia del tablero de escritura, compartida por Barrido y Comunicación
 * con seguimiento de cabeza: íconos de borrar y limpiar, tamaño de la letra y
 * modo contraste (con su modal secundario).
 *
 * Qué hace cada cosa:
 * - Tamaño: la letra se mide como fracción del alto de SU casilla y se ajusta
 *   lo justo para que ninguna se recorte (ajuste-letra.js). Cambia la letra,
 *   nunca la casilla.
 * - Contraste: letra del color elegido sobre el fondo de máximo contraste
 *   (contraste.js). Los colores van por variables CSS ya validadas (`#rrggbb`):
 *   nunca se arma texto de estilo con lo que llega de afuera.
 * - Íconos: trazos SVG fijos armados con createElementNS; nada de innerHTML.
 *
 * Las reglas visuales (tamaño de las palabras, colores del contraste) están en
 * css/features/apps-epe/apariencia.css. Solo guarda configuración, nunca texto.
 */
import { NEGRO, evaluarContraste, normalizarColor } from './contraste.js';
import { FRACCION_ALTO, ajustarLetra } from './ajuste-letra.js';
import { NOMBRES_TAMANO_LETRA, TAMANOS_LETRA } from './apariencia-config.js';
import { ID_BORRAR, ID_BORRAR_FINAL, ID_LIMPIAR } from './tablero.js';

// Íconos de las acciones (trazos SVG de 24x24).
const TRAZOS_BORRAR = [
  'M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z',
  'M17.5 9.5l-5 5',
  'M12.5 9.5l5 5',
];
export const ICONOS = {
  [ID_BORRAR]: TRAZOS_BORRAR,
  [ID_BORRAR_FINAL]: TRAZOS_BORRAR,
  [ID_LIMPIAR]: ['M3 6h18', 'M8 6V4h8v2', 'M6 6l1 14h10l1-14', 'M10 10v6', 'M14 10v6'],
};

/**
 * El ícono de una acción, listo para meter en una casilla.
 * @param {string} id id de la celda (ver ICONOS)
 */
export function crearIcono(id) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'epe-icono-tablero');
  svg.setAttribute('aria-hidden', 'true');
  ICONOS[id].forEach((trazo) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', trazo);
    svg.appendChild(path);
  });
  return svg;
}

/**
 * @typedef {{tamanoLetra:string, contraste:boolean, colorLetra:string}} OpcionesApariencia
 * @typedef {{
 *   modal: HTMLElement, abrir: HTMLElement, cerrar: HTMLElement,
 *   tamano: HTMLSelectElement, contraste: HTMLInputElement,
 *   opciones: HTMLElement, color: HTMLInputElement, info: HTMLElement,
 *   previa: HTMLElement|null,
 * }} ElementosApariencia
 */

/**
 * Conecta el modal de tamaño y contraste con el tablero.
 * @param {{
 *   config: OpcionesApariencia,
 *   guardar: () => void,
 *   grilla: HTMLElement,
 *   celdas: () => Map<string, HTMLElement>,
 *   el: ElementosApariencia,
 *   coma: (n:number, d?:number) => string,
 * }} p
 *   `celdas` devuelve las casillas ACTUALES (el tablero se reconstruye).
 */
export function crearApariencia({ config, guardar, grilla, celdas, el, coma }) {
  TAMANOS_LETRA.forEach((t) => {
    const o = document.createElement('option');
    o.value = t;
    o.textContent = NOMBRES_TAMANO_LETRA[t];
    el.tamano.appendChild(o);
  });

  /**
   * Pinta el tamaño y el contraste en un nodo (el tablero o la vista previa).
   * @param {HTMLElement} nodo
   */
  function pintar(nodo) {
    if (config.tamanoLetra === 'auto') nodo.removeAttribute('data-letra');
    else nodo.setAttribute('data-letra', config.tamanoLetra);
    const ev = config.contraste ? evaluarContraste(config.colorLetra) : null;
    if (ev) {
      nodo.setAttribute('data-contraste', 'si');
      nodo.style.setProperty('--ap-letra', ev.letra);
      nodo.style.setProperty('--ap-fondo', ev.fondo);
    } else {
      nodo.removeAttribute('data-contraste');
      nodo.style.removeProperty('--ap-letra');
      nodo.style.removeProperty('--ap-fondo');
    }
    return ev;
  }

  // Medidas de la tinta de cada letra, con la fuente real (en em). Se miden una
  // vez por fuente y letra; si la fuente web todavía no cargó, se vuelven a
  // medir cuando termina (ver document.fonts.ready más abajo).
  const medidas = new Map();
  let lienzo = null;

  /** @param {string} fuente valor de `font` (peso, tamaño y familia) */
  function medir(fuente, letra) {
    const clave = `${fuente}|${letra}`;
    const guardada = medidas.get(clave);
    if (guardada) return guardada;
    lienzo = lienzo || document.createElement('canvas').getContext('2d');
    if (!lienzo) return null;
    lienzo.font = fuente;
    const t = lienzo.measureText(letra);
    const base = lienzo.measureText('H');
    const E = 100; // se mide a 100 px y se pasa a em
    const m = {
      glifo: {
        izq: t.actualBoundingBoxLeft / E,
        der: t.actualBoundingBoxRight / E,
        asc: t.actualBoundingBoxAscent / E,
        desc: t.actualBoundingBoxDescent / E,
        adv: t.width / E,
      },
      capEm: base.actualBoundingBoxAscent / E,
      linea: {
        asc: (base.fontBoundingBoxAscent ?? 0) / E,
        desc: (base.fontBoundingBoxDescent ?? 0) / E,
      },
    };
    medidas.set(clave, m);
    return m;
  }

  /**
   * Tamaño de las letras como fracción del alto de su casilla, ajustado para
   * que ninguna se recorte. Con tamaño «Automático» no hace nada (lo resuelve
   * el CSS). Se llama al cambiar el tamaño y cada vez que cambian las casillas.
   */
  function ajustarLetras() {
    const fraccion = FRACCION_ALTO[config.tamanoLetra];
    celdas().forEach((d) => {
      if (d.dataset.tipo !== 'letra') return;
      const span = /** @type {HTMLElement|null} */ (d.firstElementChild);
      if (!span) return;
      span.style.fontSize = '';
      span.style.transform = '';
      if (!fraccion) return;
      const familia = getComputedStyle(span).fontFamily;
      const m = medir(`700 100px ${familia}`, span.textContent || '');
      // La fracción se mide contra la casilla entera; el ajuste anti-recorte, contra lo libre dentro del borde.
      const ancho = d.offsetWidth;
      const alto = d.offsetHeight;
      if (!m || !m.capEm || !ancho || !alto) return;
      const r = ajustarLetra({
        anchoUtil: d.clientWidth,
        altoUtil: d.clientHeight,
        ancho,
        alto,
        fraccion,
        capEm: m.capEm,
        glifo: m.glifo,
        linea: m.linea,
      });
      span.style.fontSize = `${r.tamano}px`;
      if (r.escala < 1) {
        span.style.transform = `translate(${r.dx}px, ${r.dy}px) scale(${r.escala})`;
      }
    });
  }
  document.fonts?.ready.then(() => {
    medidas.clear();
    ajustarLetras();
  });

  /** Pinta tablero y vista previa, ajusta las letras y actualiza el texto del modal. */
  function aplicar() {
    const ev = pintar(grilla);
    ajustarLetras();
    if (el.previa) pintar(el.previa);
    el.opciones.hidden = !config.contraste;
    if (!ev) {
      el.info.textContent = 'Sin modo contraste se usan los colores de la plataforma.';
      return;
    }
    const fondo = ev.fondo === NEGRO ? 'negro' : 'blanco';
    const nivel =
      ev.nivel === 'AAA'
        ? 'cumple AAA (lectura muy cómoda)'
        : 'cumple AA; con un color más claro o más oscuro llega a AAA';
    el.info.textContent = `Fondo ${fondo}. Contraste ${coma(ev.razon)}:1, ${nivel}.`;
  }

  /** Pone en los controles del modal lo que hay en la configuración. */
  function mostrarConfig() {
    el.tamano.value = config.tamanoLetra;
    el.contraste.checked = config.contraste;
    el.color.value = config.colorLetra;
  }

  function abrir() {
    el.modal.hidden = false;
    el.tamano.focus();
  }
  function cerrar() {
    el.modal.hidden = true;
  }
  el.abrir.addEventListener('click', abrir);
  el.cerrar.addEventListener('click', cerrar);
  el.tamano.addEventListener('change', () => {
    if (!TAMANOS_LETRA.includes(el.tamano.value)) return;
    config.tamanoLetra = el.tamano.value;
    guardar();
    aplicar();
  });
  el.contraste.addEventListener('change', () => {
    config.contraste = el.contraste.checked;
    guardar();
    aplicar();
  });
  el.color.addEventListener('input', () => {
    const c = normalizarColor(el.color.value);
    if (!c) return;
    config.colorLetra = c;
    guardar();
    aplicar();
  });

  return { aplicar, ajustarLetras, mostrarConfig, abrir, cerrar };
}
