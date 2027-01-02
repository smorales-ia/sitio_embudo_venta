# Construcción · tarea 162 · bloque 3/6 (RF-69) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/navegador.mjs | A | `ANCHO_MOVIL` (375), `decidirPeticion` (pura, nunca lanza, falla cerrada), `crearPestana({ cdp, origen, topeMs, alEscribir })` con `navegar`, `revisarAncho`, `foto()` sin argumento, `cerrar`, `anotaciones`, `pixel` y `hallazgos`; `conectarCdp({ url, WebSocketImpl })` sobre el `WebSocket` global de Node 22; `lanzarChromium({ ruta, topeMs, spawnImpl })`. Solo importa `node:child_process`, `node:fs/promises`, `node:os` y `node:path` (spec §3 SÍ, §4) |

`replica/navegador.test.mjs` (candado) no se tocó. Tampoco `replica/runner.mjs`, `src/`, `package.json` ni ninguna
configuración (spec §3 NO).

## Criterios → test que lo cubre
Todos en verde con `node --test replica/navegador.test.mjs` (17/17). `node --test replica/*.test.mjs`: 74/74 (los 57 de
los bloques 1 y 2 siguen en verde).
- C1 → `replica/navegador.test.mjs` › «C1 · solo escribe en el origen exacto del ambiente»
- C2 → «C2 · Meta se bloquea siempre y solo Meta»
- C3 → «C3 · todo POST a calendly.com se bloquea»
- C4 → «C4 · lo que no se puede leer se bloquea»
- C5 → «C5 · el filtro y los 375 px están puestos antes de navegar»
- C6 → «C6 · bloquea y anota la escritura fuera del origen»
- C7 → «C7 · el Pixel queda intentado, nunca enviado»
- C8 → «C8 · ningún POST llega a calendly.com» (iframe y worker)
- C9 → «C9 · sin filtro o sin 375 px no navega»
- C10 → «C10 · una petición o un destino que no se puede filtrar no corre»
- C11 → «C11 · más de 375 px queda como hallazgo con la pantalla y el ancho»
- C12 → «C12 · una página que no carga corta en su tope»
- C13 → «C13 · la foto es la imagen de la pantalla y cerrar cierra la pestaña»
- C14 → «C14 · el transporte CDP empareja respuestas, errores y eventos»
- C15 → «C15 · lanzar Chromium entrega su dirección o corta en el tope»
- C16 → «C16 · cada escritura que pasa avisa antes de seguir»
- C17 → «C17 · navegador.mjs solo usa módulos de Node y no carga nada a mano» y los cuatro comandos, corridos a mano:
  el primer `grep` no imprime nada, el segundo y el tercero imprimen `0`, y `node --test replica/navegador.test.mjs`
  termina con código 0.

Además: `pnpm typecheck` 0 · `pnpm exec eslint replica/navegador.mjs replica/navegador.test.mjs` 0 ·
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` 0 (sin plantillas) ·
`node scripts/fabrica/alcance.mjs verificar 162`: CE1, CE2 y CE3 OK, carril `sin-ui`. Las pruebas no dejan carpetas
de perfil en el directorio temporal (`lanzarChromium` borra la suya al cerrar o al fallar).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno frente a la spec. Lo que la spec no fijaba y elegí:
  - Alto de la ventana emulada: 812 px, con `deviceScaleFactor: 2` (spec §8 lo deja al constructor).
  - Cada orden CDP de la pestaña y la espera de apertura de `conectarCdp` tienen tope (el de la pestaña es `topeMs`;
    el de la conexión, 15 s por omisión y se puede pasar `topeMs`): ninguna espera queda sin tope (RF-67).
  - `crearPestana` rechaza, sin enviar ninguna orden, si falta `topeMs`, si el `cdp` no tiene `send` y `on`, o si
    `alEscribir` viene con un valor que no es función (falla cerrada, RNF-09). Si falla la preparación y la pestaña ya
    existe, manda `Target.closeTarget` antes de rechazar.
  - Además de las tres órdenes de C5, la preparación manda `Page.enable` (sin él Chromium no emite `Page.loadEventFired`).
  - `describir` nunca guarda la ruta de una URL que no sea `http:`/`https:` (una `data:` lleva su contenido en la
    «ruta»): anota solo el esquema. El evento del Pixel solo se guarda si calza con `[A-Za-z0-9_]{1,64}`.
  - Los errores de CDP llevan el nombre de la orden y, como mucho, 200 caracteres del mensaje de Chromium; el de
    `navegar` nombra solo la ruta, nunca la query.
  - `lanzarChromium` agrega a los tres argumentos de C15 `--no-first-run`, `--no-default-browser-check`,
    `--disable-background-networking`, `--disable-component-update`, `--disable-sync`, `--disable-extensions` y
    `--mute-audio`: evitan que el propio Chromium salga a la red por su cuenta (esas peticiones no pasan por `Fetch`).
- `conTope` se repite en `navegador.mjs` en vez de importarse de `replica/topes.mjs` (FA-125): C17 exige que todo
  import empiece con `node:`. El comentario apunta al original.

## Notas para otros bloques (FA-128, no aplicadas)
- **Primera corrida real (riesgo del gate):** un destino adjunto cuyo filtro no se pudo poner recibe
  `Target.detachFromTarget` (spec §3 SÍ y C10). En un Chromium real, soltar un destino que espera al depurador puede
  dejarlo correr sin filtro. Conviene confirmarlo en la primera corrida sobre `dev`; si pasa, la alternativa fail-closed
  es cerrar ese destino (`Target.closeTarget`) en vez de soltarlo, lo que pide cambiar C10. Lo mismo con
  `Target.setAutoAttach` sobre un worker: si Chromium lo rechaza en ese tipo de destino, el worker se soltaría.
- **INT-1 / Dockerfile:** la imagen corre como `USER node`. Chromium en un contenedor sin espacios de nombres de
  usuario suele necesitar `--no-sandbox`; `lanzarChromium` no lo agrega (la spec no lo pide). Si la primera corrida lo
  exige, se suma como argumento en un bloque propio.
- **Riesgo:** `replica/navegador.mjs` tiene 512 líneas: pasa las 400 de `frenos.limite_lineas_riesgo` y sube a
  **medio**, como ya anticipa la spec §6.
- `pnpm test` no corre estas pruebas (son `node:test`): las suma el bloque 5 con `replica:check`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
