/**
 * main.js
 * App EpE — Comunicación - Barrido.
 *
 * Para qué sirve: que un profesional de rehabilitación practique con una
 * persona los distintos modos de barrido (el foco recorre las opciones del
 * tablero y la persona confirma con eventos de entrada), con dos objetivos:
 * copiar una palabra, o comunicarse escribiendo texto libre que se dice en voz
 * alta.
 *
 * Este archivo solo une piezas (DOM, voz, storage, widget del dispositivo). La
 * lógica está en módulos puros con tests: patrones, motor, eventos, config,
 * tablero, objetivos y toque.
 *
 * Los eventos de entrada llegan por teclas (teclado o dispositivo que emula un
 * teclado) o, si se elige, por la pantalla táctil (ver _comun/toque.js).
 */
import { aplicarCelda, textoParaHablar } from '../comunicacion-cabeza/texto.js';
import { ordenarVoces, elegirVoz } from '../_comun/voz.js';
import { crearVoz } from '../_comun/voz-web.js';
import {
  cargarConfig,
  guardarConfig,
  INTERVALO_MIN_MS,
  INTERVALO_MAX_MS,
  NOMBRES_TAMANO_LETRA,
  TAMANOS_LETRA,
} from './config.js';
import { NEGRO, evaluarContraste, normalizarColor } from '../_comun/contraste.js';
import { FRACCION_ALTO, ajustarLetra } from '../_comun/ajuste-letra.js';
import { NOMBRES_PATRON, PATRONES, construirArbol } from './patrones.js';
import { crearMotor } from './motor.js';
import {
  ID_BORRAR,
  ID_BORRAR_FINAL,
  ID_LIMPIAR,
  celdasBarrido,
  medirBarrido,
  posicionesDeEscaneo,
} from '../_comun/tablero.js';
import {
  IDS_EVENTO,
  NOMBRES_EVENTO,
  accionDeTeclaDirecta,
  asignarTecla,
  descripcionEvento,
  entradasParaDispositivo,
  etiquetaTecla,
  eventoDeTecla,
  eventosActivos,
  validarTecla,
} from './eventos.js';
import { crearPractica, evaluarCopia, palabraDesdeTexto } from './objetivos.js';
import {
  ESPERA_OPCIONES_MS,
  MANTENER_OPCIONES_MS,
  crearFiltroToque,
  zonaDeToque,
  zonasToque,
} from '../_comun/toque.js';

const GAP = 8;
const CELDA_MIN = 60;

/** Widget "Configurar dispositivo" (script propio; puede no haber cargado). */
function dispositivoWidget() {
  return /** @type {any} */ (window).EpeConfigurarDispositivo;
}

function iniciar(raiz) {
  const q = (s) => raiz.querySelector(s);
  const el = {
    config: q('[data-bar-config]'),
    empezar: q('[data-bar-empezar]'),
    objetivoRadios: Array.from(raiz.querySelectorAll('[name=bar-objetivo]')),
    metodoRadios: Array.from(raiz.querySelectorAll('[name=bar-metodo]')),
    bloqueCopiar: q('[data-bar-bloque-copiar]'),
    avisoPrivacidad: q('[data-bar-aviso-privacidad]'),
    palabra: q('[data-bar-palabra]'),
    reproduccion: q('[data-bar-reproduccion]'),
    abrirPalabras: q('[data-bar-abrir-palabras]'),
    abrirApariencia: q('[data-bar-abrir-apariencia]'),
    modalApariencia: q('[data-bar-modal-apariencia]'),
    cerrarApariencia: q('[data-bar-cerrar-apariencia]'),
    tamanoLetra: q('[data-bar-tamano-letra]'),
    contraste: q('[data-bar-contraste]'),
    contrasteOpciones: q('[data-bar-contraste-opciones]'),
    colorLetra: q('[data-bar-color-letra]'),
    contrasteInfo: q('[data-bar-contraste-info]'),
    previa: q('[data-bar-previa]'),
    notaMetodo: q('[data-bar-nota-metodo]'),
    patron: q('[data-bar-patron]'),
    retrocesoWrap: q('[data-bar-retroceso-wrap]'),
    retroceso: q('[data-bar-retroceso]'),
    velocidadWrap: q('[data-bar-velocidad-wrap]'),
    velocidad: q('[data-bar-velocidad]'),
    velocidadOut: q('[data-bar-velocidad-out]'),
    vueltas: q('[data-bar-vueltas]'),
    volverInicio: q('[data-bar-volver-inicio]'),
    eventos: q('[data-bar-eventos]'),
    avisoTeclas: q('[data-bar-aviso-teclas]'),
    btnDispositivo: q('[data-configurar-dispositivo]'),
    btnRestaurar: q('[data-restaurar-dispositivo]'),
    layout: q('[data-bar-layout]'),
    etiquetas: q('[data-bar-etiquetas]'),
    voz: q('[data-bar-voz]'),
    vozVel: q('[data-bar-voz-vel]'),
    vozVelOut: q('[data-bar-voz-vel-out]'),
    probarVoz: q('[data-bar-probar-voz]'),
    vozAviso: q('[data-bar-voz-aviso]'),
    modalPalabras: q('[data-bar-modal-palabras]'),
    palabraNueva: q('[data-bar-palabra-nueva]'),
    palabraAgregar: q('[data-bar-palabra-agregar]'),
    palabraAviso: q('[data-bar-palabra-aviso]'),
    cerrarPalabras: q('[data-bar-cerrar-palabras]'),
    bloqueObjetivo: q('[data-bar-bloque-objetivo]'),
    objetivo: q('[data-bar-objetivo]'),
    texto: null, // el <span> de la barra de escritura; se crea con el tablero
    estado: q('[data-bar-estado]'),
    grilla: q('[data-bar-grilla]'),
    volver: Array.from(raiz.querySelectorAll('[data-volver-apps]')),
    toque: q('[data-bar-toque]'),
    notaToque: q('[data-bar-nota-toque]'),
    toqueOpciones: q('[data-bar-toque-opciones]'),
    toqueMantener: q('[data-bar-toque-mantener]'),
    toqueEspera: q('[data-bar-toque-espera]'),
    teclasDetalle: q('[data-bar-teclas-detalle]'),
    capaToque: q('[data-bar-capa-toque]'),
    reabrir: q('[data-bar-reabrir]'),
  };

  const config = cargarConfig();
  const voz = crearVoz();
  const practica = crearPractica();
  const coma = (n, d = 1) => n.toFixed(d).replace('.', ',');

  const st = {
    jugando: false,
    iniciado: false,
    bloqueado: false, // mientras se dice la palabra completa: no se aceptan eventos
    texto: '',
    celdas: celdasBarrido(config.layout),
    posiciones: [],
    firma: '',
    motor: null,
    timer: null,
    capturando: null, // id del evento cuya tecla se está asignando
    restaurarDispositivo: null,
  };
  const celdaEls = new Map();

  const copiando = () => config.objetivo === 'copiar';
  /** Eventos que hacen falta ahora. Reproducir solo existe al copiar una palabra. */
  const activos = () =>
    eventosActivos({
      metodo: config.metodo,
      conRetroceso: config.conRetroceso,
      reproduccion: copiando() ? config.reproduccion : 'auto',
    });

  // La pantalla es el pulsador si se eligió así; si nunca se eligió, solo en pantallas táctiles.
  const esTactil = !!window.matchMedia?.('(pointer: coarse)').matches;
  const toqueActivo = () => config.toque ?? esTactil;

  function avisoTemporal(texto, ms = 2500) {
    el.estado.textContent = texto;
    setTimeout(() => {
      if (el.estado.textContent === texto) el.estado.textContent = '';
    }, ms);
  }

  // ── Tablero ─────────────────────────────────────────────────────────────
  // Íconos de las acciones (trazos SVG de 24x24). Se arman con createElementNS:
  // nada de innerHTML.
  const TRAZOS_BORRAR = [
    'M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z',
    'M17.5 9.5l-5 5',
    'M12.5 9.5l5 5',
  ];
  const ICONOS = {
    [ID_BORRAR]: TRAZOS_BORRAR,
    [ID_BORRAR_FINAL]: TRAZOS_BORRAR,
    [ID_LIMPIAR]: ['M3 6h18', 'M8 6V4h8v2', 'M6 6l1 14h10l1-14', 'M10 10v6', 'M14 10v6'],
  };

  function crearIcono(id) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'epe-barrido-icono');
    svg.setAttribute('aria-hidden', 'true');
    ICONOS[id].forEach((trazo) => {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', trazo);
      svg.appendChild(path);
    });
    return svg;
  }

  function construirTablero() {
    el.grilla.innerHTML = '';
    celdaEls.clear();
    st.celdas.forEach((c) => {
      const d = document.createElement('div');
      d.className = 'epe-barrido-celda';
      d.dataset.id = c.id;
      d.dataset.tipo = c.tipo;
      if (c.tipo === 'barra') {
        // La barra de escritura: muestra lo escrito; seleccionarla lo dice en voz alta.
        d.setAttribute('role', 'group');
        d.setAttribute('aria-label', 'Barra de escritura. Al seleccionarla se escucha lo escrito.');
        const t = document.createElement('span');
        t.className = 'epe-barrido-texto';
        t.setAttribute('aria-live', 'polite');
        d.appendChild(t);
        el.texto = t;
      } else if (config.etiquetasAcciones === 'icono' && ICONOS[c.id]) {
        d.setAttribute('role', 'img');
        d.setAttribute('aria-label', c.etiqueta);
        d.appendChild(crearIcono(c.id));
      } else {
        const s = document.createElement('span');
        s.textContent = c.etiqueta;
        d.appendChild(s);
      }
      el.grilla.appendChild(d);
      celdaEls.set(c.id, d);
    });
    st.firma = '';
    renderTexto();
  }

  function acomodarTablero() {
    const info = medirBarrido({
      layout: config.layout,
      ancho: el.grilla.clientWidth,
      alto: el.grilla.clientHeight,
      celdaMin: CELDA_MIN,
      gap: GAP,
    });
    st.posiciones = info.posiciones;
    info.posiciones.forEach((p) => {
      const d = celdaEls.get(p.id);
      if (!d) return;
      d.style.gridColumn = `${p.col} / span ${p.cols}`;
      d.style.gridRow = String(p.fila);
    });
    el.grilla.style.gridTemplateColumns = `repeat(${info.cols}, minmax(0, 1fr))`;
    el.grilla.style.gridTemplateRows = `repeat(${info.filas}, minmax(0, 1fr))`;
    // Si la forma del tablero cambió, los grupos de filas y columnas ya no valen.
    const firma = `${config.layout}|${info.cols}|${info.filas}`;
    if (firma !== st.firma) {
      st.firma = firma;
      reconstruirMotor();
    }
    ajustarLetras();
    if (el.texto) el.texto.scrollTop = el.texto.scrollHeight;
  }

  // ── Barrido ─────────────────────────────────────────────────────────────
  function reconstruirMotor() {
    if (!st.posiciones.length) return;
    st.motor = crearMotor({
      arbol: construirArbol(config.patron, posicionesDeEscaneo(st.posiciones)),
      vueltas: config.vueltas,
      volverAlInicio: config.volverAlInicio,
    });
    resaltar();
    reiniciarTimer();
  }

  function resaltar() {
    celdaEls.forEach((d) => d.classList.remove('is-resaltada', 'is-grupo'));
    if (!st.motor || !st.jugando) return;
    const e = st.motor.estado();
    (e.grupo ?? []).forEach((id) => celdaEls.get(id)?.classList.add('is-grupo'));
    e.opcion.forEach((id) => celdaEls.get(id)?.classList.add('is-resaltada'));
  }

  function pararTimer() {
    if (st.timer) clearInterval(st.timer);
    st.timer = null;
  }

  /** Automático: el foco avanza solo, con el intervalo completo en cada paso. */
  function reiniciarTimer() {
    pararTimer();
    if (!st.jugando || config.metodo !== 'auto' || !st.motor) return;
    st.timer = setInterval(() => {
      if (st.bloqueado) return;
      const r = st.motor.avanzar();
      resaltar();
      if (r.tipo === 'sube') reiniciarTimer();
    }, config.intervaloMs);
  }

  function alEvento(id) {
    if (!st.jugando || st.bloqueado || !st.motor) return;
    if (id === 'avanzar') {
      st.motor.avanzar();
      resaltar();
    } else if (id === 'retroceder') {
      st.motor.retroceder();
      resaltar();
    } else if (id === 'seleccionar') {
      const r = st.motor.seleccionar();
      if (r.tipo === 'celda') elegir(r.id);
      resaltar();
      // Cada selección da de nuevo el tiempo completo de reacción.
      if (config.metodo === 'auto') reiniciarTimer();
    } else if (id === 'reproducir') {
      accionHablar();
    }
  }

  // ── Texto y objetivos ───────────────────────────────────────────────────
  function renderObjetivo() {
    el.objetivo.innerHTML = '';
    if (!copiando()) return;
    const ev = evaluarCopia(st.texto, practica.actual());
    ev.letras.forEach((l) => {
      const s = document.createElement('span');
      s.className = 'epe-barrido-letra-objetivo';
      if (l.estado === 'correcta') s.classList.add('is-correcta');
      if (l.estado === 'incorrecta') s.classList.add('is-incorrecta');
      s.textContent = l.letra === ' ' ? '␣' : l.letra;
      el.objetivo.appendChild(s);
    });
  }

  function renderTexto() {
    if (el.texto) {
      el.texto.textContent = copiando() ? st.texto.toUpperCase() : st.texto;
      // Si el texto no entra, queda a la vista el final (lo último que se escribió).
      el.texto.scrollTop = el.texto.scrollHeight;
    }
    renderObjetivo();
  }

  function destellar(id) {
    const d = celdaEls.get(id);
    if (!d) return;
    d.classList.add('is-elegida');
    setTimeout(() => d.classList.remove('is-elegida'), 220);
  }

  function elegir(id) {
    const celda = st.celdas.find((c) => c.id === id);
    if (!celda) return;
    // La barra de escritura: seleccionarla dice lo escrito (y, si la palabra está completa, sigue).
    if (celda.tipo === 'barra') {
      destellar(id);
      accionHablar();
      return;
    }
    const r = aplicarCelda(st.texto, celda);
    st.texto = r.texto;
    renderTexto();
    destellar(id);
    if (r.hablar) accionHablar();
    else comprobarCopia();
  }

  function copiaCompleta() {
    return copiando() && evaluarCopia(st.texto, practica.actual()).completa;
  }

  function comprobarCopia() {
    if (!copiaCompleta()) {
      if (el.estado.classList.contains('is-exito')) limpiarEstado();
      return;
    }
    if (config.reproduccion === 'auto') {
      completarPalabra();
    } else {
      el.estado.classList.add('is-exito');
      el.estado.textContent =
        '¡Listo! Usá el evento «Reproducir» (o seleccioná la barra de escritura) para escucharla y seguir.';
    }
  }

  function limpiarEstado() {
    el.estado.textContent = '';
    el.estado.classList.remove('is-exito');
  }

  /** Palabra completa: se dice con su pronunciación y recién ahí pasa a la próxima. */
  function completarPalabra() {
    st.bloqueado = true;
    el.estado.classList.add('is-exito');
    el.estado.textContent = '¡Listo! Copiaste la palabra completa.';
    decir(practica.actual().pronunciacion, pasarALaSiguiente);
  }

  function pasarALaSiguiente() {
    practica.siguiente();
    st.texto = '';
    st.bloqueado = false;
    limpiarEstado();
    renderPalabras();
    renderTexto();
    if (st.motor) st.motor.reiniciar();
    resaltar();
    reiniciarTimer();
  }

  /** Barra de escritura / evento Reproducir: dice lo escrito; si la palabra está completa, además sigue. */
  function accionHablar() {
    if (copiaCompleta()) {
      completarPalabra();
      return;
    }
    decir(st.texto);
  }

  // ── Voz ─────────────────────────────────────────────────────────────────
  // Sin una voz elegida a propósito se prefiere una local: las voces "online"
  // mandan el texto a un servicio externo, y en Comunicación el texto es libre.
  function opcionesVoz() {
    return {
      nombrePreferido: el.voz.value || config.vozNombre,
      sinRed: config.vozNombre === null || !navigator.onLine,
    };
  }

  function vozActual() {
    return elegirVoz(voz.listarVoces(), opcionesVoz());
  }

  function avisoVoz() {
    const v = vozActual();
    el.vozAviso.classList.remove('is-alerta');
    el.vozAviso.textContent =
      v && !v.localService
        ? 'Esta voz necesita internet: lo que se diga se envía al servicio de voz del navegador.'
        : '';
  }

  function cargarVoces() {
    const lista = ordenarVoces(voz.listarVoces());
    el.voz.innerHTML = '';
    lista.forEach((v) => {
      const o = document.createElement('option');
      o.value = v.name;
      o.textContent = `${v.name} (${v.lang}${v.localService ? '' : ', requiere internet'})`;
      el.voz.appendChild(o);
    });
    if (lista.length === 0) {
      el.vozAviso.textContent = voz.disponible
        ? 'No se encontraron voces en español en este equipo.'
        : 'Este navegador no tiene texto a voz.';
      el.vozAviso.classList.add('is-alerta');
      return;
    }
    const elegida = elegirVoz(lista, {
      nombrePreferido: config.vozNombre,
      sinRed: config.vozNombre === null || !navigator.onLine,
    });
    if (elegida) el.voz.value = elegida.name;
    avisoVoz();
  }

  /** Dice `texto`; `alTerminar` se llama una sola vez (termine bien, falle o tarde de más). */
  function decir(texto, alTerminar) {
    const t = textoParaHablar(texto);
    if (!t) {
      alTerminar?.();
      return;
    }
    let hecho = false;
    let seguro = 0;
    const fin = () => {
      if (hecho) return;
      hecho = true;
      clearTimeout(seguro);
      alTerminar?.();
    };
    if (alTerminar) seguro = window.setTimeout(fin, Math.max(3000, t.length * 400 + 2500));
    voz.hablar(t, {
      voz: vozActual(),
      velocidad: config.velocidadVoz,
      alEmpezar: () => {
        if (!el.estado.classList.contains('is-exito')) el.estado.textContent = 'Hablando…';
      },
      alTerminar: () => {
        if (el.estado.textContent === 'Hablando…') el.estado.textContent = '';
        fin();
      },
      alFallar: (m) => {
        avisoTemporal(m, 5000);
        fin();
      },
    });
  }

  voz.alCambiarVoces(cargarVoces);

  // ── Interfaz de preparación ──────────────────────────────────────────────
  const intervaloASlider = (ms) => INTERVALO_MIN_MS + INTERVALO_MAX_MS - ms;
  const sliderAIntervalo = (v) => INTERVALO_MIN_MS + INTERVALO_MAX_MS - v;

  function renderPalabras() {
    el.palabra.innerHTML = '';
    practica.lista().forEach((p) => {
      const o = document.createElement('option');
      o.value = p.escritura;
      o.textContent = p.pronunciacion;
      el.palabra.appendChild(o);
    });
    el.palabra.value = practica.actual().escritura;
  }

  function renderEventos() {
    el.eventos.innerHTML = '';
    activos().forEach((id) => {
      const fila = document.createElement('div');
      fila.className = 'epe-barrido-evento';
      const texto = document.createElement('div');
      const nombre = document.createElement('strong');
      nombre.textContent = NOMBRES_EVENTO[id];
      const desc = document.createElement('small');
      desc.textContent = descripcionEvento(id, config.metodo);
      texto.append(nombre, desc);
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'epe-barrido-tecla-boton';
      boton.dataset.evento = id;
      if (st.capturando === id) {
        boton.classList.add('is-capturando');
        boton.textContent = 'Presioná una tecla…';
      } else {
        boton.textContent = etiquetaTecla(config.teclas[id]);
        boton.setAttribute(
          'aria-label',
          `${NOMBRES_EVENTO[id]}: tecla ${etiquetaTecla(config.teclas[id])}. Cambiar.`,
        );
      }
      boton.addEventListener('click', () => empezarCaptura(id));
      fila.append(texto, boton);
      el.eventos.appendChild(fila);
    });
  }

  function empezarCaptura(id) {
    st.capturando = id;
    el.avisoTeclas.classList.remove('is-alerta');
    el.avisoTeclas.textContent = 'Presioná la tecla nueva. Esc cancela.';
    renderEventos();
    el.eventos.querySelector(`[data-evento="${id}"]`)?.focus();
  }

  function terminarCaptura(mensaje = '', alerta = false) {
    const id = st.capturando;
    st.capturando = null;
    el.avisoTeclas.classList.toggle('is-alerta', alerta);
    el.avisoTeclas.textContent = mensaje;
    renderEventos();
    if (id) el.eventos.querySelector(`[data-evento="${id}"]`)?.focus();
  }

  function aplicarConfigAlDom() {
    el.objetivoRadios.forEach((r) => (r.checked = r.value === config.objetivo));
    el.metodoRadios.forEach((r) => (r.checked = r.value === config.metodo));
    el.reproduccion.value = config.reproduccion;
    el.patron.value = config.patron;
    el.retroceso.checked = config.conRetroceso;
    el.velocidad.value = String(intervaloASlider(config.intervaloMs));
    el.vueltas.value = String(config.vueltas);
    el.volverInicio.checked = config.volverAlInicio;
    el.layout.value = config.layout;
    el.etiquetas.value = config.etiquetasAcciones;
    el.tamanoLetra.value = config.tamanoLetra;
    el.contraste.checked = config.contraste;
    el.colorLetra.value = config.colorLetra;
    aplicarApariencia();
    el.vozVel.value = String(config.velocidadVoz);
    el.toqueMantener.value = String(config.toqueMantenerMs);
    el.toqueEspera.value = String(config.toqueEsperaMs);
    // Con la pantalla como pulsador, las teclas pasan a segundo plano (plegadas).
    el.teclasDetalle.open = !toqueActivo();
    actualizarVisibilidad();
  }

  function actualizarVisibilidad() {
    const auto = config.metodo === 'auto';
    el.bloqueCopiar.hidden = !copiando();
    el.avisoPrivacidad.hidden = copiando();
    el.retrocesoWrap.hidden = auto;
    el.velocidadWrap.hidden = !auto;
    el.notaMetodo.textContent = auto
      ? 'El foco avanza solo y un evento de entrada confirma.'
      : 'Un evento mueve el foco y otro confirma (y, si querés, un tercero retrocede).';
    el.velocidadOut.textContent = `pasa cada ${coma(config.intervaloMs / 1000)} s`;
    el.vozVelOut.textContent = `${coma(config.velocidadVoz)}×`;
    el.bloqueObjetivo.hidden = !copiando();
    el.btnDispositivo.hidden = activos().length === 0;
    el.toque.checked = toqueActivo();
    el.toqueOpciones.hidden = !toqueActivo();
    el.notaToque.textContent = notaToque();
    renderEventos();
    renderCapaToque();
  }

  // ── Pantalla táctil como pulsador ────────────────────────────────────────
  function notaToque() {
    if (!toqueActivo()) return '';
    const zonas = zonasToque(activos());
    if (zonas.length === 1) {
      return `Un toque en cualquier parte de la pantalla es «${NOMBRES_EVENTO[zonas[0]]}».`;
    }
    const detalle = zonas.map((id) => NOMBRES_EVENTO[id]).join(', ');
    return `La pantalla se divide en franjas. De izquierda a derecha: ${detalle}.`;
  }

  function renderCapaToque() {
    el.capaToque.innerHTML = '';
    zonasToque(activos()).forEach((id) => {
      const f = document.createElement('div');
      f.className = 'epe-barrido-franja';
      f.dataset.zona = id;
      el.capaToque.appendChild(f);
    });
    actualizarCapaToque();
  }

  /** La capa solo existe mientras se juega con la pantalla como pulsador. */
  function actualizarCapaToque() {
    const visible = st.jugando && toqueActivo();
    el.capaToque.hidden = !visible;
    el.reabrir.hidden = !visible;
  }

  function destellarFranja(id) {
    const f = el.capaToque.querySelector(`[data-zona="${id}"]`);
    if (!f) return;
    f.classList.add('is-activa');
    setTimeout(() => f.classList.remove('is-activa'), 160);
  }

  const filtroToque = crearFiltroToque({
    leer: () => ({ mantenerMs: config.toqueMantenerMs, esperaMs: config.toqueEsperaMs }),
    alActivar: (id) => {
      destellarFranja(id);
      alEvento(id);
    },
  });

  el.capaToque.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    ev.preventDefault();
    // Captura el puntero para recibir siempre el pointerup, aunque se salga del área.
    try {
      el.capaToque.setPointerCapture(ev.pointerId);
    } catch {
      /* sin captura sigue andando */
    }
    const r = el.capaToque.getBoundingClientRect();
    filtroToque.apoyar(zonaDeToque(ev.clientX - r.left, r.width, zonasToque(activos())));
  });
  el.capaToque.addEventListener('pointerup', () => filtroToque.soltar());
  el.capaToque.addEventListener('pointercancel', () => filtroToque.cancelar());
  el.capaToque.addEventListener('lostpointercapture', () => filtroToque.cancelar());
  // Safari de iPhone hace zoom con dos toques rápidos aunque haya touch-action.
  // Los toques se leen con pointer events, así que acá se cancela el gesto propio
  // del navegador (zoom por doble toque y clic sintético). Solo con un dedo: el
  // zoom con dos dedos queda disponible. touchend/touchcancel también sueltan el
  // toque, por si el navegador no avisara con pointerup.
  const cortarGesto = (ev) => {
    if (ev.cancelable && ev.touches.length <= 1) ev.preventDefault();
  };
  el.capaToque.addEventListener('touchstart', cortarGesto, { passive: false });
  el.capaToque.addEventListener(
    'touchend',
    (ev) => {
      cortarGesto(ev);
      filtroToque.soltar();
    },
    { passive: false },
  );
  el.capaToque.addEventListener('touchcancel', () => filtroToque.cancelar());
  // Que una pulsación larga no abra el menú contextual del navegador.
  el.capaToque.addEventListener('contextmenu', (ev) => ev.preventDefault());

  function guardarYActualizar() {
    guardarConfig(config);
    actualizarVisibilidad();
  }

  PATRONES.forEach((p) => {
    const o = document.createElement('option');
    o.value = p;
    o.textContent = NOMBRES_PATRON[p];
    el.patron.appendChild(o);
  });

  const etiquetaTiempo = (ms, cero) => (ms === 0 ? cero : `${coma(ms / 1000)} s`);
  MANTENER_OPCIONES_MS.forEach((ms) => {
    const o = document.createElement('option');
    o.value = String(ms);
    o.textContent = etiquetaTiempo(ms, 'Sin mínimo');
    el.toqueMantener.appendChild(o);
  });
  ESPERA_OPCIONES_MS.forEach((ms) => {
    const o = document.createElement('option');
    o.value = String(ms);
    o.textContent = etiquetaTiempo(ms, 'Sin espera');
    el.toqueEspera.appendChild(o);
  });
  el.toque.addEventListener('change', () => {
    config.toque = el.toque.checked;
    el.teclasDetalle.open = !toqueActivo();
    guardarYActualizar();
  });
  el.toqueMantener.addEventListener('change', () => {
    config.toqueMantenerMs = Number(el.toqueMantener.value);
    guardarConfig(config);
  });
  el.toqueEspera.addEventListener('change', () => {
    config.toqueEsperaMs = Number(el.toqueEspera.value);
    guardarConfig(config);
  });

  el.objetivoRadios.forEach((r) =>
    r.addEventListener('change', () => {
      if (!r.checked) return;
      config.objetivo = r.value;
      st.texto = '';
      limpiarEstado();
      guardarYActualizar();
      renderTexto();
    }),
  );
  el.metodoRadios.forEach((r) =>
    r.addEventListener('change', () => {
      if (!r.checked) return;
      config.metodo = r.value;
      guardarYActualizar();
      st.motor?.reiniciar();
      reiniciarTimer();
    }),
  );
  el.patron.addEventListener('change', () => {
    config.patron = el.patron.value;
    guardarConfig(config);
    reconstruirMotor();
  });
  el.retroceso.addEventListener('change', () => {
    config.conRetroceso = el.retroceso.checked;
    guardarYActualizar();
  });
  el.velocidad.addEventListener('input', () => {
    config.intervaloMs = sliderAIntervalo(Number(el.velocidad.value));
    guardarYActualizar();
    reiniciarTimer();
  });
  el.vueltas.addEventListener('change', () => {
    config.vueltas = Number(el.vueltas.value);
    guardarConfig(config);
    reconstruirMotor();
  });
  el.volverInicio.addEventListener('change', () => {
    config.volverAlInicio = el.volverInicio.checked;
    guardarConfig(config);
    reconstruirMotor();
  });
  el.reproduccion.addEventListener('change', () => {
    config.reproduccion = el.reproduccion.value;
    guardarYActualizar();
  });
  el.layout.addEventListener('change', () => {
    config.layout = el.layout.value;
    guardarConfig(config);
    st.celdas = celdasBarrido(config.layout);
    construirTablero();
    acomodarTablero();
  });
  el.etiquetas.addEventListener('change', () => {
    config.etiquetasAcciones = el.etiquetas.value;
    guardarConfig(config);
    construirTablero();
    acomodarTablero();
  });
  el.palabra.addEventListener('change', () => {
    practica.elegir(el.palabra.value);
    st.texto = '';
    limpiarEstado();
    renderTexto();
  });
  el.voz.addEventListener('change', () => {
    config.vozNombre = el.voz.value;
    guardarConfig(config);
    avisoVoz();
  });
  el.vozVel.addEventListener('input', () => {
    config.velocidadVoz = Number(el.vozVel.value);
    guardarYActualizar();
  });
  el.probarVoz.addEventListener('click', () => {
    voz.hablar('Hola, esta es la voz de Comunicación Barrido.', {
      voz: vozActual(),
      velocidad: config.velocidadVoz,
      alFallar: (m) => {
        el.vozAviso.textContent = m;
        el.vozAviso.classList.add('is-alerta');
      },
    });
  });

  // ── Tamaño de la letra y contraste ───────────────────────────────────────
  TAMANOS_LETRA.forEach((t) => {
    const o = document.createElement('option');
    o.value = t;
    o.textContent = NOMBRES_TAMANO_LETRA[t];
    el.tamanoLetra.appendChild(o);
  });

  /**
   * Pinta el tamaño y el contraste en un nodo (el tablero o la vista previa).
   * Los colores van por variables CSS y salen de `evaluarContraste`, que solo
   * acepta `#rrggbb`: nunca se arma texto de estilo con lo que llega de afuera.
   * @param {HTMLElement} nodo
   */
  function pintarApariencia(nodo) {
    if (config.tamanoLetra === 'auto') nodo.removeAttribute('data-letra');
    else nodo.setAttribute('data-letra', config.tamanoLetra);
    const ev = config.contraste ? evaluarContraste(config.colorLetra) : null;
    if (ev) {
      nodo.setAttribute('data-contraste', 'si');
      nodo.style.setProperty('--bar-letra', ev.letra);
      nodo.style.setProperty('--bar-fondo', ev.fondo);
    } else {
      nodo.removeAttribute('data-contraste');
      nodo.style.removeProperty('--bar-letra');
      nodo.style.removeProperty('--bar-fondo');
    }
    return ev;
  }

  // Medidas de la tinta de cada letra, con la fuente real (en em). Se miden una
  // vez por fuente y letra; si la fuente web todavía no cargó, se vuelven a
  // medir cuando termina (ver document.fonts.ready más abajo).
  const medidasLetra = new Map();
  let lienzo = null;

  /** @param {string} fuente valor de `font` (peso, tamaño y familia) */
  function medirLetra(fuente, letra) {
    const clave = `${fuente}|${letra}`;
    const guardada = medidasLetra.get(clave);
    if (guardada) return guardada;
    lienzo = lienzo || document.createElement('canvas').getContext('2d');
    if (!lienzo) return null;
    lienzo.font = fuente;
    const t = lienzo.measureText(letra);
    const base = lienzo.measureText('H');
    const E = 100; // se mide a 100 px y se pasa a em
    const m = {
      glifo: {
        izq: t.actualBoundingBoxLeft / E,
        der: t.actualBoundingBoxRight / E,
        asc: t.actualBoundingBoxAscent / E,
        desc: t.actualBoundingBoxDescent / E,
        adv: t.width / E,
      },
      capEm: base.actualBoundingBoxAscent / E,
      linea: {
        asc: (base.fontBoundingBoxAscent ?? 0) / E,
        desc: (base.fontBoundingBoxDescent ?? 0) / E,
      },
    };
    medidasLetra.set(clave, m);
    return m;
  }

  /**
   * Tamaño de las letras como fracción del alto de su casilla, ajustado para
   * que ninguna se recorte. Con tamaño «Automático» no hace nada (lo resuelve
   * el CSS). Se llama al cambiar el tamaño y cada vez que cambian las casillas.
   */
  function ajustarLetras() {
    const fraccion = FRACCION_ALTO[config.tamanoLetra];
    celdaEls.forEach((d) => {
      if (d.dataset.tipo !== 'letra') return;
      const span = /** @type {HTMLElement|null} */ (d.firstElementChild);
      if (!span) return;
      span.style.fontSize = '';
      span.style.transform = '';
      if (!fraccion) return;
      const familia = getComputedStyle(span).fontFamily;
      const m = medirLetra(`700 100px ${familia}`, span.textContent || '');
      // La fracción se mide contra la casilla entera; el ajuste anti-recorte, contra lo libre dentro del borde.
      const ancho = d.offsetWidth;
      const alto = d.offsetHeight;
      if (!m || !m.capEm || !ancho || !alto) return;
      const r = ajustarLetra({
        anchoUtil: d.clientWidth,
        altoUtil: d.clientHeight,
        ancho,
        alto,
        fraccion,
        capEm: m.capEm,
        glifo: m.glifo,
        linea: m.linea,
      });
      span.style.fontSize = `${r.tamano}px`;
      if (r.escala < 1) {
        span.style.transform = `translate(${r.dx}px, ${r.dy}px) scale(${r.escala})`;
      }
    });
  }
  document.fonts?.ready.then(() => {
    medidasLetra.clear();
    ajustarLetras();
  });

  function aplicarApariencia() {
    const ev = pintarApariencia(el.grilla);
    ajustarLetras();
    pintarApariencia(el.previa);
    el.contrasteOpciones.hidden = !config.contraste;
    if (!ev) {
      el.contrasteInfo.textContent = 'Sin modo contraste se usan los colores de la plataforma.';
      return;
    }
    const fondo = ev.fondo === NEGRO ? 'negro' : 'blanco';
    const nivel =
      ev.nivel === 'AAA'
        ? 'cumple AAA (lectura muy cómoda)'
        : 'cumple AA; con un color más claro o más oscuro llega a AAA';
    el.contrasteInfo.textContent = `Fondo ${fondo}. Contraste ${coma(ev.razon)}:1, ${nivel}.`;
  }

  function abrirApariencia() {
    el.modalApariencia.hidden = false;
    el.tamanoLetra.focus();
  }
  function cerrarApariencia() {
    el.modalApariencia.hidden = true;
  }
  el.abrirApariencia.addEventListener('click', abrirApariencia);
  el.cerrarApariencia.addEventListener('click', cerrarApariencia);
  el.tamanoLetra.addEventListener('change', () => {
    if (!TAMANOS_LETRA.includes(el.tamanoLetra.value)) return;
    config.tamanoLetra = el.tamanoLetra.value;
    guardarConfig(config);
    aplicarApariencia();
  });
  el.contraste.addEventListener('change', () => {
    config.contraste = el.contraste.checked;
    guardarConfig(config);
    aplicarApariencia();
  });
  el.colorLetra.addEventListener('input', () => {
    const c = normalizarColor(el.colorLetra.value);
    if (!c) return;
    config.colorLetra = c;
    guardarConfig(config);
    aplicarApariencia();
  });

  // ── Palabras propias ────────────────────────────────────────────────────
  function abrirPalabras() {
    el.palabraAviso.textContent = '';
    el.modalPalabras.hidden = false;
    el.palabraNueva.focus();
  }
  function cerrarPalabras() {
    el.modalPalabras.hidden = true;
  }
  function agregarPalabra() {
    const r = palabraDesdeTexto(el.palabraNueva.value, practica.lista());
    el.palabraAviso.classList.toggle('is-alerta', !r.ok);
    if ('motivo' in r) {
      el.palabraAviso.textContent = r.motivo;
      return;
    }
    practica.agregar(r.palabra);
    st.texto = '';
    renderPalabras();
    renderTexto();
    el.palabraNueva.value = '';
    el.palabraAviso.textContent = `Agregada: ${r.palabra.pronunciacion}. Ya está elegida.`;
    el.palabraNueva.focus();
  }
  el.abrirPalabras.addEventListener('click', abrirPalabras);
  el.cerrarPalabras.addEventListener('click', cerrarPalabras);
  el.palabraAgregar.addEventListener('click', agregarPalabra);
  el.palabraNueva.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      agregarPalabra();
    }
  });

  // ── Empezar / reabrir ────────────────────────────────────────────────────
  function empezar() {
    terminarCapturaSiHay();
    el.config.hidden = true;
    el.modalPalabras.hidden = true;
    el.modalApariencia.hidden = true;
    st.jugando = true;
    if (!st.iniciado) {
      st.iniciado = true;
      el.empezar.textContent = 'Continuar';
    }
    if (document.activeElement && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    st.motor?.reiniciar();
    renderTexto();
    actualizarCapaToque();
    acomodarTablero();
    resaltar();
    reiniciarTimer();
  }

  function reabrirConfig() {
    if (!st.iniciado || !el.config.hidden) return;
    st.jugando = false;
    pararTimer();
    resaltar();
    actualizarCapaToque();
    el.config.hidden = false;
  }

  function terminarCapturaSiHay() {
    if (st.capturando) terminarCaptura();
  }

  el.empezar.addEventListener('click', empezar);
  el.reabrir.addEventListener('click', reabrirConfig);

  // ── Dispositivo físico ───────────────────────────────────────────────────
  function actualizarBotonRestaurar() {
    if (el.btnRestaurar) el.btnRestaurar.hidden = !st.restaurarDispositivo;
  }

  el.btnDispositivo.addEventListener('click', () => {
    if (!dispositivoWidget()) return;
    dispositivoWidget()
      .abrir(entradasParaDispositivo(config.teclas, activos()), {
        titulo: 'Configurar dispositivo — Comunicación - Barrido',
        // Un mismo botón puede dar dos eventos (toque y pulsación larga) si el firmware lo soporta.
        combinar: true,
      })
      .then((r) => {
        if (r?.restaurar) st.restaurarDispositivo = r.restaurar;
        actualizarBotonRestaurar();
        if (r?.continuar) empezar();
      });
  });

  el.btnRestaurar.addEventListener('click', () => {
    if (!st.restaurarDispositivo) return;
    const fn = st.restaurarDispositivo;
    st.restaurarDispositivo = null;
    el.btnRestaurar.disabled = true;
    el.btnRestaurar.textContent = 'Restaurando…';
    fn()
      .then((r) => {
        el.btnRestaurar.textContent = r?.ok ? 'Listo' : 'Quedó distinto en algún campo';
      })
      .catch(() => {
        el.btnRestaurar.textContent = 'No se pudo restaurar';
      })
      .then(() => {
        setTimeout(() => {
          el.btnRestaurar.disabled = false;
          el.btnRestaurar.textContent = 'Restaurar dispositivo';
          actualizarBotonRestaurar();
        }, 2500);
      });
  });

  // Antes de salir de la app, recuerda restaurar el dispositivo si quedó algo pendiente.
  function salirConfirmado(luego) {
    if (!(dispositivoWidget() && st.restaurarDispositivo)) {
      luego();
      return;
    }
    dispositivoWidget()
      .confirmarSalida(st.restaurarDispositivo)
      .then((r) => {
        if (!r.salir) return;
        if (r.restaurado) {
          st.restaurarDispositivo = null;
          actualizarBotonRestaurar();
        }
        luego();
      });
  }

  el.volver.forEach((a) =>
    a.addEventListener('click', (ev) => {
      ev.preventDefault();
      salirConfirmado(() => {
        window.location.href = 'index.html';
      });
    }),
  );

  // ── Escritura directa ────────────────────────────────────────────────────
  // Además del barrido, se puede escribir como en un teclado en pantalla común:
  // clic (o toque) sobre una casilla, Retroceso para borrar, Supr para limpiar.
  // Si la pantalla táctil es el pulsador, la capa de toque tapa el tablero y
  // manda el pulsador: son dos usos del mismo gesto.
  function esCampoDeTexto(nodo) {
    return !!nodo?.closest?.('input, textarea, select, [contenteditable="true"]');
  }

  el.grilla.addEventListener('click', (ev) => {
    if (!st.jugando || st.bloqueado || toqueActivo()) return;
    const celda = ev.target instanceof Element ? ev.target.closest('[data-id]') : null;
    if (!celda || !el.grilla.contains(celda)) return;
    elegir(/** @type {HTMLElement} */ (celda).dataset.id);
  });

  // ── Teclado ──────────────────────────────────────────────────────────────
  document.addEventListener('keydown', (ev) => {
    // Asignando la tecla de un evento.
    if (st.capturando) {
      ev.preventDefault();
      if (ev.key === 'Escape') {
        terminarCaptura();
        return;
      }
      const v = validarTecla(ev.key);
      if (!v.ok) {
        el.avisoTeclas.classList.add('is-alerta');
        el.avisoTeclas.textContent = `${v.motivo} Probá de nuevo o Esc para cancelar.`;
        return;
      }
      const id = st.capturando;
      const r = asignarTecla(config.teclas, id, v.tecla);
      config.teclas = r.teclas;
      guardarConfig(config);
      terminarCaptura(
        r.intercambio
          ? `Tecla asignada. «${NOMBRES_EVENTO[r.intercambio]}» pasó a usar la que tenía antes.`
          : `Tecla asignada: ${etiquetaTecla(v.tecla)}.`,
      );
      return;
    }
    if (ev.repeat) return;
    if (ev.key === 'Escape') {
      if (!el.modalApariencia.hidden) cerrarApariencia();
      else if (!el.modalPalabras.hidden) cerrarPalabras();
      else reabrirConfig();
      return;
    }
    if (!st.jugando) return;
    // Escritura directa: Retroceso borra y Supr limpia, sin pasar por el barrido.
    const directa = accionDeTeclaDirecta(ev);
    if (directa && !esCampoDeTexto(ev.target)) {
      ev.preventDefault();
      if (!st.bloqueado) elegir(directa === 'borrar' ? ID_BORRAR : ID_LIMPIAR);
      return;
    }
    const id = eventoDeTecla(config.teclas, activos(), ev.key);
    if (!id) return;
    // Que Espacio no scrollee ni active el botón con foco.
    ev.preventDefault();
    alEvento(id);
  });

  // ── Arranque ─────────────────────────────────────────────────────────────
  construirTablero();
  renderPalabras();
  aplicarConfigAlDom();
  renderTexto();
  cargarVoces();
  actualizarBotonRestaurar();
  new ResizeObserver(acomodarTablero).observe(el.grilla);
  acomodarTablero();

  // Gancho para pruebas automáticas (no lo usa la interfaz).
  /** @type {any} */ (window).__barrido = {
    alEvento,
    config,
    practica,
    get st() {
      return st;
    },
    IDS_EVENTO,
  };
}

const raiz = document.querySelector('[data-bar-raiz]');
if (raiz) iniciar(raiz);
