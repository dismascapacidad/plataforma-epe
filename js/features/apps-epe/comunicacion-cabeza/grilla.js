/**
 * grilla.js
 * Celdas base del tablero de escritura: las 27 letras (ABC o QWERTY) y las
 * acciones espacio, borrar y limpiar. Dónde se dibuja cada celda, la barra de
 * escritura y la zona de descanso las resuelve el tablero compartido
 * (_comun/tablero.js), que parte de esta lista para que los ids y valores
 * coincidan con lo que entiende `aplicarCelda` (texto.js).
 *
 * Módulo puro: no toca el DOM.
 */

/** Tipos de celda: 'letra' agrega su texto; el resto son acciones. */
export const ACCIONES = {
  ESPACIO: 'espacio',
  BORRAR: 'borrar',
  LIMPIAR: 'limpiar',
};

const LETRAS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');
const FILAS_QWERTY = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'];

/** Disposiciones disponibles del tablero. */
export const LAYOUTS = ['abc', 'qwerty'];
export const NOMBRES_LAYOUT = { abc: 'ABC (alfabético)', qwerty: 'QWERTY' };

const letra = (l) => ({
  id: `l-${l}`,
  tipo: 'letra',
  valor: l.toLowerCase(),
  etiqueta: l,
});
const CELDAS_ACCION = {
  espacio: { id: 'a-espacio', tipo: 'accion', valor: ACCIONES.ESPACIO, etiqueta: 'espacio' },
  borrar: { id: 'a-borrar', tipo: 'accion', valor: ACCIONES.BORRAR, etiqueta: 'borrar' },
  limpiar: { id: 'a-limpiar', tipo: 'accion', valor: ACCIONES.LIMPIAR, etiqueta: 'limpiar' },
};

/**
 * Celdas base, en orden de lectura. Sin acentos a propósito: con cabeza cada
 * selección cuesta, y el acento lo puede sumar una predicción de palabras más
 * adelante. La voz no es una celda de acción: la dispara la barra de escritura
 * (ver _comun/tablero.js), que se elige con el mismo método que las letras.
 *
 * Las dos disposiciones tienen exactamente las mismas 30 celdas (mismos ids):
 * solo cambia el orden de las letras.
 */
export function celdasTablero(layout = 'abc') {
  const a = CELDAS_ACCION;
  if (layout === 'qwerty') {
    return [...FILAS_QWERTY.join('').split('').map(letra), a.borrar, a.limpiar, a.espacio];
  }
  return [...LETRAS.map(letra), a.espacio, a.borrar, a.limpiar];
}
