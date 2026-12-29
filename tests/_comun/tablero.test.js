import {
  ID_BARRA,
  ID_BORRAR,
  ID_BORRAR_FINAL,
  ID_ESPACIO,
  ID_LIMPIAR,
  TAMANOS_DESCANSO,
  celdasBarrido,
  medirBarrido,
  posicionesDeEscaneo,
} from '../../js/features/apps-epe/_comun/tablero.js';
import { construirArbol } from '../../js/features/apps-epe/barrido/patrones.js';

const ids = (celdas) => celdas.map((c) => c.id);
const porId = (info) => Object.fromEntries(info.posiciones.map((p) => [p.id, p]));
/** QWERTY tiene forma fija; ABC depende del espacio disponible. */
const medir = (layout, ancho = 1200, alto = 700) => medirBarrido({ layout, ancho, alto });

describe('celdas del tablero de Barrido', () => {
  it.each(['abc', 'qwerty'])(
    '%s: la lista va en orden de escaneo: letras, espacio, segundo borrar, barra, borrar y limpiar',
    (layout) => {
      const lista = ids(celdasBarrido(layout));
      expect(lista.slice(-5)).toEqual([
        ID_ESPACIO,
        ID_BORRAR_FINAL,
        ID_BARRA,
        ID_BORRAR,
        ID_LIMPIAR,
      ]);
      expect(celdasBarrido(layout)[0].tipo).toBe('letra');
    },
  );

  it('QWERTY empieza por la Q; ABC, por la A', () => {
    expect(ids(celdasBarrido('qwerty'))[0]).toBe('l-Q');
    expect(ids(celdasBarrido('abc'))[0]).toBe('l-A');
  });

  it('el borrar de abajo es otra celda con la misma acción que el de arriba', () => {
    const celdas = celdasBarrido();
    const arriba = celdas.find((c) => c.id === ID_BORRAR);
    const abajo = celdas.find((c) => c.id === ID_BORRAR_FINAL);
    expect(abajo).toBeDefined();
    expect(abajo?.id).not.toBe(arriba?.id);
    expect(abajo).toMatchObject({
      tipo: 'accion',
      valor: arriba?.valor,
      etiqueta: arriba?.etiqueta,
    });
  });

  it.each(['abc', 'qwerty'])('%s: 27 letras y ninguna celda HABLAR', (layout) => {
    const celdas = celdasBarrido(layout);
    expect(celdas.filter((c) => c.tipo === 'letra')).toHaveLength(27);
    expect(ids(celdas)).not.toContain('a-hablar');
    expect(celdas).toHaveLength(32);
  });

  it('la barra de escritura es de tipo "barra" y no tiene etiqueta propia', () => {
    const barra = celdasBarrido().find((c) => c.id === ID_BARRA);
    expect(barra).toMatchObject({ id: ID_BARRA, tipo: 'barra', etiqueta: '' });
  });

  it('QWERTY ordena las letras como un teclado', () => {
    const letras = celdasBarrido('qwerty')
      .filter((c) => c.tipo === 'letra')
      .map((c) => c.etiqueta)
      .join('');
    expect(letras).toBe('QWERTYUIOPASDFGHJKLÑZXCVBNM');
  });
});

describe('QWERTY: la forma de la captura de referencia', () => {
  const pos = porId(medir('qwerty'));

  it('fila de arriba: barra ancha, y a su derecha borrar y limpiar', () => {
    expect(pos[ID_BARRA]).toEqual({ id: ID_BARRA, fila: 1, col: 1, cols: 8 });
    expect(pos[ID_BORRAR]).toMatchObject({ fila: 1, col: 9, cols: 1 });
    expect(pos[ID_LIMPIAR]).toMatchObject({ fila: 1, col: 10, cols: 1 });
  });

  it('tres filas de letras: la última arranca en la columna 2', () => {
    expect(pos['l-Q']).toMatchObject({ fila: 2, col: 1 });
    expect(pos['l-P']).toMatchObject({ fila: 2, col: 10 });
    expect(pos['l-A']).toMatchObject({ fila: 3, col: 1 });
    expect(pos['l-Ñ']).toMatchObject({ fila: 3, col: 10 });
    expect(pos['l-Z']).toMatchObject({ fila: 4, col: 2 });
    expect(pos['l-M']).toMatchObject({ fila: 4, col: 8 });
  });

  it('la barra espaciadora queda centrada debajo, del ancho de Z a M', () => {
    expect(pos[ID_ESPACIO]).toEqual({ id: ID_ESPACIO, fila: 5, col: 2, cols: 7 });
  });

  it('el segundo borrar queda al lado de la barra espaciadora, de una casilla como las letras', () => {
    expect(pos[ID_BORRAR_FINAL]).toEqual({ id: ID_BORRAR_FINAL, fila: 5, col: 9, cols: 1 });
    expect(pos[ID_BORRAR_FINAL].cols).toBe(pos['l-A'].cols);
  });

  it('10 columnas y 5 filas', () => {
    const info = medir('qwerty');
    expect([info.cols, info.filas]).toEqual([10, 5]);
  });
});

describe('ABC: se adapta al espacio con la fila de arriba incluida', () => {
  it('la fila de arriba ocupa todo el ancho: barra + borrar + limpiar', () => {
    const info = medir('abc');
    const pos = porId(info);
    expect(pos[ID_BARRA].col).toBe(1);
    expect(pos[ID_BORRAR].col).toBe(info.cols - 1);
    expect(pos[ID_LIMPIAR].col).toBe(info.cols);
    expect(pos[ID_BARRA].cols).toBe(info.cols - 2);
    expect(pos[ID_BARRA].fila).toBe(1);
  });

  it('el segundo borrar es una casilla más, pegada a la barra espaciadora', () => {
    const pos = porId(medir('abc'));
    expect(pos[ID_BORRAR_FINAL].cols).toBe(1);
    const e = pos[ID_ESPACIO];
    const b = pos[ID_BORRAR_FINAL];
    const siguiente =
      e.col === medir('abc').cols ? { fila: e.fila + 1, col: 1 } : { fila: e.fila, col: e.col + 1 };
    expect(b).toMatchObject(siguiente);
  });

  it('las teclas siguen en orden de lectura desde la fila 2', () => {
    const pos = porId(medir('abc'));
    expect(pos['l-A']).toMatchObject({ fila: 2, col: 1 });
    expect(pos['l-B']).toMatchObject({ fila: 2, col: 2 });
  });
});

describe('en cualquier tamaño y disposición', () => {
  /** @type {[number, number][]} */
  const tamanos = [
    [1200, 700],
    [390, 600],
    [800, 300],
    [1920, 900],
  ];
  /** @type {[string, number, number][]} */
  const casos = ['abc', 'qwerty'].flatMap((layout) =>
    tamanos.map(([a, h]) => /** @type {[string, number, number]} */ ([layout, a, h])),
  );

  it.each(casos)(
    '%s %ix%i: ninguna celda se pisa ni se sale de la grilla',
    (layout, ancho, alto) => {
      const info = medirBarrido({ layout, ancho, alto });
      const ocupadas = new Set();
      for (const p of info.posiciones) {
        expect(p.col).toBeGreaterThanOrEqual(1);
        expect(p.col + p.cols - 1).toBeLessThanOrEqual(info.cols);
        expect(p.fila).toBeLessThanOrEqual(info.filas);
        for (let c = p.col; c < p.col + p.cols; c += 1) {
          const clave = `${p.fila}-${c}`;
          expect(ocupadas.has(clave)).toBe(false);
          ocupadas.add(clave);
        }
      }
      expect(info.posiciones).toHaveLength(32);
    },
  );

  it('sin tamaño medible no se rompe y devuelve una grilla usable', () => {
    for (const layout of ['abc', 'qwerty']) {
      const info = medirBarrido({ layout, ancho: 0, alto: 0 });
      expect(info.posiciones).toHaveLength(32);
      expect(info.cumpleMinimo).toBe(false);
    }
  });
});

describe('orden de escaneo: letras, espacio, borrar de abajo y, al final, la fila de arriba', () => {
  const posiciones = (layout) => medir(layout).posiciones;
  const escaneo = (layout) => posicionesDeEscaneo(posiciones(layout));
  const FINAL = [ID_ESPACIO, ID_BORRAR_FINAL, ID_BARRA, ID_BORRAR, ID_LIMPIAR];

  it('posicionesDeEscaneo manda la fila de arriba al final y sube las demás', () => {
    const info = medir('qwerty');
    const esc = Object.fromEntries(posicionesDeEscaneo(info.posiciones).map((p) => [p.id, p]));
    expect(esc['l-Q']).toMatchObject({ fila: 1, col: 1 });
    expect(esc[ID_ESPACIO]).toMatchObject({ fila: 4, col: 2 });
    expect(esc[ID_BORRAR_FINAL]).toMatchObject({ fila: 4, col: 9 });
    for (const id of [ID_BARRA, ID_BORRAR, ID_LIMPIAR]) expect(esc[id].fila).toBe(5);
    // Las columnas no cambian.
    for (const p of info.posiciones) expect(esc[p.id].col).toBe(p.col);
  });

  it('no modifica las posiciones con las que se dibuja', () => {
    const info = medir('qwerty');
    const copia = JSON.parse(JSON.stringify(info.posiciones));
    posicionesDeEscaneo(info.posiciones);
    expect(info.posiciones).toEqual(copia);
  });

  it.each(['abc', 'qwerty'])(
    '%s, celda a celda: termina en espacio, borrar, barra, borrar, limpiar',
    (layout) => {
      const arbol = construirArbol('celda', escaneo(layout));
      expect(arbol.hijos.slice(-5).map((n) => n.celdas[0])).toEqual(FINAL);
    },
  );

  it('QWERTY, celda a celda: la primera es la Q, y siguen la W y la E', () => {
    const arbol = construirArbol('celda', escaneo('qwerty'));
    expect(arbol.hijos.slice(0, 3).map((n) => n.celdas[0])).toEqual(['l-Q', 'l-W', 'l-E']);
  });

  it.each(['abc', 'qwerty'])('%s, horizontal: la última fila es la de arriba', (layout) => {
    const arbol = construirArbol('horizontal', escaneo(layout));
    expect(arbol.hijos.at(-1).celdas).toEqual([ID_BARRA, ID_BORRAR, ID_LIMPIAR]);
  });

  it('QWERTY, horizontal: tres filas de letras, después espacio con su borrar, y al final la fila de arriba', () => {
    const arbol = construirArbol('horizontal', escaneo('qwerty'));
    expect(arbol.hijos[0].celdas[0]).toBe('l-Q');
    expect(arbol.hijos).toHaveLength(5);
    expect(arbol.hijos[3].celdas).toEqual([ID_ESPACIO, ID_BORRAR_FINAL]);
  });

  it('QWERTY, vertical: cada columna termina con lo que se dibuja arriba o abajo de ella', () => {
    const arbol = construirArbol('vertical', escaneo('qwerty'));
    const col = (n) => arbol.hijos[n - 1].celdas;
    expect(col(1)).toEqual(['l-Q', 'l-A', ID_BARRA]);
    expect(col(2)).toEqual(['l-W', 'l-S', 'l-Z', ID_ESPACIO]);
    expect(col(9)).toEqual(['l-O', 'l-L', ID_BORRAR_FINAL, ID_BORRAR]);
    expect(col(10)).toEqual(['l-P', 'l-Ñ', ID_LIMPIAR]);
  });

  it.each(['abc', 'qwerty'])(
    '%s, vertical: la primera celda de la primera columna es una letra',
    (layout) => {
      const arbol = construirArbol('vertical', escaneo(layout));
      expect(arbol.hijos[0].celdas[0]).toMatch(/^l-/);
    },
  );

  it.each(['abc', 'qwerty'])(
    '%s, binario: la primera celda de la primera mitad es una letra, y la barra queda en la segunda',
    (layout) => {
      const arbol = construirArbol('binario', escaneo(layout));
      expect(arbol.hijos[0].celdas[0]).toMatch(/^l-/);
      expect(arbol.hijos[1].celdas).toContain(ID_BARRA);
    },
  );
});

describe('zona de descanso (dwell con la cabeza)', () => {
  const base = { ancho: 1200, alto: 700, celdaMin: 60, gap: 8 };
  const ocupadas = (info) => {
    const set = new Set();
    for (const p of info.posiciones) {
      for (let c = p.col; c < p.col + p.cols; c += 1) set.add(`${c},${p.fila}`);
    }
    return set;
  };

  it('los tamaños disponibles son chica y mediana', () => {
    expect(TAMANOS_DESCANSO).toEqual(['chica', 'mediana']);
  });

  it('sin descanso no hay hueco, y un valor desconocido se ignora', () => {
    for (const layout of ['abc', 'qwerty']) {
      expect(medirBarrido({ ...base, layout }).hueco).toBeNull();
      expect(medirBarrido({ ...base, layout, descanso: 'enorme' }).hueco).toBeNull();
      expect(medirBarrido({ ...base, layout, descanso: null })).toEqual(
        medirBarrido({ ...base, layout }),
      );
    }
  });

  it.each(['chica', 'mediana'])(
    'ABC %s: el hueco queda en la zona de teclas, rodeado de celdas, y no pisa ninguna',
    (tam) => {
      const info = medirBarrido({ ...base, layout: 'abc', descanso: tam });
      const h = info.hueco;
      expect(h.cols).toBe(tam === 'chica' ? 1 : 2);
      expect(h.filas).toBe(h.cols);
      // Rodeado: nunca en el borde, y nunca en la fila de arriba.
      expect(h.col).toBeGreaterThan(1);
      expect(h.fila).toBeGreaterThan(2);
      expect(h.col + h.cols - 1).toBeLessThan(info.cols);
      expect(h.fila + h.filas - 1).toBeLessThan(info.filas);
      expect(info.posiciones).toHaveLength(32);
      const usadas = ocupadas(info);
      // Las celdas no se pisan: cada una ocupa su lugar.
      expect(usadas.size).toBe(info.posiciones.reduce((n, p) => n + p.cols, 0));
      for (let c = h.col; c < h.col + h.cols; c += 1) {
        for (let f = h.fila; f < h.fila + h.filas; f += 1) {
          expect(usadas.has(`${c},${f}`)).toBe(false);
        }
      }
      for (const p of info.posiciones) {
        expect(p.col + p.cols - 1).toBeLessThanOrEqual(info.cols);
        expect(p.fila).toBeLessThanOrEqual(info.filas);
      }
    },
  );

  it('ABC: la fila de arriba sigue completa y el orden de lectura no cambia', () => {
    const con = medirBarrido({ ...base, layout: 'abc', descanso: 'mediana' });
    const arriba = con.posiciones.filter((p) => p.fila === 1);
    expect(arriba.map((p) => p.id)).toEqual([ID_BARRA, ID_BORRAR, ID_LIMPIAR]);
    expect(arriba.reduce((n, p) => n + p.cols, 0)).toBe(con.cols);
    const teclas = con.posiciones
      .filter((p) => p.fila > 1)
      .sort((a, b) => a.fila - b.fila || a.col - b.col)
      .map((p) => p.id);
    expect(teclas).toEqual(ids(celdasBarrido('abc').slice(0, -3)));
  });

  it('QWERTY: suma una fila y deja la franja entre la 2.ª y la 3.ª fila de letras', () => {
    const sin = medirBarrido({ ...base, layout: 'qwerty' });
    const info = medirBarrido({ ...base, layout: 'qwerty', descanso: 'mediana' });
    expect(info.filas).toBe(sin.filas + 1);
    expect(info.hueco).toEqual({ col: 4, fila: 4, cols: 4, filas: 1 });
    const p = porId(info);
    expect(p[ID_BARRA].fila).toBe(1);
    expect(p['l-Q'].fila).toBe(2);
    expect(p['l-A'].fila).toBe(3);
    expect(p['l-Z'].fila).toBe(5);
    expect(p[ID_ESPACIO].fila).toBe(6);
    expect(p[ID_BORRAR_FINAL].fila).toBe(6);
    const usadas = ocupadas(info);
    for (let c = 1; c <= 10; c += 1) expect(usadas.has(`${c},4`)).toBe(false);
    expect(info.posiciones).toHaveLength(32);
  });

  it('QWERTY chica: franja de 2 columnas, centrada', () => {
    const info = medirBarrido({ ...base, layout: 'qwerty', descanso: 'chica' });
    expect(info.hueco).toEqual({ col: 5, fila: 4, cols: 2, filas: 1 });
  });

  it('el hueco no agrega celdas ni cambia qué se recorre', () => {
    for (const layout of ['abc', 'qwerty']) {
      const sin = medirBarrido({ ...base, layout });
      const con = medirBarrido({ ...base, layout, descanso: 'mediana' });
      expect(ids(con.posiciones).sort()).toEqual(ids(sin.posiciones).sort());
      expect(Math.min(con.celdaAncho, con.celdaAlto)).toBeLessThanOrEqual(
        Math.min(sin.celdaAncho, sin.celdaAlto),
      );
    }
  });

  it('en cualquier tamaño ninguna celda se pisa ni se sale, y el hueco queda libre', () => {
    for (const layout of ['abc', 'qwerty']) {
      for (const tam of TAMANOS_DESCANSO) {
        for (const [ancho, alto] of [
          [1200, 700],
          [1024, 600],
          [390, 600],
          [1920, 900],
          [0, 0],
        ]) {
          const info = medirBarrido({ layout, ancho, alto, descanso: tam });
          const usadas = new Set();
          for (const p of info.posiciones) {
            expect(p.col + p.cols - 1).toBeLessThanOrEqual(info.cols);
            expect(p.fila).toBeLessThanOrEqual(info.filas);
            for (let c = p.col; c < p.col + p.cols; c += 1) {
              const k = `${c},${p.fila}`;
              expect(usadas.has(k)).toBe(false);
              usadas.add(k);
            }
          }
          const h = info.hueco;
          for (let c = h.col; c < h.col + h.cols; c += 1) {
            for (let f = h.fila; f < h.fila + h.filas; f += 1) {
              expect(usadas.has(`${c},${f}`)).toBe(false);
            }
          }
          expect(info.posiciones).toHaveLength(32);
        }
      }
    }
  });
});
