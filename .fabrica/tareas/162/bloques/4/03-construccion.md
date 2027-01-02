# Construcción · tarea 162 · bloque 4/6 (RF-73) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/limpiador.mjs | A | `crearLimpiador({ env })` → `{ limpiar, limpiarValor, limpiarError, registrar, registrarFirma, valores }`; exportados `OCULTO`, `SECRETOS_CONOCIDOS` (congelada, orden de §3), `protegerConsola`, `protegerFetch`, `capturaLimpia` y `ocultarPorCdp`. Solo imports `node:buffer` y `node:util` (RNF-10). Los secretos conocidos se leen de `env` en cada limpieza (RF-73: «uno que se define después del arranque»); se busca el valor crudo y su `encodeURIComponent`, del más largo al más corto |
| replica/runner.mjs | M | `principal()` acepta `env`, `consola` y `proceso` (por omisión `process.env`, `console`, `process`) y, como primera cosa del cuerpo, crea el limpiador, llama `protegerConsola` y cambia `globalThis.fetch` por `protegerFetch(limpiador, <el de antes>)`. El `escribir` y el `salir` por omisión y el código de salida usan ese `proceso`. Importar el archivo no instala nada (RF-67 · C8). Sin cambios en textos, códigos, orden de validación ni en `correr` |

## Criterios → test que lo cubre
Todos verdes con `node --test replica/limpiador.test.mjs` (18/18). `node --test replica/*.test.mjs`: 92/92 (bloques 1 a 4, incluido `runner.test.mjs` · C16, que llama a `principal` sobre el proceso real).
- C1 → `replica/limpiador.test.mjs` › «C1 · cada secreto conocido queda como [oculto]»
- C2 → › «C2 · un secreto que se define después del arranque también se oculta»
- C3 → › «C3 · una firma calculada no aparece ni entera ni su v1»
- C4 → › «C4 · oculta la forma codificada y el valor más largo primero»
- C5 → › «C5 · los vacíos no se buscan y el nombre de la variable queda»
- C6 → › «C6 · la lista de secretos conocidos es la de RNF-02 y RNF-07»
- C7 → › «C7 · la fila de datos sale limpia, con null distinto de vacío y sin tocar el original»
- C8 → › «C8 · un mensaje de error y su causa salen limpios»
- C9 → › «C9 · la consola y los flujos de salida pasan por el limpiador»
- C10 → › «C10 · un error sin capturar sale limpio»
- C11 → › «C11 · lo que sale por la red hacia el Supabase de pruebas va limpio y con su clave»
- C12 → › «C12 · la imagen del paso se toma con los secretos ya ocultos en la pantalla»
- C13 → › «C13 · si no se puede ocultar, la imagen no se toma y capturaLimpia lanza»
- C14 → › «C14 · por CDP la pantalla cambia cada valor por [oculto] antes de la imagen»
- C15 → › «C15 · si el navegador no confirma que ocultó, no hay imagen»
- C16 → › «C16 · importar el runner no instala el limpiador»
- C17 → › «C17 · principal protege la consola y la red de la corrida»
- C18 → › «C18 · el runner nombra lo que recibió sin mostrar un secreto»
- C19 → Grep en `replica/runner.mjs`: línea 203 `crearLimpiador(`, 204 `protegerConsola(`, 205 `protegerFetch(` y `globalThis.fetch =`; Grep `^\s*import\b` en `replica/limpiador.mjs`: líneas 5 y 6, ambas `"node:`

Otras verificaciones: `pnpm typecheck` sin errores; `pnpm exec eslint replica/limpiador.mjs replica/runner.mjs` código 0;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` código 0 (sin plantillas);
`node scripts/fabrica/alcance.mjs verificar 162`: CE1, CE2 y CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno respecto de la spec. Decisiones de detalle dentro del alcance:
  - Lo que no trae ningún valor sale **tal cual** (el mismo trozo o los mismos argumentos de la consola), como pide el aviso de `02-pruebas.md`: el `stdout` de `node --test` lleva su protocolo y no se recodifica.
  - `valores()` devuelve la lista de búsqueda completa (crudo y codificado, del más largo al más corto); así la pantalla también cambia primero el valor más largo.
  - `ocultarPorCdp` rechaza con un mensaje propio, sin `cause` ni el texto de `exceptionDetails` (podría traer un valor); `capturaLimpia` igual lo cambia por el mensaje fijo de C13.
  - El manejador de `uncaughtException` / `unhandledRejection` escribe `inspect(error)` limpio por `stderr` y termina con `exit(1)` (pone antes `exitCode = 1`).
  - `globalThis.fetch` solo se envuelve si existe (Node 22 siempre lo trae).

## Notas para el revisor (fuera de alcance, FA-128)
- `protegerFetch` limpia una URL en texto o `URL` y un cuerpo `string`; un `Request` como entrada o un cuerpo `URLSearchParams`, `FormData` o `ReadableStream` pasa sin limpiar. Hoy ningún archivo de `replica/` usa `new Request` (Grep sin resultados); si INT-1 o #163 los usan, conviene decidir ahí si se rechazan (falla cerrada) o se limpian.
- `limpiarValor` recorre objetos planos y arreglos; otro objeto (`Date`, `Buffer`, `Map`) vuelve igual, sin copiar.
- Siguen los límites que la spec §6 ya nombra: un valor partido entre dos `write`, otra codificación (base64, escapes de JSON o de `inspect`) y la `expression` probada solo con DOM simulado.
- Cada llamada a `principal` sobre el mismo proceso apila otra protección (en `runner.test.mjs` · C16 pasa dos veces): no cambia lo que sale, solo repite la limpieza.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
