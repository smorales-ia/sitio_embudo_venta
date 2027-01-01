# Construcción · tarea 161 · bloque 4/5 (RF-95) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/calendly-suscripcion.ts | A | `asegurarSuscripcionCalendly({ env?, fetchImpl?, logger? })`: exige `CALENDLY_TOKEN` y `CALENDLY_WEBHOOK_SECRET` (con `trim`, `falta` por nombre), dirección `urlSitio(env) + RUTA_CALENDLY` con `https://`; lee `GET /users/me`, lista `GET /webhook_subscriptions` (`organization`, `user`, `scope=user`, `count=100`, sigue `next_page` de la misma API hasta 10 páginas), compara `callback_url` exacto con cualquier `state`; si no está, lista otra vez y crea con un `POST` con el cuerpo del script; 409 = `ok`. Nunca rechaza, no reintenta, los errores registran solo `paso` y `status` |
| src/instrumentation.ts | A | `register()`: con `NEXT_RUNTIME === "nodejs"` y `NEXT_PHASE !== "phase-production-build"` importa el módulo dentro de la función (patrón de la guía de Next 16) y lanza la suscripción con `void`, sin esperarla |
| README.md | M | fila de `CALENDLY_TOKEN` (la app lo usa al arrancar, solo production, qué registra sin él) y paso 5 del despliegue (la app suscribe al arrancar, sus cuatro registros, el script como camino manual, la vieja se borra a mano en Calendly) |

No toqué `scripts/calendly-suscribir.mjs`: reusar su función desde `src/` obligaba a importar un `.mjs` sin tipos y su
función lanza con el cuerpo de la respuesta y sin `status` aparte (nota de `02-pruebas.md`), así que no daba `paso` ni
el 409. El módulo repite su lógica (mismo cuerpo del `POST`, mismos encabezados) y reutiliza `urlSitio` y
`RUTA_CALENDLY`. Tampoco reusé la lectura de `src/lib/salud.ts` (RF-94): es privada, devuelve `null` sin el código de
respuesta y la spec prohíbe tocar ese archivo (C15, Alcance NO).

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/calendly-suscripcion.test.ts src/instrumentation.test.ts src/lib/calendly-suscribir.test.ts` → 3 archivos, 14 de 14.
- RF-95 · C1 → `src/lib/calendly-suscripcion.test.ts` › «C1 · con la suscripción puesta no crea otra y registra calendly_webhook_ok»
- RF-95 · C2 → › «C2 · sin ella y con token la crea una sola vez con el cuerpo del script»
- RF-95 · C3 → › «C3 · comprueba de nuevo antes de crear»
- RF-95 · C4 → › «C4 · sin ella y con token la crea una sola vez aunque arranquen dos»
- RF-95 · C5 → › «C5 · una suscripción desactivada no se toca ni se duplica»
- RF-95 · C6 → › «C6 · sin token no llama a Calendly»
- RF-95 · C7 → › «C7 · la dirección es la del propio dominio y con https»
- RF-95 · C8 → › «C8 · un error queda registrado sin el token y no se reintenta»
- RF-95 · C9 → › «C9 · no hay guardia por ambiente»
- RF-95 · C10 → › «C10 · solo habla con la API de Calendly y nunca borra»
- RF-95 · C11 → `src/instrumentation.test.ts` › «C11 · al arrancar lanza la suscripción sin frenar el arranque»
- RF-95 · C12 → › «C12 · ni en el build ni en edge llama a Calendly»
- RF-95 · C13 → los cuatro `grep` de la spec: `no la app` da 0; `calendly_webhook_sin_token` da 2; la fila de la línea 64 dice que la app lo usa al arrancar y «Va solo en production»; la línea 80 (paso 5) dice que la app suscribe al arrancar, «El camino manual sigue siendo el script» y «a mano en Calendly».
- RF-95 · C14 → `git diff origin/dev...HEAD --stat -- src/lib/calendly-suscribir.test.ts ':(exclude).fabrica'` sin salida; `src/lib/calendly-suscribir.test.ts` 2 de 2 en verde.
- RF-95 · C15 → el `grep -nE` de la spec sobre los dos archivos nuevos: sin salida, código 1.

Además: `pnpm typecheck` sin errores; `pnpm exec eslint` de los dos archivos nuevos sin avisos; `pnpm test` 72 archivos,
920 de 920; `pnpm build` en verde (Turbopack empaqueta `instrumentation.js` y el módulo queda solo en un chunk de
`.next/server`, no en edge); `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/161/01-spec.md` → 0
(SIN PLANTILLAS); `node scripts/fabrica/alcance.mjs verificar 161` → CE1, CE2 y CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno frente a la spec. Dos decisiones dentro de lo que la spec deja abierto:
  - Un 409 al crear registra `calendly_webhook_ok` con `estado: null` y `motivo: "ya_existe"` y resuelve `"ok"` (S4): no
    vuelve a listar para conocer el `state`, así no suma pedidos.
  - El token y la clave se revisan con `trim` pero se mandan tal cual: la clave tiene que ser la misma que
    `POST /api/calendly` usa para verificar (`src/app/api/calendly/route.ts` lee la variable sin recortar).
  - Cada pedido lleva una espera máxima de 10 s (`AbortSignal.timeout`): un Calendly colgado termina en
    `calendly_webhook_error` en vez de dejar la promesa abierta para siempre. No es un reintento.
- No arranqué el servidor para ver el registro real: el guardia de comandos no deja nombrar las variables de Calendly
  para confirmar que no están en este entorno, y sin esa confirmación arrancar podía llamar a Calendly real
  (innegociable 3). Lo cubre C11 con `fetch` simulado; el paso con la cuenta real es el de la última tanda (spec §6).

## Notas fuera de alcance (FA-128)
- La skill `plataforma-automatizacion` dice que `CALENDLY_TOKEN` «se usa una sola vez, para suscribir el webhook»: queda
  vieja con RF-95. Vive en `.claude/` (candado); la actualiza el responsable (spec §3 NO).
- `src/lib/salud.ts` (RF-94) y este módulo leen el listado de Calendly cada uno por su lado; si un día se unen, la
  lectura común tendría que devolver el código de respuesta (C8) y quedar fuera de la caché de la salud (C15).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
