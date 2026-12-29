/**
 * apariencia-config.js
 * Opciones de apariencia del tablero de escritura, compartidas por Barrido y
 * Comunicación con seguimiento de cabeza: tamaño de la letra, modo contraste y
 * cómo se rotulan «borrar» y «limpiar». Solo valores y validación (puro, sin
 * DOM); quien dibuja es apariencia.js.
 *
 * Es configuración, nunca texto escrito: el color se guarda como `#rrggbb`
 * validado y el resto son valores de una lista cerrada.
 */
import { normalizarColor } from './contraste.js';

/** Cómo se rotulan «borrar» y «limpiar» en el tablero. */
export const ETIQUETAS_ACCIONES = ['nombre', 'icono'];

/** Tamaños de letra del tablero. 'auto' es el de siempre; los demás son fijos. */
export const TAMANOS_LETRA = ['auto', 'chica', 'mediana', 'grande', 'muygrande'];
export const NOMBRES_TAMANO_LETRA = {
  auto: 'Automático',
  chica: 'Pequeña (45 % del alto)',
  mediana: 'Mediana (60 % del alto)',
  grande: 'Grande (75 % del alto)',
  muygrande: 'Muy grande (90 % del alto)',
};

/**
 * @typedef {{etiquetasAcciones:string, tamanoLetra:string, contraste:boolean,
 *   colorLetra:string}} Apariencia
 */

/** @type {Apariencia} */
export const APARIENCIA_INICIAL = {
  etiquetasAcciones: 'nombre', // 'nombre' (la palabra) | 'icono' (borrar y limpiar)
  tamanoLetra: 'auto', // cambia la letra, nunca el tamaño de las casillas
  contraste: false, // true: letra de un color elegido sobre el fondo de máximo contraste
  colorLetra: '#ffff00', // solo con contraste: `#rrggbb` (el fondo sale de acá)
};

/**
 * Las opciones de apariencia de una configuración guardada, validadas: lo que
 * no sea válido vuelve al valor de fábrica.
 * @param {any} c lo leído de localStorage (puede ser cualquier cosa)
 * @returns {Apariencia}
 */
export function aparienciaValida(c) {
  const salida = { ...APARIENCIA_INICIAL };
  if (!c || typeof c !== 'object') return salida;
  if (TAMANOS_LETRA.includes(c.tamanoLetra)) salida.tamanoLetra = c.tamanoLetra;
  if (typeof c.contraste === 'boolean') salida.contraste = c.contraste;
  salida.colorLetra = normalizarColor(c.colorLetra) ?? APARIENCIA_INICIAL.colorLetra;
  if (ETIQUETAS_ACCIONES.includes(c.etiquetasAcciones)) {
    salida.etiquetasAcciones = c.etiquetasAcciones;
  }
  return salida;
}
