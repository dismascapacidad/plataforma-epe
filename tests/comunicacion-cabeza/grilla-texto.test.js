import { celdasTablero, ACCIONES } from '../../js/features/apps-epe/comunicacion-cabeza/grilla.js';
import {
  aplicarCelda,
  textoParaHablar,
} from '../../js/features/apps-epe/comunicacion-cabeza/texto.js';

describe('celdasTablero', () => {
  it('incluye 27 letras y 3 acciones, con ids únicos', () => {
    const c = celdasTablero();
    expect(c.filter((x) => x.tipo === 'letra')).toHaveLength(27);
    expect(c.filter((x) => x.tipo === 'accion').map((x) => x.valor)).toEqual([
      ACCIONES.ESPACIO,
      ACCIONES.BORRAR,
      ACCIONES.LIMPIAR,
    ]);
    expect(new Set(c.map((x) => x.id)).size).toBe(c.length);
  });
});

describe('aplicarCelda', () => {
  const L = (v) => ({ tipo: 'letra', valor: v });
  const A = (v) => ({ tipo: 'accion', valor: v });
  it('agrega letras', () => expect(aplicarCelda('ho', L('l')).texto).toBe('hol'));
  it('espacio: no inicial ni doble', () => {
    expect(aplicarCelda('', A(ACCIONES.ESPACIO)).texto).toBe('');
    expect(aplicarCelda('hola ', A(ACCIONES.ESPACIO)).texto).toBe('hola ');
    expect(aplicarCelda('hola', A(ACCIONES.ESPACIO)).texto).toBe('hola ');
  });
  it('borrar y limpiar', () => {
    expect(aplicarCelda('hola', A(ACCIONES.BORRAR)).texto).toBe('hol');
    expect(aplicarCelda('', A(ACCIONES.BORRAR)).texto).toBe('');
    expect(aplicarCelda('hola', A(ACCIONES.LIMPIAR)).texto).toBe('');
  });
  it('la barra de escritura habla solo si hay texto, y no lo toca', () => {
    const barra = { id: 'a-barra', tipo: 'barra', valor: 'barra' };
    expect(aplicarCelda('hola', barra)).toEqual({ texto: 'hola', hablar: true });
    expect(aplicarCelda('  ', barra).hablar).toBe(false);
    expect(aplicarCelda('', barra).hablar).toBe(false);
  });
  it('tope de largo', () => {
    expect(aplicarCelda('a'.repeat(500), L('b')).texto).toHaveLength(500);
  });
  it('textoParaHablar normaliza espacios', () => {
    expect(textoParaHablar('  hola   mundo ')).toBe('hola mundo');
  });
});
