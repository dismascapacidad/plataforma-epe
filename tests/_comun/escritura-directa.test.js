import {
  accionDeTeclaDirecta,
  esCampoDeTexto,
} from '../../js/features/apps-epe/_comun/escritura-directa.js';

describe('escritura directa con el teclado', () => {
  it('Retroceso borra y Supr limpia', () => {
    expect(accionDeTeclaDirecta({ key: 'Backspace' })).toBe('borrar');
    expect(accionDeTeclaDirecta({ key: 'Delete' })).toBe('limpiar');
  });

  it('no hace nada con otras teclas', () => {
    for (const key of ['a', 'Enter', ' ', 'k', 'c', 'Escape', 'ArrowLeft', 'F9']) {
      expect(accionDeTeclaDirecta({ key })).toBeNull();
    }
  });

  it('con un modificador no cuenta (son atajos del navegador o del sistema)', () => {
    for (const mod of ['ctrlKey', 'altKey', 'shiftKey', 'metaKey']) {
      expect(accionDeTeclaDirecta({ key: 'Backspace', [mod]: true })).toBeNull();
      expect(accionDeTeclaDirecta({ key: 'Delete', [mod]: true })).toBeNull();
    }
  });

  it('no distingue mayúsculas en el nombre de la tecla', () => {
    expect(accionDeTeclaDirecta({ key: 'BACKSPACE' })).toBe('borrar');
  });

  it('un campo de texto conserva el uso normal de las teclas', () => {
    /** @type {any} */
    const campo = { closest: (sel) => (sel.includes('input') ? {} : null) };
    expect(esCampoDeTexto(campo)).toBe(true);
    expect(esCampoDeTexto(/** @type {any} */ ({ closest: () => null }))).toBe(false);
    expect(esCampoDeTexto(null)).toBe(false);
    expect(esCampoDeTexto(undefined)).toBe(false);
  });
});
