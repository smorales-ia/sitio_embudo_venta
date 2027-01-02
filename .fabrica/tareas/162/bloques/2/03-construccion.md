# Construcción · tarea 162 · bloque 2/6 (RF-74) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/barreras.mjs | A | `BARRERAS` (diez `{ id, nombre }` congelados), `PERFIL_PRODUCTION = "solo_lectura"` (constante, sin leer configuración), las diez funciones `barrera*` con el `contexto` de la spec §3, `esEscrituraDelLead` y `crearGuardia({ ambiente, perfiles, env, fetchImpl })` con `arrancar` y `antesDeEscribir` (spec §3 SÍ). Sin ningún import: solo globales de Node 22 (`URL`, `structuredClone`, `AbortSignal`) |

`replica/barreras.test.mjs` (candado) no se tocó. No se tocó `replica/runner.mjs`, `replica/etapas.mjs`, `src/` ni ninguna configuración (spec §3 NO).

## Criterios → test que lo cubre
Todos verdes con `node --test replica/barreras.test.mjs` (21/21). `node --test replica/*.test.mjs`: 57/57 (los 36 del bloque 1 siguen verdes).
- C1 → `replica/barreras.test.mjs` › «C1 · las diez barreras con su nombre»
- C2 → «C2 · ambiente válido e inválido»
- C3 → «C3 · la dirección no cambia en tiempo de ejecución» (la guardia copia y congela `perfiles` al crearse; `REPLICA_DIRECCION` no se lee nunca)
- C4 → «C4 · origen efectivo válido e inválido»
- C5 → «C5 · base correcta con salud ok y centinela» (la clave solo va en el header `apikey`)
- C6 → «C6 · base dudosa falla cerrada» (las excepciones se atrapan y la causa es un texto fijo)
- C7 → «C7 · perfil del ambiente»
- C8 → «C8 · production solo admite el perfil solo_lectura» y «C8 · con el ambiente production, cualquier POST termina en NO CORRIÓ» (en `production` ni `arrancar` ni `antesDeEscribir` evalúan B-03: sin red)
- C9 → «C9 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»
- C10 → «C10 · red fuera del ambiente»
- C11 → «C11 · sin correos ni rutas no declaradas»
- C12 → «C12 · estado del lead que la etapa acepta»
- C13 → «C13 · secretos del ambiente, incluido uno que aparece después del arranque» (`env` se pasa por referencia y se relee en cada llamada)
- C14 → «C14 · nada se borra»
- C15 → «C15 · una barrera que falla antes del primer POST deja NO CORRIÓ»
- C16 → «C16 · después de escribir el lead, DETENIDO y ninguna escritura más»
- C17 → «C17 · la base se comprueba antes de cada escritura»
- C18 → «C18 · las causas no traen secretos»
- C19 → «C19 · barreras.mjs solo usa módulos de Node» (el archivo no tiene ningún import)
- C20 → «C20 · qué cuenta como escritura del lead»

Además: `pnpm typecheck` 0 · `pnpm exec eslint replica/barreras.mjs replica/barreras.test.mjs` 0 ·
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` 0 (sin plantillas) ·
`node scripts/fabrica/alcance.mjs verificar 162`: CE1, CE2 y CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- **No reutilicé `replica/resultado.mjs`** (FA-125): sus constantes `NO_CORRIO` / `DETENIDO` y `codigoDe` son justo lo
  que la guardia necesita, pero C19 exige que todo import de `barreras.mjs` empiece con `node:`. Repetí los dos textos
  y sus códigos (1 y 3) con un comentario que apunta a `resultado.mjs`. INT-1 puede comprobar que calzan.
- Decisiones de falla cerrada donde la spec no fija el detalle (todas dentro de «si falta un dato, la barrera falla»):
  - B-08 exige que `etapa.primera` sea booleano; sin él, falla.
  - B-07, hacia el origen de la app, solo deja pasar exactamente `POST` a las rutas de la lista del lado que dice
    `desde`; una escritura `desde: "supabase"` hacia la app también falla.
  - B-06 trata también `facebook.net` y sus subdominios como Meta (la spec nombra `connect.facebook.net`).
  - B-09 con un ambiente que no es `dev` ni `production`, o sin `env`, falla.
  - B-03 usa el origen de `SUPABASE_URL` (debe ser `https://`) y pone a cada `GET` un tope de 15 s
    (`AbortSignal.timeout`): una red colgada termina en falla de B-03 y no espera hasta el tope de 20 min del runner.
  - Sin `fetchImpl`, B-03 falla (no se usa el `fetch` global por defecto).

## Notas para otros bloques (FA-128, no aplicadas)
- **INT-1 / tandas C y D:** B-07 rechaza cualquier método que no sea `POST` hacia la app, así que un `pedir` de lectura
  (por ejemplo `GET /api/recordatorios/pendientes`) no debe pasar por `antesDeEscribir`: la guardia es solo para
  escrituras (spec S6).
- **Formato:** `pnpm exec prettier --check` marca `replica/barreras.mjs`, igual que ya marca `resultado.mjs`,
  `runner.mjs`, `topes.mjs` y otros del bloque 1: el proyecto no pasa prettier por el gate (solo ESLint). Lo dejé con
  el ancho de 120 columnas de los demás archivos de `replica/`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
