import { celdasTablero, LAYOUTS } from '../../js/features/apps-epe/comunicacion-cabeza/grilla.js';
import { celdasBarrido, medirBarrido } from '../../js/features/apps-epe/_comun/tablero.js';

const ids = (layout) => celdasTablero(layout).map((c) => c.id);

describe('layouts del tablero', () => {
  it('ABC es el orden alfabético, con Ñ después de N', () => {
    const letras = celdasTablero('abc')
      .filter((c) => c.tipo === 'letra')
      .map((c) => c.etiqueta)
      .join('');
    expect(letras).toBe('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ');
  });

  it('QWERTY sigue las filas de un teclado español', () => {
    const letras = celdasTablero('qwerty')
      .filter((c) => c.tipo === 'letra')
      .map((c) => c.etiqueta)
      .join('');
    expect(letras).toBe('QWERTYUIOPASDFGHJKLÑZXCVBNM');
  });

  it('las dos disposiciones tienen las mismas 30 celdas base (mismos ids)', () => {
    expect(ids('abc')).toHaveLength(30);
    expect(ids('qwerty')).toHaveLength(30);
    expect([...ids('abc')].sort()).toEqual([...ids('qwerty')].sort());
    LAYOUTS.forEach((l) => expect(new Set(ids(l)).size).toBe(30));
  });

  it('ya no hay celda HABLAR: la voz la dispara la barra de escritura', () => {
    LAYOUTS.forEach((l) => {
      expect(ids(l)).not.toContain('a-hablar');
      expect(celdasBarrido(l).map((c) => c.tipo)).toContain('barra');
    });
  });

  it('una disposición desconocida cae en ABC', () => {
    expect(ids('otra')).toEqual(ids('abc'));
  });
});

describe('el tablero de seguimiento es el mismo que el de Barrido', () => {
  it('mismas celdas y mismas posiciones para cualquier disposición', () => {
    for (const layout of LAYOUTS) {
      const info = medirBarrido({ layout, ancho: 1200, alto: 560, celdaMin: 120 });
      expect(info.posiciones).toHaveLength(32);
      // La barra va arriba y las demás celdas debajo.
      expect(info.posiciones.find((p) => p.id === 'a-barra').fila).toBe(1);
    }
  });

  it('avisa cuando las celdas quedan por debajo del mínimo', () => {
    const grande = medirBarrido({ layout: 'qwerty', ancho: 1240, alto: 560, celdaMin: 60 });
    const chico = medirBarrido({ layout: 'qwerty', ancho: 1240, alto: 560, celdaMin: 200 });
    expect(grande.cumpleMinimo).toBe(true);
    expect(chico.cumpleMinimo).toBe(false);
  });
});
