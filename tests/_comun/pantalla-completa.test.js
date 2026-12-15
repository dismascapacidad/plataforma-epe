import {
  alternar,
  entrar,
  esAtajo,
  estaEnPantallaCompleta,
  etiqueta,
  haySoporte,
  mensajeError,
  salir,
  ETIQUETA_ENTRAR,
  ETIQUETA_SALIR,
} from '../../js/features/apps-epe/_comun/pantalla-completa.js';

/** Un document de mentira: registra qué se pidió. */
function docFalso({ prefijo = false, activa = false, permitida = true, pedir = true } = {}) {
  const llamadas = [];
  const raiz = {};
  if (pedir) {
    const f = (...a) => {
      llamadas.push(['entrar', ...a]);
      return Promise.resolve();
    };
    if (prefijo) raiz.webkitRequestFullscreen = f;
    else raiz.requestFullscreen = f;
  }
  const doc = { documentElement: raiz, llamadas };
  if (prefijo) {
    doc.webkitFullscreenEnabled = permitida;
    doc.webkitFullscreenElement = activa ? raiz : null;
    doc.webkitExitFullscreen = () => {
      llamadas.push(['salir']);
      return undefined; // Safari viejo no devuelve promesa
    };
  } else {
    doc.fullscreenEnabled = permitida;
    doc.fullscreenElement = activa ? raiz : null;
    doc.exitFullscreen = () => {
      llamadas.push(['salir']);
      return Promise.resolve();
    };
  }
  return doc;
}

describe('soporte', () => {
  it('navegador estándar: hay soporte', () => expect(haySoporte(docFalso())).toBe(true));
  it('Safari con prefijo: hay soporte', () =>
    expect(haySoporte(docFalso({ prefijo: true }))).toBe(true));
  it('iPhone: no sabe pedirla, no hay soporte', () =>
    expect(haySoporte(docFalso({ pedir: false, permitida: false }))).toBe(false));
  it('marco que no la permite: no hay soporte', () =>
    expect(haySoporte(docFalso({ permitida: false }))).toBe(false));
  it('sin document: no hay soporte', () => {
    expect(haySoporte(null)).toBe(false);
    expect(haySoporte({})).toBe(false);
  });
});

describe('estado', () => {
  it('detecta si está en pantalla completa, con y sin prefijo', () => {
    expect(estaEnPantallaCompleta(docFalso())).toBe(false);
    expect(estaEnPantallaCompleta(docFalso({ activa: true }))).toBe(true);
    expect(estaEnPantallaCompleta(docFalso({ prefijo: true, activa: true }))).toBe(true);
  });
  it('los textos del botón cambian con el estado', () => {
    expect(etiqueta(false)).toBe(ETIQUETA_ENTRAR);
    expect(etiqueta(true)).toBe(ETIQUETA_SALIR);
    expect(ETIQUETA_ENTRAR).not.toBe(ETIQUETA_SALIR);
  });
});

describe('entrar, salir y alternar', () => {
  it('entrar pide la pantalla completa de toda la página, ocultando la barra del navegador', async () => {
    const doc = docFalso();
    await entrar(doc);
    expect(doc.llamadas).toEqual([['entrar', { navigationUI: 'hide' }]]);
  });
  it('con prefijo entra aunque no devuelva promesa', async () => {
    const doc = docFalso({ prefijo: true });
    await expect(entrar(doc)).resolves.toBeUndefined();
    expect(doc.llamadas).toEqual([['entrar']]);
  });
  it('salir funciona con y sin promesa', async () => {
    const a = docFalso({ activa: true });
    await salir(a);
    expect(a.llamadas).toEqual([['salir']]);
    const b = docFalso({ prefijo: true, activa: true });
    await expect(salir(b)).resolves.toBeUndefined();
    expect(b.llamadas).toEqual([['salir']]);
  });
  it('alternar entra si no está y sale si ya está', async () => {
    const fuera = docFalso();
    await alternar(fuera);
    expect(fuera.llamadas[0][0]).toBe('entrar');
    const dentro = docFalso({ activa: true });
    await alternar(dentro);
    expect(dentro.llamadas[0][0]).toBe('salir');
  });
  it('si el navegador rechaza el pedido, la promesa se rechaza (no se traga el error)', async () => {
    const doc = docFalso();
    doc.documentElement.requestFullscreen = () => Promise.reject(new Error('x'));
    await expect(entrar(doc)).rejects.toThrow('x');
  });
  it('si el pedido tira una excepción síncrona, también se rechaza', async () => {
    const doc = docFalso();
    doc.documentElement.requestFullscreen = () => {
      throw new TypeError('no');
    };
    await expect(entrar(doc)).rejects.toThrow('no');
  });
});

describe('atajo de teclado', () => {
  const ev = (o) => ({ key: 'Enter', altKey: true, ...o });
  it('Alt + Enter es el atajo', () => expect(esAtajo(ev({}))).toBe(true));
  it('Enter solo no lo es (lo usan las apps)', () =>
    expect(esAtajo(ev({ altKey: false }))).toBe(false));
  it('Alt + otra tecla no lo es', () => expect(esAtajo(ev({ key: 'f' }))).toBe(false));
  it('con otros modificadores no lo es', () => {
    expect(esAtajo(ev({ ctrlKey: true }))).toBe(false);
    expect(esAtajo(ev({ metaKey: true }))).toBe(false);
    expect(esAtajo(ev({ shiftKey: true }))).toBe(false);
  });
  it('mantenerlo apretado no lo repite', () => expect(esAtajo(ev({ repeat: true }))).toBe(false));
  it('un evento vacío no rompe', () => {
    expect(esAtajo(undefined)).toBe(false);
    expect(esAtajo({})).toBe(false);
  });
});

describe('mensajes de error', () => {
  it('rechazo por falta de gesto', () => {
    const m = mensajeError({ name: 'NotAllowedError' });
    expect(m).toMatch(/no permitió/);
    expect(mensajeError({ name: 'TypeError' })).toBe(m);
  });
  it('cualquier otro error', () => {
    expect(mensajeError(new Error('x'))).toMatch(/No se pudo/);
    expect(mensajeError(null)).toMatch(/No se pudo/);
  });
});
