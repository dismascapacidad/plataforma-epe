/**
 * tablero.js
 * Tablero de teclado en pantalla compartido por las apps de escritura: qué
 * celdas tiene y dónde cae cada una. Hoy lo usa Barrido.
 *
 * Forma (la de un teclado en pantalla, como AsTeRICS Grid):
 *
 *   [ barra de escritura            ][borrar][limpiar]
 *   [ Q ][ W ] ... [ P ]                       (QWERTY)
 *   [ A ][ S ] ... [ Ñ ]
 *       [ Z ] ... [ M ]
 *       [  barra espaciadora   ][borrar]       (borrar redundante)
 *
 * La barra de escritura es una celda más: muestra lo escrito y, al
 * seleccionarla, lo dice en voz alta.
 *
 * Una cosa es DÓNDE se dibuja cada celda y otra EN QUÉ ORDEN se recorre. Se
 * dibuja la barra arriba (así se ve lo escrito), pero se recorre al final:
 * primero las letras, después la barra espaciadora y el borrar de al lado, y
 * por último la fila de arriba (barra, borrar, limpiar). Quien escribe llega
 * antes a lo que más usa. `posicionesDeEscaneo` traduce las posiciones
 * dibujadas a ese orden, y es lo que reciben los patrones (patrones.js).
 *
 * Zona de descanso (`descanso`, opcional): un hueco que no es una celda, donde
 * el puntero puede quedarse sin elegir nada (modo dwell con la cabeza). En
 * ABC es un bloque centrado entre las teclas, con al menos una celda
 * alrededor; en QWERTY es una franja entre la 2.ª y la 3.ª fila de letras. La
 * fila de arriba (barra, borrar, limpiar) nunca se invade.
 *
 * Cada celda trae su posición explícita (fila, columna y cuántas columnas
 * ocupa), que sirve para dibujar la grilla CSS y para que los patrones
 * horizontal y vertical agrupen por fila o columna.
 *
 * Las letras y la acción ESPACIO salen de `celdasTablero`
 * (comunicacion-cabeza/grilla.js) para que sus ids y valores coincidan con
 * lo que entiende `aplicarCelda` (comunicacion-cabeza/texto.js).
 *
 * Módulo puro: no toca el DOM.
 */
import { celdasTablero } from '../comunicacion-cabeza/grilla.js';

export const ID_BARRA = 'a-barra';
export const ID_BORRAR = 'a-borrar';
export const ID_LIMPIAR = 'a-limpiar';
export const ID_ESPACIO = 'a-espacio';
/** Segundo borrar, al lado de la barra espaciadora: mismo efecto que ID_BORRAR (mismo `valor`). */
export const ID_BORRAR_FINAL = 'a-borrar-final';

/** Columnas de la plantilla QWERTY y desfase (en columnas) de cada fila de letras. */
const COLS_QWERTY = 10;
const FILAS_QWERTY = [
  { desde: 0, hasta: 10, desfase: 0 },
  { desde: 10, hasta: 20, desfase: 0 },
  { desde: 20, hasta: 27, desfase: 1 },
];

/** Tamaños de la zona de descanso. En ABC es un bloque de cols x filas celdas. */
export const TAMANOS_DESCANSO = ['chica', 'mediana'];
const HUECO = { chica: { cols: 1, filas: 1 }, mediana: { cols: 2, filas: 2 } };
/** En QWERTY la zona es una franja de una fila y este ancho (columnas). */
const HUECO_QWERTY_COLS = { chica: 2, mediana: 4 };

/** Mínimo de columnas del ABC: barra (al menos 1) + borrar + limpiar. */
const COLS_ABC_MIN = 4;

/**
 * @typedef {{id:string, tipo:string, valor?:string, etiqueta:string}} Celda
 * @typedef {{id:string, fila:number, col:number, cols:number}} Posicion
 *   1-based, como las líneas de la grilla CSS. `col` es donde EMPIEZA la celda.
 * @typedef {{col:number, fila:number, cols:number, filas:number}} Hueco
 *   Zona de descanso, en las mismas líneas de la grilla CSS.
 */

/**
 * Celdas del tablero, en orden de escaneo: letras, espacio, borrar de al lado,
 * barra, borrar y limpiar.
 * @param {string} [layout] 'abc' | 'qwerty' (solo cambia el orden de las letras)
 * @returns {Celda[]}
 */
export function celdasBarrido(layout = 'abc') {
  const base = celdasTablero(layout);
  const letras = base.filter((c) => c.tipo === 'letra');
  const espacio = base.find((c) => c.id === ID_ESPACIO);
  const borrar = base.find((c) => c.id === ID_BORRAR);
  const limpiar = base.find((c) => c.id === ID_LIMPIAR);
  if (!espacio || !borrar || !limpiar) throw new Error('celdasBarrido: faltan celdas base');
  /** @type {Celda} */
  const barra = { id: ID_BARRA, tipo: 'barra', valor: 'barra', etiqueta: '' };
  // El segundo borrar es otra celda con otro id, pero la misma acción.
  const borrarFinal = { ...borrar, id: ID_BORRAR_FINAL };
  return [...letras, espacio, borrarFinal, barra, borrar, limpiar];
}

/**
 * Las posiciones dibujadas, pasadas al orden en que se recorren: la fila de
 * arriba (barra, borrar, limpiar) pasa a ser la última y las demás suben una.
 * Las columnas no cambian, así que en el patrón vertical la barra, borrar y
 * limpiar quedan al final de la columna donde se dibujan.
 * @param {Posicion[]} posiciones
 * @returns {{id:string, fila:number, col:number}[]}
 */
export function posicionesDeEscaneo(posiciones) {
  const ultima = posiciones.reduce((m, p) => Math.max(m, p.fila), 1);
  return posiciones.map((p) => ({
    id: p.id,
    fila: p.fila === 1 ? ultima : p.fila - 1,
    col: p.col,
  }));
}

/** Fila superior: barra + borrar + limpiar sobre `cols` columnas. */
function filaSuperior(cols) {
  return [
    { id: ID_BARRA, fila: 1, col: 1, cols: cols - 2 },
    { id: ID_BORRAR, fila: 1, col: cols - 1, cols: 1 },
    { id: ID_LIMPIAR, fila: 1, col: cols, cols: 1 },
  ];
}

/**
 * Tamaño de la grilla y posición de cada celda en `ancho` x `alto` px.
 * QWERTY tiene forma fija (10 columnas, 5 filas; 6 con zona de descanso). ABC
 * busca las columnas que dan la celda más grande, con la fila superior incluida.
 * `descanso` ('chica' | 'mediana' | null) deja la zona de descanso; cualquier
 * otro valor se ignora.
 * @param {{layout?:string, ancho:number, alto:number, celdaMin?:number, gap?:number,
 *   descanso?:string|null}} p
 * @returns {{cols:number, filas:number, celdaAncho:number, celdaAlto:number,
 *   cumpleMinimo:boolean, posiciones:Posicion[], hueco:Hueco|null}}
 */
export function medirBarrido({
  layout = 'abc',
  ancho,
  alto,
  celdaMin = 60,
  gap = 8,
  descanso = null,
}) {
  const tam = descanso && descanso in HUECO ? /** @type {'chica'|'mediana'} */ (descanso) : null;
  const celdas = celdasBarrido(layout);
  // Todo lo que va en la grilla de teclas: letras, espacio y el segundo borrar
  // (una casilla como las demás). Quedan afuera barra, borrar y limpiar.
  const teclas = celdas.slice(0, -3);
  const medida = (cols, filas) => ({
    celdaAncho: Math.floor((ancho - gap * (cols - 1)) / cols),
    celdaAlto: Math.floor((alto - gap * (filas - 1)) / filas),
  });

  if (layout === 'qwerty') {
    const cols = COLS_QWERTY;
    const letras = teclas.slice(0, -2);
    /** @type {Posicion[]} */
    const posiciones = filaSuperior(cols);
    // Con zona de descanso, la franja ocupa una fila entera entre la 2.ª y la
    // 3.ª de letras, y lo que sigue baja una fila.
    const filaDescanso = tam ? 2 + 2 : 0;
    const bajada = (fila) => (tam && fila >= filaDescanso ? 1 : 0);
    FILAS_QWERTY.forEach((f, i) => {
      letras.slice(f.desde, f.hasta).forEach((c, k) => {
        const fila = 2 + i + bajada(2 + i);
        posiciones.push({ id: c.id, fila, col: 1 + f.desfase + k, cols: 1 });
      });
    });
    // La barra espaciadora queda debajo, del ancho de la última fila de letras.
    const ultima = FILAS_QWERTY[FILAS_QWERTY.length - 1];
    const anchoPie = { col: 1 + ultima.desfase, cols: ultima.hasta - ultima.desde };
    const filaPie = 2 + FILAS_QWERTY.length + (tam ? 1 : 0);
    posiciones.push({ id: ID_ESPACIO, fila: filaPie, ...anchoPie });
    // El segundo borrar, al lado de la barra espaciadora y del tamaño de una letra.
    posiciones.push({
      id: ID_BORRAR_FINAL,
      fila: filaPie,
      col: anchoPie.col + anchoPie.cols,
      cols: 1,
    });
    const filas = filaPie;
    const { celdaAncho, celdaAlto } = medida(cols, filas);
    const valido = celdaAncho > 0 && celdaAlto > 0;
    const anchoHueco = tam ? HUECO_QWERTY_COLS[tam] : 0;
    /** @type {Hueco|null} */
    const hueco = tam
      ? {
          col: Math.floor((cols - anchoHueco) / 2) + 1,
          fila: filaDescanso,
          cols: anchoHueco,
          filas: 1,
        }
      : null;
    return {
      cols,
      filas,
      celdaAncho: valido ? celdaAncho : 0,
      celdaAlto: valido ? celdaAlto : 0,
      cumpleMinimo: valido && Math.min(celdaAncho, celdaAlto) >= celdaMin,
      posiciones,
      hueco,
    };
  }

  // ABC: la mejor cantidad de columnas para las teclas, más la fila de arriba.
  // Con zona de descanso, el hueco (hc x hr) se descuenta de la zona de teclas
  // y debe quedar rodeado: al menos una celda por cada lado.
  const hc = tam ? HUECO[tam].cols : 0;
  const hr = tam ? HUECO[tam].filas : 0;
  let mejor = null;
  if (ancho > 0 && alto > 0) {
    for (
      let cols = Math.max(COLS_ABC_MIN, tam ? hc + 2 : 0);
      cols <= teclas.length + hc;
      cols += 1
    ) {
      const filasTeclas = tam
        ? Math.max(hr + 2, Math.ceil((teclas.length + hc * hr) / cols))
        : Math.ceil(teclas.length / cols);
      const vacias = cols * filasTeclas - hc * hr - teclas.length;
      if (vacias < 0) continue;
      const filas = filasTeclas + 1;
      const { celdaAncho, celdaAlto } = medida(cols, filas);
      if (celdaAncho <= 0 || celdaAlto <= 0) continue;
      const lado = Math.min(celdaAncho, celdaAlto);
      // Desempate: menos huecos en la última fila y forma más cercana a la cuadrada.
      const puntaje = lado - vacias * 0.001 - Math.abs(celdaAncho - celdaAlto) * 0.0001;
      if (!mejor || puntaje > mejor.puntaje) {
        mejor = { cols, filas, filasTeclas, celdaAncho, celdaAlto, lado, puntaje };
      }
    }
  }
  const cols = mejor ? mejor.cols : Math.max(COLS_ABC_MIN, tam ? hc + 2 : 0);
  const filasTeclas = mejor
    ? mejor.filasTeclas
    : tam
      ? Math.max(hr + 2, Math.ceil((teclas.length + hc * hr) / cols))
      : Math.ceil(teclas.length / cols);
  const filas = filasTeclas + 1;
  // El hueco va centrado en la zona de teclas (la fila 1 es la de arriba).
  /** @type {Hueco|null} */
  const hueco = tam
    ? {
        col: Math.floor((cols - hc) / 2) + 1,
        fila: 1 + Math.floor((filasTeclas - hr) / 2) + 1,
        cols: hc,
        filas: hr,
      }
    : null;
  /** @type {Posicion[]} */
  const posiciones = filaSuperior(cols);
  let col = 1;
  let fila = 2;
  const tapa = (c, f) =>
    !!hueco &&
    f >= hueco.fila &&
    f < hueco.fila + hueco.filas &&
    c >= hueco.col &&
    c < hueco.col + hueco.cols;
  for (const c of teclas) {
    for (;;) {
      if (col > cols) {
        col = 1;
        fila += 1;
      }
      if (!tapa(col, fila)) break;
      col += 1;
    }
    posiciones.push({ id: c.id, fila, col, cols: 1 });
    col += 1;
  }
  return {
    cols,
    filas,
    celdaAncho: mejor ? mejor.celdaAncho : 0,
    celdaAlto: mejor ? mejor.celdaAlto : 0,
    cumpleMinimo: !!mejor && mejor.lado >= celdaMin,
    posiciones,
    hueco,
  };
}
