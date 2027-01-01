# Spec · bloque 2/5 · commit en GET /api/salud (tarea 161)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-92 · C1». -->

- **Bloque:** 2/5 · **RF:** RF-92 · **Base:** no

---

<!-- 01-spec-RF-92.md -->
# Spec · tarea 161 · bloque 2 · RF-92 · `commit` en `GET /api/salud`

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #161 (tanda A, bloque 2 de 5)
- **Vuelta de specs con respuestas** (`issue.md` §Respuestas): ninguna de las nueve respuestas es de RF-92 ni cambia
  un supuesto o un criterio de esta spec (ver §2, «Respuestas»). La spec se reescribió entera y queda igual en
  comportamiento; la numeración C1..C6 se mantiene porque `01-spec-INT-1.md` cita RF-92 · C1, C2, C3 y C5.

## 1. Objetivo
El cuerpo de `GET /api/salud` suma el campo `commit`: el commit que corre en el hosting, o `desconocido` si la
variable no está. Lo lee el decisor de la réplica en `dev` para saber si el último commit ya se probó. El código
de estado y los campos `ok` y `supabase` no cambian (RF-33).

## 2. Contexto (fuentes)
- Spec RF-92 (§7.8): `commit` con el valor de la variable del hosting que trae el commit desplegado, o
  `desconocido`; es un dato público. Su criterio nombra dos casos de `src/lib/supabase.test.ts`: «salud trae el
  commit cuando la variable está» y «sin la variable dice desconocido y el resto no cambia».
- Spec RF-33 (§2.5): `GET /api/salud` responde `ok` / `error` / `sin_configurar` sin datos. Desde la tarea 119,
  todo lo que no es `ok` responde 503 (`estadoSalud` en `src/lib/supabase.ts`). Este contrato no cambia; el issue
  #161 lo repite en sus notas («mantiene su contrato actual … y solo SUMA campos»).
- Skill `stack-app` §Railway · Ambientes: «`RAILWAY_GIT_COMMIT_SHA` dice qué commit corre: sirve para el chequeo de
  salud». Es la variable del hosting que nombra RF-92 (el hosting es Railway: `CLAUDE.md` §Contexto).
- Diseño de la réplica (no normativo, manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §8.1 (el
  recolector lee `commit_dev` y `supabase_ok` del `GET /api/salud` de `dev`) y §8.2, fila 3 («`commit_dev` es
  `desconocido` o `supabase` no es `ok` → `esperar`»).
- Skill `plataforma-datos`: `src/lib/supabase.ts` es riesgo medio por `riesgo.reglas_proyecto`.
- En el mapa no hay ⚠ para RF-92 ni para RF-33.
- **Respuestas** (`issue.md` §Respuestas): RF-93 · P1 a P3 tratan del SQL de la réplica, del espejo y del README
  (bloque 1); RF-94 · P1 y P2, de `configuracion.crm_propiedades` y su caché (bloque 3); RF-95 · P1 a P3, de la
  suscripción de Calendly (bloque 4); INT-1 · P1, de la caché de la salud frente al arranque (bloque 5). Ninguna
  nombra `commit` ni `estadoSalud`: RF-92 no cambia.
- Bloque vecino: `01-spec-RF-94.md` (bloque 3) cambia `src/app/api/salud/route.ts` para responder con
  `respuestaSalud`, deja `estadoSalud` sin tocar y pasa `commit` tal cual si ya está en su cuerpo (su §3 NO).

## 3. Alcance
**SÍ**
- `estadoSalud` agrega `commit` al cuerpo en sus tres respuestas (`ok`, `error`, `sin_configurar`): el valor de
  `RAILWAY_GIT_COMMIT_SHA` del `env` que recibe, o `"desconocido"` si la variable falta o solo trae espacios.
- El código de estado (200 / 503) y los campos `ok` y `supabase` quedan iguales que hoy, con la variable y sin ella.
- El cuerpo no lleva el valor de ninguna otra variable del `env` (RF-33, «sin datos»).
- El tipo `EstadoSalud` de `src/lib/supabase.ts` declara el campo `commit`.
- Los tres casos actuales de `describe("estadoSalud (tarea 119)")` en `src/lib/supabase.test.ts` se ajustan a la
  forma nueva del cuerpo (`commit: "desconocido"`, porque su `env` no trae la variable), sin cambiar el estado que esperan.

**NO**
- El objeto `configuracion` de `GET /api/salud` (→ #161 bloque 3 · RF-94 · Spec §7.8; está en el SÍ de
  `01-spec-RF-94.md`).
- Cambiar `src/app/api/salud/route.ts`: hoy ya pasa `process.env` a `estadoSalud` después de `await connection()`,
  así que la variable se lee en cada petición. El cambio de esa ruta es del bloque 3 (→ #161 bloque 3 · RF-94 ·
  Spec §7.8, su §4).
- Acortar, validar o transformar el hash (se devuelve tal como lo trae la variable). Leer otra variable distinta de
  `RAILWAY_GIT_COMMIT_SHA` o sacar el commit desde git.
- Tocar la consulta a `leads` (`supabaseResponde`), su URL, su tiempo de espera o la lógica de 503.
- Tocar el flujo `supabase-despierto` (`n8n/workflows/pruebas/supabase-despierto.json`, `n8n/codigo/`) o su prueba:
  avisa por la salida de error del nodo HTTP (código de estado), no lee el cuerpo.
- Actualizar el ejemplo de cuerpo de `docs/brain/infra-y-cuentas.md` §3 o `docs/brain/INDICE.md` (brain; lo hace el
  bibliotecario si corresponde). Marcar RF-92 como construido en la Spec (`docs/_md/`, lo hace `<responsable>`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/supabase.ts` | modificar | `EstadoSalud.cuerpo` suma `commit: string`; `estadoSalud` lo llena desde `env.RAILWAY_GIT_COMMIT_SHA` o con `"desconocido"` |
| `src/lib/supabase.test.ts` | modificar | casos C1..C5; ajustar el cuerpo esperado de los tres casos de «estadoSalud (tarea 119)» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 161`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio:**
- **C1** · Dado `env = { SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co", SUPABASE_SECRET_KEY: "sb_secret_x",
  RAILWAY_GIT_COMMIT_SHA: "0b078a2c4d5e6f708192a3b4c5d6e7f809112233" }` y un `fetch` simulado que responde 200 `[]`
  · Cuando se llama `estadoSalud(env, fetchImpl)` · Entonces devuelve exactamente (`toStrictEqual`)
  `{ status: 200, cuerpo: { ok: true, supabase: "ok", commit: "0b078a2c4d5e6f708192a3b4c5d6e7f809112233" } }` y
  `fetchImpl` se llamó 1 vez.
  · **Verifica:** `src/lib/supabase.test.ts` › «C1 · salud trae el commit cuando la variable está»
- **C2** · Dado un `env` sin `RAILWAY_GIT_COMMIT_SHA`, en sus tres estados: (a) `{}`; (b) con `SUPABASE_URL` y
  `SUPABASE_SECRET_KEY` de C1 y `fetch` que responde 200 `[]`; (c) con las mismas dos variables y `fetch` que responde
  503 · Cuando se llama `estadoSalud(env, fetchImpl)` en cada uno · Entonces devuelve exactamente (a)
  `{ status: 503, cuerpo: { ok: true, supabase: "sin_configurar", commit: "desconocido" } }` sin llamar a `fetchImpl`;
  (b) `{ status: 200, cuerpo: { ok: true, supabase: "ok", commit: "desconocido" } }`; (c)
  `{ status: 503, cuerpo: { ok: false, supabase: "error", commit: "desconocido" } }`.
  · **Verifica:** `src/lib/supabase.test.ts` › «C2 · sin la variable dice desconocido y el resto no cambia»
- **C3** · Dado `RAILWAY_GIT_COMMIT_SHA: "0b078a2c4d5e6f708192a3b4c5d6e7f809112233"` junto con (a) un `env` sin las
  variables de Supabase y (b) las variables de Supabase de C1 con un `fetch` que rechaza con `new Error("sin red")`
  · Cuando se llama `estadoSalud(env, fetchImpl)` · Entonces (a) devuelve
  `{ status: 503, cuerpo: { ok: true, supabase: "sin_configurar", commit: "0b078a2c4d5e6f708192a3b4c5d6e7f809112233" } }`
  y (b) `{ status: 503, cuerpo: { ok: false, supabase: "error", commit: "0b078a2c4d5e6f708192a3b4c5d6e7f809112233" } }`:
  con la variable, el 503 de RF-33 no cambia.
  · **Verifica:** `src/lib/supabase.test.ts` › «C3 · con el commit, todo lo que no es ok sigue en 503»
- **C4** · Dado el `env` de C1 con `RAILWAY_GIT_COMMIT_SHA` igual a `""` y, en otra llamada, igual a `"   "`, y un
  `fetch` que responde 200 `[]` · Cuando se llama `estadoSalud(env, fetchImpl)` · Entonces en las dos devuelve
  `{ status: 200, cuerpo: { ok: true, supabase: "ok", commit: "desconocido" } }`.
  · **Verifica:** `src/lib/supabase.test.ts` › «C4 · una variable vacía dice desconocido»
- **C5** · Dado el `env` de C1 más `HUBSPOT_TOKEN: "valor-ficticio-hubspot"` y `N8N_HMAC_SECRET: "valor-ficticio-hmac"`
  · Cuando se llama `estadoSalud(env, fetchImpl)` con `fetch` que responde 200 `[]` · Entonces
  `Object.keys(cuerpo).sort()` es `["commit", "ok", "supabase"]` y `JSON.stringify(cuerpo)` no contiene
  `sb_secret_x`, `abcdefghijklmnopqrst`, `valor-ficticio-hubspot` ni `valor-ficticio-hmac`.
  · **Verifica:** `src/lib/supabase.test.ts` › «C5 · el cuerpo solo trae ok, supabase y commit»
- **C6** · Dado el cambio aplicado · Cuando se corre `pnpm typecheck` · Entonces termina con código 0 (el tipo
  `EstadoSalud` declara `commit` y `src/app/api/salud/route.ts` compila sin cambios).
  · **Verifica:** `pnpm typecheck` (paso del gate), sin errores.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura en la base ni en el orquestador. La ruta es pública y ya corre en
  `production`: el campo nuevo es un hash de git, que la Spec RF-92 declara público. Lo grave sería que el cuerpo
  llevara otra variable del `env` (`estadoSalud` recibe `process.env` entero): lo cubre C5.
- **Riesgo de contrato:** el flujo `supabase-despierto` y el cron del hosting deciden por el código de estado, no por
  el cuerpo (`n8n/workflows/pruebas/supabase-despierto.json`, aviso por la salida de error). C2 y C3 fijan que el
  estado no cambia.
- **Riesgo de choque entre bloques:** `src/lib/supabase.ts` solo lo toca este bloque; el bloque 3 (RF-94) envuelve a
  `estadoSalud` desde `src/lib/salud.ts` sin cambiarla. Si el bloque 3 se construye después, recibe el cuerpo con
  `commit` y lo pasa tal cual (su §3 NO).
- **Nivel esperado: medio.** Lo sube `src/lib/supabase.ts` (`riesgo.reglas_proyecto` de `factory.config.json`). Lo
  subiría a alto tocar `next.config.ts`, la configuración del despliegue, `docs/brain/INDICE.md` o `docs/_md/**`.
  `src/app/api/salud/route.ts` también es medio (capa de servidor), pero queda fuera de §4. La tanda entera sale
  alta por otros bloques (la migración y la escritura en Calendly), no por este.
- **S1** · La variable del hosting es `RAILWAY_GIT_COMMIT_SHA` · fuente: skill `stack-app` §Railway («sirve para el
  chequeo de salud») y `CLAUDE.md` §Contexto (producción en Railway).
- **S2** · `commit` va en las tres respuestas, también en las 503 · fuente: RF-92 dice «agrega» sin condición, y el
  recolector del diseño §8.1 lee `commit_dev` y `supabase_ok` de la misma llamada aunque `supabase` no esté `ok`.
- **S3** · Una variable vacía o solo con espacios cuenta como «no está» y da `desconocido` · fuente: RF-92 («o
  `desconocido` si no está») y diseño §8.2 fila 3, que espera solo con `desconocido`: un `commit: ""` se leería como
  un commit real. Un valor no vacío se devuelve tal cual.
- **S4** · La variable se lee del `env` que recibe `estadoSalud`, que la ruta llena con `process.env` en cada petición
  tras `await connection()` · fuente: `src/app/api/salud/route.ts` (líneas 12 a 14) y skill `stack-app` (con
  `cacheComponents`, la ruta no se prerenderiza).
- **S5** · El hash va entero, no acortado a 7 caracteres como en el ejemplo de resumen del diseño §16.1 («commit
  0b078a2») · fuente: RF-92 («con el valor de la variable»); acortarlo es cosa de quien lo muestra.

## 7. Preguntas abiertas
- Ninguna. Las respuestas del issue no dejan nada abierto para RF-92.

## 8. Fuera de la Spec
- Nada: el issue pide RF-92 tal como lo trae la Spec.
