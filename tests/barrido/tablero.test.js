import {
  ID_BARRA,
  ID_BORRAR,
  ID_ESPACIO,
  ID_LIMPIAR,
  celdasBarrido,
  medirBarrido,
} from '../../js/features/apps-epe/barrido/tablero.js';
import { construirArbol } from '../../js/features/apps-epe/barrido/patrones.js';

const ids = (celdas) => celdas.map((c) => c.id);
const porId = (info) => Object.fromEntries(info.posiciones.map((p) => [p.id, p]));
/** QWERTY tiene forma fija; ABC depende del espacio disponible. */
const medir = (layout, ancho = 1200, alto = 700) => medirBarrido({ layout, ancho, alto });

describe('celdas del tablero de Barrido', () => {
  it.each(['abc', 'qwerty'])(
    '%s: barra, borrar y limpiar abren la lista, el espacio la cierra',
    (layout) => {
      const lista = ids(celdasBarrido(layout));
      expect(lista.slice(0, 3)).toEqual([ID_BARRA, ID_BORRAR, ID_LIMPIAR]);
      expect(lista[lista.length - 1]).toBe(ID_ESPACIO);
    },
  );

  it.each(['abc', 'qwerty'])('%s: 27 letras y ninguna celda HABLAR', (layout) => {
    const celdas = celdasBarrido(layout);
    expect(celdas.filter((c) => c.tipo === 'letra')).toHaveLength(27);
    expect(ids(celdas)).not.toContain('a-hablar');
    expect(celdas).toHaveLength(31);
  });

  it('la barra de escritura es de tipo "barra" y no tiene etiqueta propia', () => {
    const barra = celdasBarrido()[0];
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
      expect(info.posiciones).toHaveLength(31);
    },
  );

  it('sin tamaño medible no se rompe y devuelve una grilla usable', () => {
    for (const layout of ['abc', 'qwerty']) {
      const info = medirBarrido({ layout, ancho: 0, alto: 0 });
      expect(info.posiciones).toHaveLength(31);
      expect(info.cumpleMinimo).toBe(false);
    }
  });
});

describe('la barra de escritura es lo primero que se recorre', () => {
  const posiciones = (layout) => medir(layout).posiciones;
  const primerosIds = (nodos) => nodos.map((n) => n.celdas);

  it.each(['abc', 'qwerty'])(
    '%s, celda a celda: barra, borrar y limpiar, en ese orden',
    (layout) => {
      const arbol = construirArbol('celda', posiciones(layout));
      expect(primerosIds(arbol.hijos).slice(0, 3)).toEqual([[ID_BARRA], [ID_BORRAR], [ID_LIMPIAR]]);
    },
  );

  it.each(['abc', 'qwerty'])(
    '%s, horizontal: la primera fila es la barra con borrar y limpiar',
    (layout) => {
      const arbol = construirArbol('horizontal', posiciones(layout));
      expect(arbol.hijos[0].celdas).toEqual([ID_BARRA, ID_BORRAR, ID_LIMPIAR]);
    },
  );

  it.each(['abc', 'qwerty'])('%s, vertical: la barra encabeza la primera columna', (layout) => {
    const arbol = construirArbol('vertical', posiciones(layout));
    expect(arbol.hijos[0].celdas[0]).toBe(ID_BARRA);
  });

  it.each(['abc', 'qwerty'])(
    '%s, binario: la barra es la primera celda de la primera mitad',
    (layout) => {
      const arbol = construirArbol('binario', posiciones(layout));
      expect(arbol.hijos[0].celdas[0]).toBe(ID_BARRA);
    },
  );
});
