/**
 * contraste.js
 * Contraste de color según WCAG: luminancia relativa, razón de contraste y el
 * fondo de máximo contraste para un color de letra dado.
 *
 * Para cualquier color hay un fondo que maximiza el contraste, y siempre es
 * negro o blanco (la luminancia es monótona en cada canal, así que el mejor
 * fondo está en un extremo). Se prueban los dos y se toma el mejor; no hace
 * falta ningún umbral. Un efecto útil: el peor caso es un gris medio, que aun
 * así llega a ~4,6:1, de modo que el contraste nunca baja de AA para texto
 * normal (4,5:1).
 *
 * Referencias: WCAG 2.2, SC 1.4.3 (mínimo 4,5:1) y 1.4.6 (mejorado 7:1).
 * Módulo puro: no toca el DOM.
 */

const HEX = /^#[0-9a-f]{6}$/i;

export const NEGRO = '#000000';
export const BLANCO = '#ffffff';

/** Contraste mínimo (AA) y mejorado (AAA) para texto normal. */
export const RAZON_AA = 4.5;
export const RAZON_AAA = 7;

/**
 * Un color `#rrggbb` en minúsculas, o null si no lo es. Todo color que llegue
 * del almacenamiento o de un campo pasa por acá antes de usarse en CSS.
 * @param {unknown} color
 * @returns {string|null}
 */
export function normalizarColor(color) {
  if (typeof color !== 'string') return null;
  const c = color.trim();
  return HEX.test(c) ? c.toLowerCase() : null;
}

/** Canal sRGB (0-255) a luz lineal (0-1). */
function canalLineal(v) {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/**
 * Luminancia relativa (0 negro, 1 blanco).
 * @param {string} color `#rrggbb`
 */
export function luminancia(color) {
  const c = normalizarColor(color);
  if (!c) throw new Error(`luminancia: color inválido (${String(color)})`);
  const r = parseInt(c.slice(1, 3), 16);
  const g = parseInt(c.slice(3, 5), 16);
  const b = parseInt(c.slice(5, 7), 16);
  return 0.2126 * canalLineal(r) + 0.7152 * canalLineal(g) + 0.0722 * canalLineal(b);
}

/**
 * Razón de contraste entre dos colores, de 1 (iguales) a 21 (negro y blanco).
 * @param {string} a `#rrggbb`
 * @param {string} b `#rrggbb`
 */
export function razonContraste(a, b) {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * El fondo con el que `colorLetra` tiene el mayor contraste posible.
 * @param {string} colorLetra `#rrggbb`
 * @returns {'#000000'|'#ffffff'}
 */
export function colorDeFondo(colorLetra) {
  return razonContraste(colorLetra, BLANCO) > razonContraste(colorLetra, NEGRO) ? BLANCO : NEGRO;
}

/**
 * Fondo, razón de contraste y nivel que alcanza.
 * @param {unknown} colorLetra
 * @returns {{letra:string, fondo:string, razon:number, nivel:'AAA'|'AA'}|null}
 *   null si el color no es un `#rrggbb` válido.
 */
export function evaluarContraste(colorLetra) {
  const letra = normalizarColor(colorLetra);
  if (!letra) return null;
  const fondo = colorDeFondo(letra);
  const razon = razonContraste(letra, fondo);
  return { letra, fondo, razon, nivel: razon >= RAZON_AAA ? 'AAA' : 'AA' };
}
