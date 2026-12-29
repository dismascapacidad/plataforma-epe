/**
 * ajuste-letra.js
 * Tamaño de la letra de una casilla como fracción de SU alto, y el ajuste
 * para que ninguna letra se recorte.
 *
 * «La letra mide el 90 % de la casilla» se entiende como la altura de una
 * mayúscula común (A, B, C…), no del tamaño de la fuente: la fuente es más
 * alta que la letra. A ese tamaño casi todas entran, pero hay dos excepciones:
 * la Ñ, porque su tilde la hace más alta que las demás, y la W, que es más
 * ancha que alta. Esas se reducen SOLO lo necesario para entrar en la casilla
 * (con un pequeño margen) y se centran por su tinta. Las que entran no se
 * tocan, así que todas comparten la misma línea de base.
 *
 * Las medidas de cada letra (`glifo`) salen del navegador, con la fuente real
 * (canvas.measureText), en unidades de em: ver main.js. Este módulo es puro y
 * no toca el DOM.
 */

/** Fracción del alto de la casilla que ocupa una mayúscula, por tamaño. */
export const FRACCION_ALTO = { chica: 0.45, mediana: 0.6, grande: 0.75, muygrande: 0.9 };

/** La letra (con tilde y todo) no pasa de esta fracción de la casilla, para no pegarse al borde. */
export const MARGEN = 0.96;

/**
 * @typedef {Object} Glifo medidas de la TINTA de la letra, en em (1 = tamaño de la fuente)
 * @property {number} izq lo que sobresale a la izquierda del punto de partida
 * @property {number} der hasta dónde llega a la derecha
 * @property {number} asc altura sobre la línea de base
 * @property {number} desc lo que baja de la línea de base (0 en la mayoría)
 * @property {number} adv ancho de avance (el que usa el navegador para centrar)
 */

/**
 * @param {{ancho:number, alto:number, anchoUtil?:number, altoUtil?:number,
 *   fraccion:number, capEm:number, glifo:Glifo, linea:{asc:number, desc:number}}} p
 *   `ancho` y `alto`: la casilla entera (con su borde); la fracción se mide contra
 *   ese alto. `anchoUtil` y `altoUtil`: el espacio libre dentro del borde, contra
 *   el que se verifica que la letra no se recorte (por defecto, los mismos).
 *   `capEm`: altura de una mayúscula en em. `linea`: ascenso y descenso de la
 *   fuente en em (el cuadro de línea que centra el navegador).
 * @returns {{tamano:number, escala:number, dx:number, dy:number}}
 *   `tamano`: font-size en px. `escala`, `dx`, `dy`: transformación (escala
 *   alrededor del centro y luego desplazamiento en px, dy hacia abajo). Con
 *   escala 1 no hace falta transformar: dx y dy valen 0.
 */
export function ajustarLetra({
  ancho,
  alto,
  anchoUtil = ancho,
  altoUtil = alto,
  fraccion,
  capEm,
  glifo,
  linea,
}) {
  const tamano = (fraccion * alto) / capEm;
  const wTinta = (glifo.izq + glifo.der) * tamano;
  const hTinta = (glifo.asc + glifo.desc) * tamano;
  const escala = Math.min(
    1,
    wTinta > 0 ? (MARGEN * anchoUtil) / wTinta : 1,
    hTinta > 0 ? (MARGEN * altoUtil) / hTinta : 1,
  );
  if (escala >= 1) return { tamano, escala: 1, dx: 0, dy: 0 };
  // Centrar la TINTA (no el cuadro de la fuente): cuánto está corrida del centro,
  // ya con la escala aplicada.
  const dx = (glifo.adv / 2 - (glifo.der - glifo.izq) / 2) * tamano * escala;
  const dy = ((glifo.asc - glifo.desc) / 2 - (linea.asc - linea.desc) / 2) * tamano * escala;
  return { tamano, escala, dx, dy };
}
