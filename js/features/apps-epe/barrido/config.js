/**
 * config.js
 * Configuración de Barrido y su persistencia. localStorage siempre con
 * try/catch (mismo criterio que theme.js): sin storage, la app anda igual.
 *
 * Solo se guarda la CONFIGURACIÓN. Nunca el texto escrito en "Comunicación" ni
 * las palabras propias: pueden terminar con datos de una persona real.
 */
import { PATRONES } from './patrones.js';
import { normalizarColor } from '../_comun/contraste.js';
import { IDS_EVENTO, METODOS, TECLAS_POR_DEFECTO, validarTecla } from './eventos.js';
import {
  ESPERA_OPCIONES_MS,
  ESPERA_POR_DEFECTO_MS,
  MANTENER_OPCIONES_MS,
  MANTENER_POR_DEFECTO_MS,
} from '../_comun/toque.js';

const CLAVE = 'epe-barrido';

export const OBJETIVOS = ['copiar', 'comunicacion'];
export const NOMBRES_OBJETIVO = {
  copiar: 'Copiar una palabra',
  comunicacion: 'Comunicación',
};
export const DISPOSICIONES = ['abc', 'qwerty'];
/** Cómo se rotulan «borrar» y «limpiar» en el tablero. */
export const ETIQUETAS_ACCIONES = ['nombre', 'icono'];

/** Tamaños de letra del tablero. 'auto' es el de siempre; los demás son fijos. */
export const TAMANOS_LETRA = ['auto', 'chica', 'mediana', 'grande', 'muygrande'];
export const NOMBRES_TAMANO_LETRA = {
  auto: 'Automático',
  chica: 'Pequeña (45 % del alto)',
  mediana: 'Mediana (60 % del alto)',
  grande: 'Grande (75 % del alto)',
  muygrande: 'Muy grande (90 % del alto)',
};

/** Rango del intervalo del barrido automático (ms entre una opción y la siguiente). */
export const INTERVALO_MIN_MS = 400;
export const INTERVALO_MAX_MS = 3000;
export const VUELTAS_MIN = 1;
export const VUELTAS_MAX = 5;

/**
 * @typedef {{objetivo:string, metodo:string, patron:string, conRetroceso:boolean,
 *   intervaloMs:number, vueltas:number, volverAlInicio:boolean, layout:string, tamanoLetra:string, contraste:boolean,
 *   colorLetra:string, reproduccion:string,
 *   teclas:Record<string,string>, vozNombre:string|null, velocidadVoz:number,
 *   etiquetasAcciones:string, toque:boolean|null, toqueMantenerMs:number,
 *   toqueEsperaMs:number}} Config
 */

/** @type {Config} */
export const CONFIG_INICIAL = {
  objetivo: 'copiar', // 'copiar' | 'comunicacion'
  metodo: 'auto', // 'auto' | 'dirigido'
  patron: 'celda', // ver PATRONES
  conRetroceso: false, // solo en dirigido: suma el evento Retroceder
  intervaloMs: 1500, // solo en automático
  vueltas: 2, // veces que se recorre un grupo antes de volver al nivel de arriba
  volverAlInicio: true, // al confirmar una celda: true = vuelve al inicio, false = sigue desde ahí
  layout: 'abc', // 'abc' | 'qwerty'
  etiquetasAcciones: 'nombre', // 'nombre' (la palabra) | 'icono' (borrar y limpiar)
  tamanoLetra: 'auto', // ver TAMANOS_LETRA: cambia la letra, nunca el tamaño de las casillas
  contraste: false, // true: letra de un color elegido sobre el fondo de máximo contraste
  colorLetra: '#ffff00', // solo con contraste: `#rrggbb` (el fondo sale de acá)
  reproduccion: 'auto', // 'auto' (al completar la palabra) | 'tecla' (evento Reproducir)
  teclas: { ...TECLAS_POR_DEFECTO },
  vozNombre: null,
  velocidadVoz: 1,
  // Pantalla táctil como pulsador. null = nunca se eligió: se activa sola en
  // pantallas táctiles (ver main.js). Los dos tiempos filtran toques accidentales.
  toque: null,
  toqueMantenerMs: MANTENER_POR_DEFECTO_MS,
  toqueEsperaMs: ESPERA_POR_DEFECTO_MS,
};

/** Teclas guardadas: solo valen si son válidas y no hay dos eventos con la misma. */
function teclasValidas(t) {
  if (!t || typeof t !== 'object') return { ...TECLAS_POR_DEFECTO };
  /** @type {Record<string, string>} */
  const salida = {};
  for (const id of IDS_EVENTO) {
    const r = typeof t[id] === 'string' ? validarTecla(t[id]) : { ok: false };
    if (!r.ok) return { ...TECLAS_POR_DEFECTO };
    salida[id] = r.tecla;
  }
  if (new Set(Object.values(salida)).size !== IDS_EVENTO.length) return { ...TECLAS_POR_DEFECTO };
  return salida;
}

/** @returns {Config} */
export function validarConfig(c) {
  const salida = { ...CONFIG_INICIAL, teclas: { ...TECLAS_POR_DEFECTO } };
  if (!c || typeof c !== 'object') return salida;
  if (OBJETIVOS.includes(c.objetivo)) salida.objetivo = c.objetivo;
  if (METODOS.includes(c.metodo)) salida.metodo = c.metodo;
  if (PATRONES.includes(c.patron)) salida.patron = c.patron;
  if (typeof c.conRetroceso === 'boolean') salida.conRetroceso = c.conRetroceso;
  if (
    Number.isFinite(c.intervaloMs) &&
    c.intervaloMs >= INTERVALO_MIN_MS &&
    c.intervaloMs <= INTERVALO_MAX_MS
  ) {
    salida.intervaloMs = c.intervaloMs;
  }
  if (Number.isInteger(c.vueltas) && c.vueltas >= VUELTAS_MIN && c.vueltas <= VUELTAS_MAX) {
    salida.vueltas = c.vueltas;
  }
  if (typeof c.volverAlInicio === 'boolean') salida.volverAlInicio = c.volverAlInicio;
  if (DISPOSICIONES.includes(c.layout)) salida.layout = c.layout;
  if (TAMANOS_LETRA.includes(c.tamanoLetra)) salida.tamanoLetra = c.tamanoLetra;
  if (typeof c.contraste === 'boolean') salida.contraste = c.contraste;
  salida.colorLetra = normalizarColor(c.colorLetra) ?? CONFIG_INICIAL.colorLetra;
  if (ETIQUETAS_ACCIONES.includes(c.etiquetasAcciones)) {
    salida.etiquetasAcciones = c.etiquetasAcciones;
  }
  if (c.reproduccion === 'auto' || c.reproduccion === 'tecla') salida.reproduccion = c.reproduccion;
  if (typeof c.vozNombre === 'string') salida.vozNombre = c.vozNombre;
  if (Number.isFinite(c.velocidadVoz) && c.velocidadVoz >= 0.5 && c.velocidadVoz <= 1.6) {
    salida.velocidadVoz = c.velocidadVoz;
  }
  if (typeof c.toque === 'boolean') salida.toque = c.toque;
  if (MANTENER_OPCIONES_MS.includes(c.toqueMantenerMs)) salida.toqueMantenerMs = c.toqueMantenerMs;
  if (ESPERA_OPCIONES_MS.includes(c.toqueEsperaMs)) salida.toqueEsperaMs = c.toqueEsperaMs;
  salida.teclas = teclasValidas(c.teclas);
  return salida;
}

export function cargarConfig(storage = globalThis.localStorage) {
  try {
    const crudo = storage?.getItem(CLAVE);
    return validarConfig(crudo ? JSON.parse(crudo) : null);
  } catch {
    return validarConfig(null);
  }
}

export function guardarConfig(config, storage = globalThis.localStorage) {
  try {
    storage?.setItem(CLAVE, JSON.stringify(validarConfig(config)));
  } catch {
    /* sin storage: sigue funcionando sin recordar */
  }
}
