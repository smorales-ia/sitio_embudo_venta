# Spec · tarea 66 · RN-16 · si un servicio falla, la persona sigue y la salida queda pendiente

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 · **Bloque:** 3/4 (cola de salida, rutas firmadas y workflow embudo-salidas, junto a RF-44 y RN-15)
- **Versión:** reescrita con las «Respuestas» de Sergio en `issue.md` (DF-047). Ninguna respuesta es de RN-16; la tocan RF-42 · P1, RF-43 · P1 y RF-44 · P1.

## 1. Objetivo
Probar que, con la oferta `escritura`, `registrarLead` nunca bloquea a la persona ni pierde el lead: si HubSpot falla
responde 202 y deja el lead en Supabase con `hubspot_sincronizado = false` (así su salida `crm` queda `pendiente` y la
reintenta después la propia app en la pasada de la cola), y si Supabase falla deja la fila completa, con su `oferta` y
sus respuestas, en los logs. Extiende RF-17 y RF-32 a la oferta nueva; la oferta `diagnostico` no cambia.

## 2. Contexto (fuentes)
- Spec §6.3 · RN-16 (regla y su criterio: `src/lib/registroLead.test.ts` «con oferta escritura y HubSpot caído responde
  202 y la salida queda pendiente»). Sin ⚠ en el mapa.
- Spec §2.1 · RF-16 (2 reintentos en 5xx) y RF-17 (sin HubSpot o tras el fallo: logs y 202). Spec §2.5 · RF-30 (orden
  Supabase → HubSpot → marca `hubspot_sincronizado`), RF-31 (upsert por email) y RF-32 (Supabase caído: fila completa
  en los logs, 1 reintento, HubSpot igual se intenta).
- Spec §6.3 · RF-42 (`oferta` y las respuestas de la oferta en `POST /api/lead`; `toLeadRow` las escribe; trigger de
  `leads` que encola en `salidas(destino='crm')`) y RF-44 (la salida `crm` de un lead con `hubspot_sincronizado = true`
  nace `hecha`; con `false`, se reintenta).
- **Respuestas** (`issue.md` §Respuestas):
  - RF-42 · P1: una fila por email; la oferta más reciente manda; el historial queda en `lead_eventos` (C1).
  - RF-43 · P1: el rol de la oferta `escritura` queda solo en Supabase (no va a HubSpot): si Supabase falla, la única
    copia de las respuestas de la oferta es la fila del log (C4, C5).
  - RF-44 · P1: las salidas al CRM las manda la app con su `HUBSPOT_TOKEN`, en la pasada de `POST /api/salidas/pendientes`
    (spec de RF-44, S1 y C9/C10); `registrarLead` no toca `salidas` (C2).
- Specs hermanas del bloque y de la tanda (leídas): `01-spec-RF-42.md` (C5: forma de `toLeadRow` con oferta; C7: con
  oferta `escritura` las respuestas van a Supabase y no a HubSpot, en este mismo archivo de prueba; C13: el trigger encola
  la salida `crm` en el primer upsert), `01-spec-RF-44.md` (S2 y C9: «nace hecha» exige `hubspot_intento_en >= creado_en`
  de la salida, así el paso 2 de un lead ya sincronizado se reintenta) y `01-spec-INT-1.md` (§3: recorrido de dos pasos
  paso 1 `hecha` → paso 2 `pendiente` → reintento `hecha`). Con eso queda resuelta la pregunta P1 de la versión anterior.
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §2 principio 3 («Nada bloquea a la persona», línea 60) y §5
  (línea 152: la cola marca hecha cuando `hubspot_sincronizado = true`). El issue lo pide como supuesto.
- Skill `plataforma-datos` (§Supabase: si uno falla el otro igual se intenta; nunca bloquea; `fetch` simulado siempre) y
  skill `reglas-proyecto` (§Textos y tono: si algo falla del lado del servidor, la persona sigue avanzando).
- Código medido (FA-48), 15-dic-2026: `src/lib/registroLead.ts` ya cumple RF-30 y RF-32 para `diagnostico` y nunca
  lanza; `Lead` y `toLeadRow` aún no tienen `oferta` (Grep `oferta` en `src/`: solo `src/content/sitio.ts`); no existen
  `salidas` ni la migración `20261214120000_embudo_escritura.sql`. Lo traen los bloques 1 (RF-42) y 3 (RF-44).
  `processLead` reintenta 2 veces (`maxRetries` 2) y su log `lead_hubspot_fallido` trae `payload` con el email.

## 3. Alcance
**SÍ**
- Con oferta `escritura` y HubSpot caído: `registrarLead` responde 202, guarda el lead (con `oferta` y sus respuestas)
  en `leads` por email y anota `hubspot_sincronizado: false`.
- Con oferta `escritura` y HubSpot caído: `registrarLead` no escribe en `salidas` ni marca nada como `hecha` (la salida
  queda `pendiente` para la pasada de la app, RF-44).
- Con oferta `escritura` y HubSpot caído: el lead queda en los logs con el evento `lead_hubspot_fallido` (RF-17).
- Con oferta `escritura` y Supabase caído o sin configurar: 202, HubSpot igual se intenta y la fila completa, con
  `oferta` y las respuestas de la oferta, queda en el log `lead_supabase_fallido` o `lead_sin_supabase` (RF-32).
- Con oferta `escritura` y sin red: `registrarLead` no lanza, responde 202 y la fila completa queda en los logs.
- La oferta `diagnostico` no cambia: los 5 casos de hoy de `src/lib/registroLead.test.ts` siguen iguales y en verde.

**NO**
- `oferta` y `respuestasEscritura` en `Lead`, `leadSchema`, `toLeadRow`, y el caso «con oferta escritura las respuestas
  van a Supabase y no a HubSpot» (→ #66 · RF-42 · Spec §6.3, bloque 1; `01-spec-RF-42.md` C5 y C7).
- La migración: tabla `salidas`, su estado inicial y el trigger de `leads` que encola la salida `crm` (→ #66 · RF-42 ·
  Spec §6.3, bloque 1; `01-spec-RF-42.md` C10 y C13).
- `src/lib/salidas.ts`, las rutas `POST /api/salidas/*`, la regla «nace hecha» y el reintento de la salida `crm` con el
  `HUBSPOT_TOKEN` de la app (→ #66 · RF-44 · Spec §6.3, mismo bloque; `01-spec-RF-44.md` C8 a C12).
- El recorrido de dos pasos de la salida `crm` (→ #66 · INT-1, bloque 4; `01-spec-INT-1.md` §3 «Estados»).
- RN-16 aplicada a la agenda (webhook de Calendly con `citas`), al correo (avisos de la cita) y a la red (Meta): ese
  código no existe en esta tanda; lo construyen RF-47 y RF-48 (tanda B, Spec §6.4) y RF-59 (tanda E, Spec §6.9), aún
  sin issue (`docs/embudo-escritura/02-plan-construccion-tandas.md`).
- Cambiar `src/lib/hubspot.ts`, `src/lib/supabase.ts`, los eventos de log existentes, el orden de RF-30 o el código de
  respuesta 200/202.
- `src/app/api/lead/route.ts` (no hace falta: devuelve el `status` de `registrarLead`).
- Cualquier dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/registroLead.test.ts` | modificar | casos C1 a C5 con oferta `escritura`; los 5 casos de hoy (y el C7 de RF-42 del bloque 1) no se tocan (C6) |
| `src/lib/registroLead.ts` | modificar | solo si C1 a C5 quedan en rojo con los bloques 1 y 2 ya construidos; sin cambiar el orden ni los eventos de RF-30 y RF-32, y sin llamar a `salidas` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores comunes (inventados): `fetch` simulado por host como `fetchPorHost` del archivo, `sleep`
simulado, `ahora` fijo `2026-11-28T20:00:00.000Z`, Supabase `{ url: "https://abcdefghijklmnopqrst.supabase.co", key:
"sb_secret_x" }`, `hubspot.token = "pat-123"` y el lead de la oferta `{ email: "prueba@estudio.cl", paso: "preguntas",
oferta: "escritura", calificacion: "califica", respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias:
"si", plazo: "este_mes" } }` (forma de `01-spec-RF-42.md` C5). No hay pantalla: no aplica feedback de progreso ni
mensaje canónico; el camino de error es el de cada servicio caído (C1 a C5).

- **C1** · Dado el lead de la oferta, Supabase que responde 201 a cada llamada y HubSpot que responde 503 a cada intento
  · Cuando se llama `registrarLead` · Entonces resuelve `{ status: 202, guardadoEnSupabase: true, guardadoEnHubSpot:
  false }`; hay exactamente 3 llamadas a `HUBSPOT_UPSERT_URL` (RF-16) y exactamente 2 a una URL que contiene
  `/rest/v1/leads?on_conflict=email`, en el orden supabase, hubspot ×3, supabase; el cuerpo de la primera incluye
  `email: "prueba@estudio.cl"`, `oferta: "escritura"`, `rol: "titular"`, `operaciones_mes: "6-15"`, `mutuarias: "si"` y
  `plazo: "este_mes"`; el de la última es igual a `{ email: "prueba@estudio.cl", hubspot_sincronizado: false,
  hubspot_intento_en: "2026-11-28T20:00:00.000Z" }`
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 (una fila por email) y RF-43 · P1 (las respuestas de la oferta viven solo en Supabase)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C1 · con oferta escritura y HubSpot caído responde 202 y la salida queda pendiente»
- **C2** · Dado el mismo escenario de C1 · Cuando se llama `registrarLead` · Entonces ninguna URL llamada contiene
  `/rest/v1/salidas` y ningún cuerpo de ninguna llamada a `fetch` contiene el texto `"hecha"` (la salida `crm` de ese
  lead queda `pendiente`; la manda después la app en la pasada de la cola, RF-44)
  · **Respuesta:** issue.md §Respuestas RF-44 · P1 (las salidas al CRM las manda la app con su `HUBSPOT_TOKEN`, en la pasada de `POST /api/salidas/pendientes`)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C2 · con oferta escritura y HubSpot caído no toca salidas ni marca nada como hecha»
- **C3** · Dado el mismo escenario de C1 · Cuando se llama `registrarLead` · Entonces `logger.error` recibe un JSON con
  `evento: "lead_hubspot_fallido"` cuyo `payload` (en texto) contiene `prueba@estudio.cl` (el lead queda en los logs, RF-17)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C3 · con oferta escritura y HubSpot caído el lead queda en los logs»
- **C4** · Dado el lead de la oferta, Supabase que responde 503 a cada intento y HubSpot que responde 200 · Cuando se
  llama `registrarLead` · Entonces resuelve `{ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot: true }`; hay
  exactamente 2 llamadas a Supabase (1 reintento, RF-32) y 1 a HubSpot, sin marca posterior; el primer JSON de
  `logger.error` tiene `evento: "lead_supabase_fallido"` y su `fila` trae `email: "prueba@estudio.cl"`, `oferta:
  "escritura"`, `rol: "titular"`, `operaciones_mes: "6-15"`, `mutuarias: "si"` y `plazo: "este_mes"`. Y Dado
  `supabase: null` y HubSpot 200 · Entonces resuelve `{ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot:
  true }` y el primer JSON de `logger.log` tiene `evento: "lead_sin_supabase"` y una `fila` con esas mismas seis claves
  y valores
  · **Respuesta:** issue.md §Respuestas RF-43 · P1 (sin Supabase, la fila del log es la única copia de las respuestas de la oferta)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C4 · con oferta escritura y Supabase caído o sin configurar la fila con su oferta queda en los logs»
- **C5** · Dado el lead de la oferta y un `fetch` que lanza `Error("sin red")` en cada llamada · Cuando se llama
  `registrarLead` · Entonces la promesa resuelve (no rechaza) `{ status: 202, guardadoEnSupabase: false,
  guardadoEnHubSpot: false }`, y `logger.error` recibe un JSON con `evento: "lead_supabase_fallido"` cuya `fila` trae
  `oferta: "escritura"` y `rol: "titular"`, y otro con `evento: "lead_hubspot_fallido"`
  · **Verifica:** `src/lib/registroLead.test.ts` › «C5 · con oferta escritura y sin red nunca lanza y el lead queda en los logs»
- **C6** · Dado `src/lib/registroLead.test.ts` de `origin/dev` · Cuando se corre la suite de la rama · Entonces los 5
  casos de hoy («guarda primero en Supabase, después en HubSpot y marca la sincronización», «si HubSpot falla, el lead
  queda en Supabase marcado como pendiente y responde 202», «si Supabase falla, igual intenta HubSpot y deja la fila
  completa en los logs», «sin configuración de Supabase, avisa en los logs y sigue con HubSpot», «nunca lanza aunque no
  haya red») pasan con el mismo nombre, y el diff de ese archivo no quita ninguna línea (solo agrega)
  · **Verifica:** `pnpm vitest run src/lib/registroLead.test.ts` lista esos 5 nombres como pasados; y
  `git diff origin/dev...HEAD -- src/lib/registroLead.test.ts ':(exclude).fabrica'` no muestra ninguna línea que
  empiece con `-` salvo la cabecera `---`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura real: las pruebas usan `fetch` simulado y no hablan con el proyecto de
  producción de Supabase ni con HubSpot (skill `plataforma-datos` §Nunca). Esta RN no aplica la migración ni configura
  n8n; si `registroLead.ts` cambiara, lo que escribe en `leads` y en HubSpot en producción no puede cambiar (C1, C4).
- **Riesgo de pérdida (resuelto en las hermanas):** el trigger de RF-42 encola la salida `crm` en el primer upsert,
  antes de llamar a HubSpot. «Nace hecha» con el valor de un paso anterior perdería el cambio del paso actual; lo evitan
  `01-spec-RF-44.md` S2 y C9 (`hubspot_intento_en >= creado_en`) y lo recorre `01-spec-INT-1.md` (dos pasos). Esta RN
  solo garantiza su mitad: con HubSpot caído la marca dice `false` (C1) y nada marca `hecha` (C2).
- **Riesgo de bloqueo:** si el trigger de `salidas` (RF-42) falla dentro de la base, el upsert de `leads` entero falla y
  el lead queda solo en los logs (C4 lo cubre: la persona sigue). Lo cuida `01-spec-RF-42.md` (`on conflict (clave) do nothing`).
- **Nivel esperado:** bajo por los archivos de esta RN (`src/lib/registroLead*.ts`, lib pura y su test). Lo subiría a
  medio tocar `src/app/api/lead/route.ts` (`src/app/api/**`) o cambiar qué se escribe en HubSpot (juicio de la skill
  `plataforma-datos`). La tanda completa sale **alta** por la migración del bloque 1 (`supabase/migrations/**`) y el
  workflow de RF-44: no entra sola.
- **S1** · Al construir este bloque, `Lead` acepta `oferta` y `respuestasEscritura`, y `toLeadRow` las copia a `oferta`,
  `rol`, `operaciones_mes`, `mutuarias` y `plazo` (`01-spec-RF-42.md` C5, bloque 1, base de la tanda). Sin eso C1, C4 y
  C5 no compilan o quedan en rojo.
- **S2** · La salida `crm` la crea el trigger de `leads` en la base y queda `pendiente` mientras la pasada de la app no
  la resuelva (Spec RF-42 y RF-44; `01-spec-RF-44.md` S1, S2). En `registrarLead` «la salida queda pendiente» se observa
  así: el upsert lleva `oferta`, la marca dice `false` y nada toca `salidas` ni marca `hecha` (C1 y C2).
- **S3** · Con oferta `escritura` la llamada directa a HubSpot de RF-15 se sigue haciendo («La llamada directa a HubSpot
  de RF-15 se mantiene», Spec RF-44; issue §Notas; `01-spec-RF-42.md` C7), sin las respuestas de la oferta (Respuesta
  RF-43 · P1).
- **S4** · El redactor no tiene terminal en esta etapa: los comandos de C6 no se corrieron; su forma es la de `git diff`
  con `':(exclude).fabrica'` (FA-137) y la del script `test` del proyecto (`vitest run`).

## 7. Preguntas abiertas
- Ninguna. La P1 de la versión anterior («nace hecha» con el valor previo de `hubspot_sincronizado`) la resolvieron las
  specs de RF-44 (S2, C9) e INT-1 (§3); las Respuestas de Sergio no la contradicen.

## 8. Fuera de la Spec
- Nada: el issue pide RN-16 tal como la enuncia la Spec §6.3.
