# Apps EpE

Cada app o juego propio vive en su subcarpeta (`barrido/`, `hanoi/`, `nback/`,
`stroop/`, `simoneuro/`, `duracion-pulsacion/`, `comunicacion-cabeza/`,
`ver-videos/`, `si-no/`, `dinero/`), con
su página en `apps-epe/*.html` y sus estilos en `css/features/apps-epe/` o en
los componentes compartidos. Lo común está en `_comun/` (`acceso.js`,
`entrada.js`, `teclas.js`, voz, pantalla completa y el tablero de escritura).

## Tablero de escritura compartido

Comunicación - Barrido y Comunicación con seguimiento de cabeza dibujan el
mismo tablero y comparten sus opciones; lo único propio de cada una es cómo se
elige una casilla (recorrido del barrido, o cabeza con pulsador o permanencia).

| Módulo (`_comun/`) | Qué resuelve |
| --- | --- |
| `tablero.js` | Celdas, posiciones (QWERTY y ABC), barra de escritura arriba, segundo borrar junto a la barra espaciadora y zona de descanso. Puro. |
| `apariencia-config.js` | Tamaño de la letra, modo contraste y rótulos de borrar y limpiar: valores y validación. Puro. |
| `apariencia.js` | Modal de tamaño y contraste, ajuste de las letras (hasta 90 % del alto de la casilla) e íconos. |
| `contraste.js`, `ajuste-letra.js` | Cálculo del fondo de máximo contraste y del tamaño de cada letra. Puros. |
| `escritura-directa.js` | Retroceso borra y Supr limpia, en las dos apps. Puro. |

Los estilos comunes están en `css/features/apps-epe/apariencia.css`. Las
casillas del tablero llevan `data-tipo` (`letra`, `accion` o `barra`), que es lo
que ese CSS necesita de cada app.

## Dispositivo dis+capacidad

Las apps que se manejan con el dispositivo pueden usar el widget «Configurar
dispositivo». Guía completa, incluido «un botón, dos eventos» (Tap-Hold) y
cómo declararlo en una app nueva o en un recurso de terceros:
[`../configurar-dispositivo/README.md`](../configurar-dispositivo/README.md).

| App | Widget | Un botón, dos eventos |
|---|---|---|
| Comunicación - Barrido | sí | sí |
| Torre de Hanói | sí | sí |
| N-back | sí | sí |
| Stroop | sí | sí (avisa en el resumen) |
| SimoNeuro | sí | sí (avisa en el resumen) |
| Duración de pulsación | sí | no: mide el tiempo real de pulsación |
| Ver videos con pulsadores | sí | sí |
| Si-No con pulsadores o cabeza | sí | sí en teclas y barrido; no en el modo cabeza |
| Aprendo con dinero | sí | sí (barrido automático y dirigido; sin modo de teclas directas) |

Piano, Lado Correcto y Vincular imagen-botón no usan barrido y por ahora no
combinan; sumarlos es una línea en su llamada a `abrir`.
