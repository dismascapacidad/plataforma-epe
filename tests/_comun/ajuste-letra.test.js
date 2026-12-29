import {
  FRACCION_ALTO,
  MARGEN,
  ajustarLetra,
} from '../../js/features/apps-epe/_comun/ajuste-letra.js';

// Medidas parecidas a DM Sans negrita (en em): mayúscula de 0,70; Ñ con tilde
// de 0,88; W de 1,40 veces su alto de ancho.
const CAP = 0.7;
const LINEA = { asc: 0.992, desc: 0.31 };
const H = { izq: 0.03, der: 0.62, asc: CAP, desc: 0, adv: 0.7 };
const Ñ = { izq: 0.03, der: 0.62, asc: 0.88, desc: 0, adv: 0.7 };
const W = { izq: 0.01, der: 0.99, asc: CAP, desc: 0, adv: 1.0 };
const Q = { izq: 0.03, der: 0.68, asc: CAP, desc: 0.06, adv: 0.76 };

const letra = (glifo, caja, fraccion = FRACCION_ALTO.muygrande) =>
  ajustarLetra({ ...caja, fraccion, capEm: CAP, glifo, linea: LINEA });

/** Caja de la tinta resultante, en px, con el centro de la casilla en (0, 0). */
function cajaFinal(r, glifo) {
  const t = r.tamano * r.escala;
  // Posición de la tinta antes del desplazamiento: centrada la línea de la fuente.
  const arribaDelCentro = (LINEA.asc - LINEA.desc) / 2;
  return {
    alto: (glifo.asc + glifo.desc) * t,
    ancho: (glifo.izq + glifo.der) * t,
    centroY: -((glifo.asc - glifo.desc) / 2 - arribaDelCentro) * t + r.dy,
    centroX: ((glifo.der - glifo.izq) / 2 - glifo.adv / 2) * t + r.dx,
  };
}

describe('tamaño de la letra como fracción del alto', () => {
  it('Muy grande: una mayúscula mide el 90 % del alto de la casilla', () => {
    const caja = { ancho: 200, alto: 100 };
    const r = letra(H, caja);
    expect(r.tamano * CAP).toBeCloseTo(90, 6);
    expect(r.escala).toBe(1);
  });

  it.each(Object.entries(FRACCION_ALTO))('%s: la mayúscula mide %d del alto', (_n, f) => {
    const r = letra(H, { ancho: 300, alto: 120 }, f);
    expect(r.tamano * CAP).toBeCloseTo(f * 120, 6);
  });

  it('crece de a pasos: chica < mediana < grande < muy grande', () => {
    const v = Object.values(FRACCION_ALTO);
    expect([...v].sort((a, b) => a - b)).toEqual(v);
    expect(v[v.length - 1]).toBe(0.9);
  });

  it('la fracción se mide contra la casilla entera; el recorte, contra lo libre dentro del borde', () => {
    // Casilla de 98 px de alto con borde de 2 px: 94 px libres.
    const r = ajustarLetra({
      ancho: 200,
      alto: 98,
      anchoUtil: 196,
      altoUtil: 94,
      fraccion: 0.9,
      capEm: CAP,
      glifo: Ñ,
      linea: LINEA,
    });
    expect(r.tamano * CAP).toBeCloseTo(0.9 * 98, 6);
    expect(r.escala).toBeLessThan(1);
    expect((Ñ.asc + Ñ.desc) * r.tamano * r.escala).toBeCloseTo(MARGEN * 94, 6);
  });

  it('una letra que entra no se transforma (así todas comparten línea de base)', () => {
    expect(letra(H, { ancho: 200, alto: 100 })).toMatchObject({ escala: 1, dx: 0, dy: 0 });
  });
});

describe('las letras que no entran se reducen solo lo necesario', () => {
  const caja = { ancho: 89, alto: 98 };

  it('la Ñ (con tilde) se achica hasta entrar en el alto, con margen', () => {
    const r = letra(Ñ, caja);
    expect(r.escala).toBeLessThan(1);
    const f = cajaFinal(r, Ñ);
    expect(f.alto).toBeCloseTo(MARGEN * caja.alto, 6);
    expect(f.alto).toBeLessThanOrEqual(caja.alto);
  });

  it('la W se achica hasta entrar en el ancho, con margen', () => {
    const r = letra(W, caja);
    expect(r.escala).toBeLessThan(1);
    expect(cajaFinal(r, W).ancho).toBeCloseTo(MARGEN * caja.ancho, 6);
  });

  it('una vez reducidas, la tinta queda centrada en la casilla', () => {
    for (const g of [Ñ, W]) {
      const f = cajaFinal(letra(g, caja), g);
      expect(f.centroX).toBeCloseTo(0, 6);
      expect(f.centroY).toBeCloseTo(0, 6);
    }
  });

  it('la Q, con su cola, apenas se toca y sigue entrando', () => {
    const r = letra(Q, { ancho: 200, alto: 100 });
    expect(r.escala).toBeGreaterThan(0.95);
    expect(cajaFinal(r, Q).alto).toBeLessThanOrEqual(MARGEN * 100 + 1e-9);
  });

  it('en una casilla muy angosta ninguna letra se sale', () => {
    for (const g of [H, Ñ, W, Q]) {
      const f = cajaFinal(letra(g, { ancho: 40, alto: 100 }), g);
      expect(f.ancho).toBeLessThanOrEqual(40 + 1e-9);
      expect(f.alto).toBeLessThanOrEqual(100 + 1e-9);
    }
  });

  it('con tamaños menores casi nada necesita reducirse', () => {
    expect(letra(H, { ancho: 89, alto: 98 }, FRACCION_ALTO.grande).escala).toBe(1);
    expect(letra(Ñ, { ancho: 89, alto: 98 }, FRACCION_ALTO.mediana).escala).toBe(1);
  });
});
