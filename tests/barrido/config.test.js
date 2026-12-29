import {
  CONFIG_INICIAL,
  validarConfig,
  cargarConfig,
  guardarConfig,
} from '../../js/features/apps-epe/barrido/config.js';
import { TECLAS_POR_DEFECTO } from '../../js/features/apps-epe/barrido/eventos.js';

/** @returns {any} */
function storageFalso(inicial = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => datos.set(k, String(v)),
    datos,
  };
}

describe('validar configuración', () => {
  it('sin datos devuelve la inicial', () => {
    expect(validarConfig(null)).toEqual(CONFIG_INICIAL);
    expect(validarConfig('basura')).toEqual(CONFIG_INICIAL);
  });
  it('conserva los valores válidos', () => {
    const c = validarConfig({
      objetivo: 'comunicacion',
      metodo: 'dirigido',
      patron: 'binario',
      conRetroceso: true,
      intervaloMs: 900,
      vueltas: 3,
      volverAlInicio: false,
      layout: 'qwerty',
      reproduccion: 'tecla',
      vozNombre: 'Microsoft Elena',
      velocidadVoz: 1.2,
    });
    expect(c).toMatchObject({
      objetivo: 'comunicacion',
      metodo: 'dirigido',
      patron: 'binario',
      conRetroceso: true,
      intervaloMs: 900,
      vueltas: 3,
      volverAlInicio: false,
      layout: 'qwerty',
      reproduccion: 'tecla',
      vozNombre: 'Microsoft Elena',
      velocidadVoz: 1.2,
    });
  });
  it('tamaño de letra y contraste: valores por defecto y validación', () => {
    expect(CONFIG_INICIAL).toMatchObject({ tamanoLetra: 'auto', contraste: false });
    const ok = validarConfig({ tamanoLetra: 'grande', contraste: true, colorLetra: '#00FF00' });
    expect(ok).toMatchObject({ tamanoLetra: 'grande', contraste: true, colorLetra: '#00ff00' });
    const mal = validarConfig({ tamanoLetra: 'gigante', contraste: 'si', colorLetra: 'red; x:y' });
    expect(mal).toMatchObject({
      tamanoLetra: 'auto',
      contraste: false,
      colorLetra: CONFIG_INICIAL.colorLetra,
    });
  });
  it('volver al inicio luego de confirmar: por defecto sí, y solo acepta true o false', () => {
    expect(CONFIG_INICIAL.volverAlInicio).toBe(true);
    expect(validarConfig({ volverAlInicio: 'no' }).volverAlInicio).toBe(true);
    expect(validarConfig({ volverAlInicio: 0 }).volverAlInicio).toBe(true);
    expect(validarConfig({ volverAlInicio: false }).volverAlInicio).toBe(false);
  });
  it('descarta lo inválido campo por campo', () => {
    const c = validarConfig({
      objetivo: 'otro',
      metodo: 'x',
      patron: 'diagonal',
      intervaloMs: 10,
      vueltas: 99,
      layout: 'dvorak',
      velocidadVoz: 9,
    });
    expect(c).toEqual(CONFIG_INICIAL);
  });
});

describe('etiquetas de borrar y limpiar', () => {
  it('por defecto van con el nombre escrito', () => {
    expect(CONFIG_INICIAL.etiquetasAcciones).toBe('nombre');
    expect(validarConfig(null).etiquetasAcciones).toBe('nombre');
  });
  it('acepta nombre o ícono y descarta cualquier otra cosa', () => {
    expect(validarConfig({ etiquetasAcciones: 'icono' }).etiquetasAcciones).toBe('icono');
    expect(validarConfig({ etiquetasAcciones: 'nombre' }).etiquetasAcciones).toBe('nombre');
    expect(validarConfig({ etiquetasAcciones: 'emoji' }).etiquetasAcciones).toBe('nombre');
    expect(validarConfig({ etiquetasAcciones: 3 }).etiquetasAcciones).toBe('nombre');
  });
  it('se recuerda entre sesiones', () => {
    const storage = storageFalso();
    guardarConfig({ ...CONFIG_INICIAL, etiquetasAcciones: 'icono' }, storage);
    expect(cargarConfig(storage).etiquetasAcciones).toBe('icono');
  });
});

describe('pantalla táctil como pulsador', () => {
  it('por defecto no está elegida (se decide según el dispositivo) y filtra poco', () => {
    expect(CONFIG_INICIAL.toque).toBeNull();
    expect(CONFIG_INICIAL.toqueMantenerMs).toBe(0);
    expect(CONFIG_INICIAL.toqueEsperaMs).toBe(300);
  });
  it('conserva una elección válida, sea sí o no', () => {
    expect(validarConfig({ toque: true }).toque).toBe(true);
    expect(validarConfig({ toque: false }).toque).toBe(false);
  });
  it('conserva los tiempos que ofrece la interfaz', () => {
    const c = validarConfig({ toqueMantenerMs: 500, toqueEsperaMs: 1000 });
    expect(c).toMatchObject({ toqueMantenerMs: 500, toqueEsperaMs: 1000 });
  });
  it('descarta lo inválido', () => {
    const c = validarConfig({ toque: 'si', toqueMantenerMs: 123, toqueEsperaMs: -5 });
    expect(c.toque).toBeNull();
    expect(c.toqueMantenerMs).toBe(0);
    expect(c.toqueEsperaMs).toBe(300);
  });
});

describe('teclas guardadas', () => {
  it('acepta una asignación completa y sin repetidas', () => {
    const teclas = { avanzar: 'a', seleccionar: 's', retroceder: 'd', reproducir: 'f' };
    expect(validarConfig({ teclas }).teclas).toEqual(teclas);
  });
  it('si hay dos iguales vuelve a las de fábrica', () => {
    const teclas = { avanzar: 'a', seleccionar: 'a', retroceder: 'd', reproducir: 'f' };
    expect(validarConfig({ teclas }).teclas).toEqual(TECLAS_POR_DEFECTO);
  });
  it('si falta alguna o es inválida vuelve a las de fábrica', () => {
    expect(validarConfig({ teclas: { avanzar: 'a' } }).teclas).toEqual(TECLAS_POR_DEFECTO);
    const conEsc = { avanzar: 'escape', seleccionar: 's', retroceder: 'd', reproducir: 'f' };
    expect(validarConfig({ teclas: conEsc }).teclas).toEqual(TECLAS_POR_DEFECTO);
  });
  it('no comparte el objeto de fábrica', () => {
    const c = validarConfig(null);
    c.teclas.avanzar = 'z';
    expect(TECLAS_POR_DEFECTO.avanzar).toBe('k');
  });
});

describe('persistencia', () => {
  it('guarda y vuelve a leer', () => {
    const s = storageFalso();
    guardarConfig({ ...CONFIG_INICIAL, patron: 'vertical', intervaloMs: 1000 }, s);
    expect(cargarConfig(s)).toMatchObject({ patron: 'vertical', intervaloMs: 1000 });
  });
  it('un JSON roto no rompe nada', () => {
    expect(cargarConfig(storageFalso({ 'epe-barrido': '{no es json' }))).toEqual(CONFIG_INICIAL);
  });
  it('sin storage o con storage que falla, sigue andando', () => {
    const roto = /** @type {any} */ ({
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    });
    expect(cargarConfig(roto)).toEqual(CONFIG_INICIAL);
    expect(() => guardarConfig(CONFIG_INICIAL, roto)).not.toThrow();
    expect(cargarConfig(null)).toEqual(CONFIG_INICIAL);
  });
  it('solo guarda configuración: nunca texto escrito ni palabras', () => {
    const s = storageFalso();
    guardarConfig({ ...CONFIG_INICIAL, texto: 'Juan Pérez DNI 123', palabras: ['SECRETO'] }, s);
    const guardado = s.datos.get('epe-barrido');
    expect(guardado).not.toMatch(/Juan|SECRETO|palabras|texto/);
  });
});
