import {
  BLANCO,
  NEGRO,
  colorDeFondo,
  evaluarContraste,
  luminancia,
  normalizarColor,
  razonContraste,
} from '../../js/features/apps-epe/_comun/contraste.js';

describe('normalizarColor', () => {
  it('acepta #rrggbb y lo pasa a minúsculas', () => {
    expect(normalizarColor('#FFAA00')).toBe('#ffaa00');
    expect(normalizarColor(' #00ff00 ')).toBe('#00ff00');
  });
  it('rechaza todo lo que no sea #rrggbb (nada de CSS arbitrario)', () => {
    const malos = [
      '',
      '#fff',
      'ffaa00',
      '#ffaa0',
      '#ffaa000',
      '#gggggg',
      'red',
      'rgb(0,0,0)',
      '#000; background:url(x)',
      '#000000;}',
      null,
      undefined,
      42,
      {},
    ];
    for (const m of malos) expect(normalizarColor(m)).toBeNull();
  });
});

describe('luminancia y razón de contraste (WCAG)', () => {
  it('negro 0, blanco 1', () => {
    expect(luminancia(NEGRO)).toBe(0);
    expect(luminancia(BLANCO)).toBeCloseTo(1, 10);
  });
  it('negro sobre blanco es 21:1, y es simétrico', () => {
    expect(razonContraste(NEGRO, BLANCO)).toBeCloseTo(21, 5);
    expect(razonContraste(BLANCO, NEGRO)).toBeCloseTo(21, 5);
  });
  it('un color contra sí mismo es 1:1', () => {
    expect(razonContraste('#336699', '#336699')).toBeCloseTo(1, 10);
  });
  it('valores de referencia conocidos', () => {
    // #777777 sobre blanco: 4,48:1 (el clásico gris que casi llega a AA).
    expect(razonContraste('#777777', BLANCO)).toBeCloseTo(4.48, 2);
    // Amarillo sobre negro: 19,56:1.
    expect(razonContraste('#ffff00', NEGRO)).toBeCloseTo(19.56, 2);
  });
  it('un color inválido tira un error claro', () => {
    expect(() => luminancia('rojo')).toThrow(/inválido/);
  });
});

describe('colorDeFondo: el de mayor contraste posible', () => {
  it('colores claros llevan fondo negro; colores oscuros, fondo blanco', () => {
    expect(colorDeFondo('#ffff00')).toBe(NEGRO);
    expect(colorDeFondo('#ffffff')).toBe(NEGRO);
    expect(colorDeFondo('#00ff00')).toBe(NEGRO);
    expect(colorDeFondo('#000000')).toBe(BLANCO);
    expect(colorDeFondo('#000080')).toBe(BLANCO);
    expect(colorDeFondo('#800000')).toBe(BLANCO);
  });

  it('el límite está en una luminancia de ~0,179', () => {
    expect(luminancia('#777777')).toBeGreaterThan(0.179);
    expect(colorDeFondo('#777777')).toBe(NEGRO);
    expect(luminancia('#757575')).toBeLessThan(0.179);
    expect(colorDeFondo('#757575')).toBe(BLANCO);
  });

  it('ningún otro gris da más contraste que el fondo elegido, y nunca baja de AA (4,5:1)', () => {
    const pasos = [0, 32, 64, 96, 128, 160, 192, 224, 255];
    const colores = [];
    for (const r of pasos)
      for (const g of pasos)
        for (const b of pasos) {
          const h = (n) => n.toString(16).padStart(2, '0');
          colores.push(`#${h(r)}${h(g)}${h(b)}`);
        }
    const grises = Array.from(
      { length: 256 },
      (_, i) => `#${i.toString(16).padStart(2, '0').repeat(3)}`,
    );
    for (const c of colores) {
      const fondo = colorDeFondo(c);
      const mejor = razonContraste(c, fondo);
      expect(mejor).toBeGreaterThanOrEqual(4.5);
      for (const g of grises) expect(razonContraste(c, g)).toBeLessThanOrEqual(mejor + 1e-9);
    }
  });
});

describe('evaluarContraste', () => {
  it('devuelve letra, fondo, razón y nivel', () => {
    const e = evaluarContraste('#FFFF00');
    expect(e).toMatchObject({ letra: '#ffff00', fondo: NEGRO, nivel: 'AAA' });
    expect(e?.razon).toBeCloseTo(19.56, 2);
  });
  it('un gris medio cumple AA pero no AAA', () => {
    expect(evaluarContraste('#777777')).toMatchObject({ fondo: NEGRO, nivel: 'AA' });
  });
  it('un color inválido da null', () => {
    expect(evaluarContraste('rojo')).toBeNull();
    expect(evaluarContraste(undefined)).toBeNull();
  });
});
