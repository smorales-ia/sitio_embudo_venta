# Spec · tarea 66 · RN-16 · si un servicio falla, la persona sigue y la salida queda pendiente

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 · **Bloque:** 3/4 (cola de salida, rutas firmadas y workflow embudo-salidas)

## 1. Objetivo
Probar que, con la oferta `escritura`, `registrarLead` nunca bloquea a la persona: si HubSpot falla responde 202 y deja
el lead en Supabase con `hubspot_sincronizado = false` (así su salida `crm` sigue `pendiente` en la cola), y si
Supabase falla deja la fila completa, con su `oferta`, en los logs. Es la regla que extiende RF-17 y RF-32 a la oferta
nueva; la oferta `diagnostico` no cambia.

## 2. Contexto (fuentes)
- Spec §6.3 · RN-16 (regla y su criterio: `src/lib/registroLead.test.ts` «con oferta escritura y HubSpot caído
  responde 202 y la salida queda pendiente»). Sin ⚠ en el mapa.
- Spec §2.1 · RF-16 (2 reintentos en 5xx) y RF-17 (sin HubSpot: logs y 202). Spec §2.5 · RF-30 (orden Supabase →
  HubSpot → marca `hubspot_sincronizado`) y RF-32 (Supabase caído: fila completa en los logs, 1 reintento, HubSpot igual
  se intenta).
- Spec §6.3 · RF-42 (`oferta` opcional en `POST /api/lead`; `toLeadRow` la escribe; trigger de `leads` que encola en
  `salidas(destino='crm')`) y RF-44 (una salida `crm` de un lead con `hubspot_sincronizado = true` nace `hecha`; con
  `false`, se reintenta).
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §2 (principio 3, «Nada bloquea a la persona»), §4.2
  (triggers) y §5 (última viñeta: la cola marca hecha cuando `hubspot_sincronizado = true`). El issue lo pide como
  supuesto.
- Skill `plataforma-datos` (§Supabase: si uno falla el otro igual se intenta; nunca bloquea) y skill `reglas-proyecto`
  (§Textos y tono: si algo falla del lado del servidor, la persona sigue avanzando).
- Código medido (FA-48): `src/lib/registroLead.ts` ya cumple RF-30 y RF-32 para `diagnostico`; `Lead` y `toLeadRow` aún
  no tienen `oferta` (Grep `oferta` en `src/` solo halla `src/content/email-s1.ts` y `src/content/sitio.ts`), y no existe
  `salidas` ni la migración `20261214120000_embudo_escritura.sql`. Lo traen los bloques 1 (RF-42) y 3 (RF-44) de esta tanda.

## 3. Alcance
**SÍ**
- Con `oferta: "escritura"` y HubSpot caído: `registrarLead` responde 202, guarda el lead en `leads` con `oferta` y anota
  `hubspot_sincronizado: false`; ninguna llamada marca una salida como `hecha`.
- Con `oferta: "escritura"` y HubSpot caído: el lead queda en los logs con el evento `lead_hubspot_fallido` (RF-17).
- Con `oferta: "escritura"` y Supabase caído o sin configurar: 202, HubSpot igual se intenta y la fila completa, con
  `oferta: "escritura"`, queda en el log `lead_supabase_fallido` o `lead_sin_supabase` (RF-32).
- Con `oferta: "escritura"` y sin red: `registrarLead` no lanza y responde 202 (nadie queda bloqueado ni se pierde el lead).
- La oferta `diagnostico` no cambia: los 5 casos de hoy de `src/lib/registroLead.test.ts` siguen iguales y en verde.

**NO**
- El campo `oferta` en `Lead`, `leadSchema`, `toLeadRow` y `POST /api/lead` (→ RF-42 de esta tanda, bloque 1 · Spec §6.3).
- La migración: la tabla `salidas`, su estado inicial y el trigger de `leads` que encola la salida `crm` (→ RF-42 de
  esta tanda, bloque 1 · Spec §6.3).
- `src/lib/salidas.ts`, sus rutas `POST /api/salidas/*`, la regla «nace hecha si HubSpot ya sincronizó» y el reintento
  de la salida (→ RF-44 de esta tanda, bloque 3 · Spec §6.3).
- RN-16 aplicada a la agenda (webhook de Calendly con `citas`), al correo (avisos de la cita) y a la red (Meta): ese
  código no existe en esta tanda; lo construyen RF-47 y RF-48 (tanda B, Spec §6.4) y RF-59 (tanda E, Spec §6.9), aún
  sin issue (`docs/embudo-escritura/02-plan-construccion-tandas.md` líneas 87 y 119).
- Cambiar `src/lib/hubspot.ts` (RF-43 lo envuelve sin cambiarlo), los eventos de log existentes, el orden de RF-30 o
  el código de respuesta 200/202.
- `src/app/api/lead/route.ts` (no hace falta: devuelve el `status` de `registrarLead`).
- Cualquier dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/registroLead.test.ts` | modificar | casos C1 a C5 con `oferta: "escritura"`; los 5 casos de hoy no se tocan (C6) |
| `src/lib/registroLead.ts` | modificar | solo si C1 a C5 quedan en rojo con los bloques 1 y 3 ya construidos (p. ej. si RF-44 hace que la app marque salidas `hecha`: solo con HubSpot guardado); sin cambiar el orden ni los eventos de RF-30 y RF-32 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (en todos: `fetch` simulado por host como `fetchPorHost` del archivo, `sleep` simulado, `ahora` fijo
`2026-11-28T20:00:00.000Z`, Supabase `{ url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" }`,
`hubspot.token = "pat-123"` y el lead inventado `{ email: "prueba@estudio.cl", paso: "contacto", nombre: "Cliente
Prueba", empresa: "Estudio Prueba", aceptaPrivacidad: true, oferta: "escritura" }`):

- **C1** · Dado el lead de oferta `escritura`, Supabase que responde 201 a cada llamada y HubSpot que responde 503 a
  cada intento · Cuando se llama `registrarLead` · Entonces resuelve `{ status: 202, guardadoEnSupabase: true,
  guardadoEnHubSpot: false }`; hay exactamente 3 llamadas a `HUBSPOT_UPSERT_URL` (RF-16) y exactamente 2 a
  `/rest/v1/leads?on_conflict=email`: la primera, antes de HubSpot, con cuerpo que incluye `oferta: "escritura"` y
  `email: "prueba@estudio.cl"`; la última, después de HubSpot, con cuerpo igual a `{ email: "prueba@estudio.cl",
  hubspot_sincronizado: false, hubspot_intento_en: "2026-11-28T20:00:00.000Z" }`
  · **Verifica:** `src/lib/registroLead.test.ts` › «C1 · con oferta escritura y HubSpot caído responde 202 y la salida queda pendiente»
- **C2** · Dado el mismo escenario de C1 · Cuando se llama `registrarLead` · Entonces ningún cuerpo de ninguna llamada
  a `fetch` contiene el texto `"hecha"` (la app no da por hecha la salida `crm` de ese lead; queda `pendiente` para la
  cola, RF-44)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C2 · con oferta escritura y HubSpot caído no marca ninguna salida como hecha»
- **C3** · Dado el mismo escenario de C1 · Cuando se llama `registrarLead` · Entonces `logger.error` recibe un JSON con
  `evento: "lead_hubspot_fallido"` cuyo `payload` contiene `prueba@estudio.cl` (el lead queda en los logs, RF-17)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C3 · con oferta escritura y HubSpot caído el lead queda en los logs»
- **C4** · Dado el lead de oferta `escritura`, Supabase que responde 503 a cada intento y HubSpot que responde 200 ·
  Cuando se llama `registrarLead` · Entonces resuelve `{ status: 202, guardadoEnSupabase: false, guardadoEnHubSpot:
  true }`; hay exactamente 2 llamadas a Supabase (1 reintento, RF-32) y 1 a HubSpot, sin marca posterior; el primer
  JSON de `logger.error` tiene `evento: "lead_supabase_fallido"`, `fila.email: "prueba@estudio.cl"` y
  `fila.oferta: "escritura"`. Con `supabase: null` y HubSpot 200, resuelve `{ status: 202, guardadoEnSupabase: false,
  guardadoEnHubSpot: true }` y el primer JSON de `logger.log` tiene `evento: "lead_sin_supabase"` y
  `fila.oferta: "escritura"`
  · **Verifica:** `src/lib/registroLead.test.ts` › «C4 · con oferta escritura y Supabase caído o sin configurar la fila con su oferta queda en los logs»
- **C5** · Dado el lead de oferta `escritura` y un `fetch` que lanza `Error("sin red")` en cada llamada · Cuando se
  llama `registrarLead` · Entonces la promesa resuelve (no rechaza) `{ status: 202, guardadoEnSupabase: false,
  guardadoEnHubSpot: false }`, y `logger.error` recibe un JSON con `evento: "lead_supabase_fallido"` y
  `fila.oferta: "escritura"` y otro con `evento: "lead_hubspot_fallido"`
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
  producción de Supabase ni con HubSpot (skill `plataforma-datos` §Nunca). Esta RN no aplica la migración ni configura n8n.
- **Riesgo de lógica para RF-44 e INT-1 (no de esta RN):** el trigger de RF-42 encola la salida `crm` en el primer
  upsert, **antes** de llamar a HubSpot. Si la regla «nace hecha si `hubspot_sincronizado = true`» (RF-44) lee el valor
  que dejó el paso anterior (p. ej. contacto sincronizado y ahora preguntas con HubSpot caído), la salida nacería `hecha`
  y el cambio no llegaría nunca al CRM, contra RN-16 («nunca se pierde un lead»). La spec de RF-44 o la de INT-1 debería
  probar el recorrido de dos pasos (paso 1 sincronizado, paso 2 con HubSpot caído → la salida del paso 2 queda
  `pendiente`). Es técnico, no de producto.
- **Riesgo de bloqueo:** si el trigger de `salidas` (RF-42) falla dentro de la base, el upsert de `leads` entero falla
  y el lead queda solo en los logs (C4 lo cubre: la persona sigue). Lo revisa el bloque 1.
- **Nivel esperado:** bajo por los archivos de esta RN (`src/lib/registroLead*.ts`, lib pura y su test). Lo subiría a
  medio tocar `src/app/api/lead/route.ts` (`src/app/api/**`) o cambiar qué se escribe en HubSpot (juicio de la skill
  `plataforma-datos`). La tanda completa sale **alta** por la migración del bloque 1 (`supabase/migrations/**`, skill
  `plataforma-datos`): no entra sola.
- **S1** · Al construir este bloque, `Lead` acepta `oferta?: "diagnostico" | "escritura"` y `toLeadRow` la copia a la
  columna `oferta` solo si viene (Spec RF-42, bloque 1, base de la tanda). Sin eso C1, C4 y C5 no compilan.
- **S2** · La salida `crm` la crea el trigger de `leads` en la base y queda `pendiente` mientras
  `hubspot_sincronizado = false` (Spec RF-42 y RF-44; diseño §4.2 y §5). Por eso, en la app, «la salida queda
  pendiente» se observa como: el upsert lleva `oferta`, la marca dice `false` y nada marca `hecha` (C1 y C2).
- **S3** · Con oferta `escritura` la llamada directa a HubSpot de RF-15 se sigue haciendo («La llamada directa a
  HubSpot de RF-15 se mantiene», Spec RF-44; issue §Notas). Si RF-43 la cambiara por el adaptador, C1 sigue valiendo
  mientras la llamada vaya a `HUBSPOT_UPSERT_URL`.
- **Nota:** el redactor no tiene terminal en esta etapa: los comandos de C6 no se corrieron; su forma es la de `git
  diff` con `':(exclude).fabrica'` (FA-137) y la de vitest del proyecto.

## 7. Preguntas abiertas
- Ninguna bloquea. P1 · ¿La regla «nace hecha» de RF-44 mira el resultado de HubSpot del paso actual o el valor previo
  de `hubspot_sincronizado`? · **Bloquea:** no · **Se resuelve con:** Spec RF-44 y diseño §5 (lo decide la spec de
  RF-44 o la de INT-1; ver §6).

## 8. Fuera de la Spec
- Nada: el issue pide RN-16 tal como la enuncia la Spec §6.3.
