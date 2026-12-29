import {
  APARIENCIA_INICIAL,
  ETIQUETAS_ACCIONES,
  NOMBRES_TAMANO_LETRA,
  TAMANOS_LETRA,
  aparienciaValida,
} from '../../js/features/apps-epe/_comun/apariencia-config.js';

describe('apariencia: valores de fábrica', () => {
  it('arranca con el tablero de siempre', () => {
    expect(APARIENCIA_INICIAL).toEqual({
      etiquetasAcciones: 'nombre',
      tamanoLetra: 'auto',
      contraste: false,
      colorLetra: '#ffff00',
    });
  });

  it('cada tamaño tiene su nombre, y el más grande dice 90 % del alto', () => {
    TAMANOS_LETRA.forEach((t) => expect(NOMBRES_TAMANO_LETRA[t]).toBeTruthy());
    expect(NOMBRES_TAMANO_LETRA.muygrande).toContain('90 %');
  });
});

describe('aparienciaValida', () => {
  it('lo que no es un objeto vuelve a los valores de fábrica', () => {
    for (const x of [null, undefined, 'x', 3, []]) {
      expect(aparienciaValida(x)).toEqual(APARIENCIA_INICIAL);
    }
  });

  it('acepta valores válidos', () => {
    const c = {
      etiquetasAcciones: 'icono',
      tamanoLetra: 'muygrande',
      contraste: true,
      colorLetra: '#00ff88',
    };
    expect(aparienciaValida(c)).toEqual(c);
  });

  it('descarta lo inválido, campo por campo', () => {
    const r = aparienciaValida({
      etiquetasAcciones: 'emoji',
      tamanoLetra: 'enorme',
      contraste: 'si',
      colorLetra: 'rgb(0,0,0)',
    });
    expect(r).toEqual(APARIENCIA_INICIAL);
    // Un campo malo no arrastra a los buenos.
    expect(aparienciaValida({ tamanoLetra: 'grande', colorLetra: 'rojo' })).toEqual({
      ...APARIENCIA_INICIAL,
      tamanoLetra: 'grande',
    });
  });

  it('el color solo se acepta como #rrggbb (nunca texto para CSS)', () => {
    for (const malo of ['red', '#fff', 'url(x)', '#ff0000; background:red', '</style>']) {
      expect(aparienciaValida({ colorLetra: malo }).colorLetra).toBe('#ffff00');
    }
  });

  it('no guarda ni deja pasar nada que no sea apariencia', () => {
    const r = aparienciaValida({ texto: 'hola', tamanoLetra: 'chica' });
    expect(Object.keys(r).sort()).toEqual(
      ['colorLetra', 'contraste', 'etiquetasAcciones', 'tamanoLetra'].sort(),
    );
    expect(ETIQUETAS_ACCIONES).toEqual(['nombre', 'icono']);
  });
});
