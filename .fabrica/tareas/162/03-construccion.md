# Construcción · tarea 162 · bloque 3/6 (RF-69) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/navegador.mjs | M | Los dos pendientes del aprobador de la vuelta 1 (2 líneas): el cierre de la pestaña cuando falla la preparación y el aviso de escritura pasan a tener tope (Spec RF-67: ninguna espera sin tope) |

`replica/navegador.test.mjs` (candado) no se tocó. Tampoco `replica/runner.mjs`, `src/`, `package.json` ni ninguna
configuración (spec §3 NO). Lo construido en la vuelta 1 sigue igual.

## Criterios → test que lo cubre
Sin cambios frente a la vuelta 1: `node --test replica/navegador.test.mjs` 17/17 y `node --test replica/*.test.mjs`
74/74.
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
- C17 → «C17 · navegador.mjs solo usa módulos de Node y no carga nada a mano» y los comandos a mano (el primer `grep`
  no imprime nada, el segundo y el tercero imprimen `0`, `node --test replica/navegador.test.mjs` con código 0).

Además: `pnpm typecheck` 0 · `pnpm exec eslint replica/navegador.mjs replica/navegador.test.mjs` 0 ·
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` 0 (sin plantillas) ·
`node scripts/fabrica/alcance.mjs verificar 162`: CE1, CE2 y CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 1)
1. **[rev-codigo] navegador.mjs:233 · cierre sin tope en el catch de la preparación.** Ahora es
   `await sinFallar(enviar("Target.closeTarget", { targetId }));`, igual que `cerrar()`.
   Verificación: `grep -n 'cdp.send("Target.closeTarget"' replica/navegador.mjs` no imprime nada (código 1). En el
   scratchpad, un CDP simulado que responde `Target.createTarget` y `Target.attachToTarget` y nunca resuelve
   `Fetch.enable` ni `Target.closeTarget` hace que `crearPestana({ …, topeMs: 50 })` rechace en 102 ms con
   «no se pudo preparar la pestaña: el navegador no respondió Fetch.enable en 50 ms». `navegador.test.mjs` 17/17.
2. **[rev-codigo] navegador.mjs:171 · aviso de escritura sin tope.** Ahora es
   `await conTope(Promise.resolve(alEscribir({ ...descripcion })), topeMs, "el aviso de escritura no terminó");`
   dentro del mismo `try`: al pasar el tope la petición queda anotada `no_reconocida` y se corta. Un `alEscribir` que
   lanza de forma síncrona sigue cayendo en el mismo `catch`.
   Verificación: el `grep -n 'conTope(Promise.resolve(alEscribir' replica/navegador.mjs` imprime la línea 171. En el
   scratchpad, con un `alEscribir` que nunca resuelve y `topeMs: 50`, un `POST` al origen del ambiente recibe una sola
   orden, `Fetch.failRequest`, y queda anotado `{ motivo: "no_reconocida", metodo: "POST", ruta: "/api/lead" }`.
   `node --test replica/*.test.mjs` 74/74.

La deuda `baja` de `06-aprobacion.json` no se tocó: el aprobador la dejó para otras tandas.

## Desvíos
- Ninguno. Los de la vuelta 1 (alto 812 px, `Page.enable`, argumentos extra de Chromium, `conTope` repetido por C17)
  siguen igual y ya los vio el aprobador.

## Notas para otros bloques (FA-128, no aplicadas)
- Siguen las de la vuelta 1: confirmar en la primera corrida sobre `dev` que `Target.detachFromTarget` no reanuda un
  destino detenido (si lo reanuda, C10 pasa a `Target.closeTarget`); `--no-sandbox` para Chromium con `USER node` en
  el Dockerfile de INT-1; `replica/navegador.mjs` sube el riesgo a **medio** por tamaño; `pnpm test` no corre estas
  pruebas hasta que el bloque 5 sume `replica:check`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
