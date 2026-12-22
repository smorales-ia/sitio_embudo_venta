# Spec · bloque 2/6 · etapas desde el CRM y orden de avance (tarea escritura-c)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-52 · C1». -->

- **Bloque:** 2/6 · **RF:** RF-52, RN-18 · **Base:** no

---

<!-- 01-spec-RF-52.md -->
# Spec · tarea escritura-c · RF-52 · etapas del CRM de vuelta al cerebro (`POST /api/crm/etapas`)

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #escritura-c (tanda, bloque 2/6)

## 1. Objetivo

Cuando Sergio mueve a mano un negocio del pipeline «Escritura en un clic» del CRM, ese cambio vuelve al cerebro:
una ruta firmada `POST /api/crm/etapas`, que n8n dispara cada hora con el workflow `embudo-crm-etapas`, lee los
negocios modificados, traduce la etiqueta de la etapa a `leads.etapa_venta` y la aplica **solo si avanza** (RN-18).
Sin esto, la etapa que el responsable mueve en el CRM nunca llega a Supabase y la métrica y la secuencia de correo
quedan ciegas.

## 2. Contexto (fuentes)

- **Spec §6.5 · RF-52** (el requisito): `POST /api/crm/etapas` con firma `X-Iapro-Firma` y `N8N_HMAC_SECRET`,
  `[{ idExterno, etapa, email }]`, workflow `embudo-crm-etapas` cada hora (negocios del pipeline modificados desde la
  última pasada), mapeo de la etiqueta de la etapa a `etapa_venta`, aplicación según RN-18 con su `lead_eventos`, y
  «Sin `IF` de negocio en n8n».
- **Spec §6.5 · RN-18** (qué es avanzar): orden `lead` → `calificado` → `demo_agendada` → `demo_hecha` → `prueba` →
  `cliente`; la app nunca retrocede una etapa que el responsable movió a mano; `perdido` lo pone el responsable.
- **Spec §6.5 · RF-51** (el negocio y su id): lo construye el bloque 1 de esta tanda; aquí solo se lee lo que el CRM
  informa.
- **Spec §6.3 · RN-15** (la app decide, n8n transporta) y **RN-16** (nadie se queda sin avanzar: una herramienta caída
  no rompe la pasada).
- **Spec §2.5** (Supabase es la fuente principal) y **Spec RF-43 / RNF-08** (toda herramienta por su adaptador de
  `src/lib/proveedores/`).
- **Diseño:** `docs/embudo-escritura/01-diseno-construccion.md` §5 (línea 86: los tres archivos de «CRM: negocio y
  etapas»), §6 (líneas 166–167: `embudo-crm-etapas` cada hora) y §15 (línea 382: la tabla de rutas firmadas).
- **Skills de proyecto:** `plataforma-automatizacion` (§La regla de oro, C5 y C10: n8n no habla con el CRM;
  §Firmas y webhooks: `t=<unix>,v1=<hex>`, 180 s, 401 sin firma, 503 sin secreto) · `plataforma-datos` (el email en el
  cuerpo y nunca en la URL; `crearProveedorCrm` devuelve `null` sin token; ninguna propiedad nueva de HubSpot) ·
  `stack-app` (Route Handler que valida con zod y no exporta `runtime`; tests co-ubicados en `src/lib/`).
- **Código medido hoy** (premisa, FA-48): `src/app/api/crm/etapas/` **no existe**; `ProveedorCrm.negociosModificadosDesde`
  y `ETIQUETA_ETAPA` con las seis etiquetas del pipeline **ya existen** (`src/lib/proveedores/crm.ts`,
  `src/lib/proveedores/hubspot-crm.ts`, probado en `hubspot-crm.test.ts` › «C14»); la fila de `lead_eventos` la inserta
  solo el trigger `leads_evento_cambio` de `supabase/migrations/20261214120000_embudo_escritura.sql` cuando cambia
  `etapa_venta`; la función `rpc/lead_por_email` existe (`supabase/migrations/20261216120000_lead_por_email.sql`) y
  devuelve `id` y `etapa_venta`; la vuelta atrás de la demo cancelada (RF-47) ya está en
  `src/lib/calendly-webhook.ts`.

## 3. Alcance

**SÍ**

- Ruta firmada `POST /api/crm/etapas`: 503 sin `N8N_HMAC_SECRET` o sin Supabase, 401 sin firma válida sobre el cuerpo
  crudo, 400 con un cuerpo que no sirve.
- La pasada arma ella misma la lista `[{ idExterno, etapa, email }]` con `ProveedorCrm.negociosModificadosDesde` (el
  adaptador ya existe), desde la ventana de la pasada o desde el `desde` que trae el cuerpo.
- La ruta también acepta esa lista en el cuerpo, con la **etiqueta** del CRM o el valor interno de la etapa, y traduce
  las seis etiquetas del pipeline a `etapa_venta`.
- Aplicar la etapa en `leads` solo cuando es un avance según RN-18 (`perdido` desde cualquier etapa; nunca hacia atrás),
  repitiendo la condición en el filtro del PATCH.
- Camino de error de cada pieza: sin adaptador de CRM, lead inexistente, Supabase caído, CRM caído; con su log JSON sin
  datos personales y sin detalles de la herramienta.
- Workflow `embudo-crm-etapas` (cada hora, un nodo de código, sin credenciales, `active: false`) con su bloque puro en
  `n8n/codigo/` y su prueba de copia idéntica, y el workflow sumado a la lista de la guardia RN-15.

**NO**

- Crear o mover el negocio en el CRM (salidas `negocio` y `mover_negocio`) y la columna `leads.crm_negocio_id`: son de
  RF-51, bloque 1 de esta tanda (Spec §6.5, RF-51). Esta ruta **no encola ninguna salida**: lo que vino del CRM no se le
  devuelve al CRM.
- El módulo del orden de etapas (`src/lib/etapas.ts`: orden, avance, retroceso, `perdido`, cancelación de la demo) y sus
  pruebas: son de RN-18, el otro requisito del bloque 2 (Spec §6.5, RN-18). RF-52 lo consume y no lo redefine.
- Reconstruir la vuelta atrás de la demo cancelada de `src/lib/calendly-webhook.ts` (RF-47, ya construida en dev).
- Tocar `src/lib/hubspot.ts`, `src/lib/proveedores/hubspot-crm.ts` o `src/lib/salidas.ts`: lo que hace falta ya está.
- Crear una propiedad o una opción en HubSpot y crear el pipeline o sus etapas: los crea el responsable (decisión D3,
  skill `plataforma-datos`); el adaptador los busca por etiqueta.
- Cambiar la columna «Estado» de RF-52 en `docs/_md/` y regenerar el mapa: la Spec no está en §4 (riesgo alto) y el
  cierre formal de la oferta va en otra tanda (`docs/embudo-escritura/02-plan-construccion-tandas.md` §4, Tanda E).
- Guardar en Supabase la marca de la última pasada (columna nueva o tabla nueva): ninguna migración entra en este
  bloque; la ventana de la pasada la fija el cuerpo o el valor por defecto (S2).
- Secuencia de correo SE, medición por clic y baja: bloques 3, 4 y 5 de esta tanda (Spec §6.6).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/crm-etapas.ts` | crear | lógica de la ruta: verificación de firma, ventana de la pasada, lista desde el adaptador o desde el cuerpo, traducción de las seis etiquetas y aplicación de la etapa en `leads` |
| `src/lib/crm-etapas.test.ts` | crear | tests de C1 a C13 (con `fetch`, reloj, logger y adaptador del CRM simulados) |
| `src/app/api/crm/etapas/route.ts` | crear | Route Handler delgado (C14): cuerpo crudo, encabezado de firma, variables del servidor y adaptador inyectado |
| `n8n/workflows/pruebas/embudo-crm-etapas.json` | crear | workflow cada hora: disparo + un nodo de código que firma, llama a la ruta y devuelve el resumen |
| `n8n/codigo/crm-etapas.mjs` | crear | bloque puro `// <bloque-puro crm-etapas>` con `firmar`, copia idéntica del nodo |
| `n8n/codigo/crm-etapas.d.mts` | crear | tipos del bloque puro (el test lo importa desde TypeScript) |
| `src/lib/crm-etapas-n8n.test.ts` | crear | tests de C15 y C16: copia idéntica, disparo horario, firma y ruta llamada |
| `src/lib/n8n-sin-negocio.test.ts` | modificar | suma `embudo-crm-etapas.json` a la lista de workflows esperados de «C1» (C17) |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar escritura-c`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Del cambio** (valores de ejemplo inventados; el lead de prueba es `cliente.prueba@ejemplo.cl`, id
`00000000-0000-4000-8000-000000000001`, negocio `9001`):

- **C1** · Dado `secreto: undefined` (y, en el segundo caso, `secreto` presente y `supabase: null`) · Cuando llega la
  ruta con cuerpo `{}` y su firma · Entonces responde `{ status: 503, body: { ok: false } }`, `fetch` no se llama, el
  adaptador del CRM tampoco, y queda un log JSON con `evento: "crm_etapas_sin_config"`, `ruta: "/api/crm/etapas"` y
  `falta: "N8N_HMAC_SECRET"` o `falta: "supabase"`
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C1 · 503 sin configuración»
- **C2** · Dado el secreto definido · Cuando el encabezado `X-Iapro-Firma` falta, trae otra firma o trae `t` de hace
  600 segundos · Entonces responde `{ status: 401, body: { ok: false } }` y ni `fetch` ni el adaptador del CRM reciben
  llamada
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C2 · 401 sin firma válida»
- **C3** · Dado firma válida calculada sobre el mismo cuerpo · Cuando el cuerpo es `"hola"`, `3` o
  `{"desde":"ayer"}` · Entonces responde `{ status: 400, body: { ok: false } }` sin llamar al CRM ni a Supabase; y con
  el cuerpo vacío `""` (tratado como `{}`) responde 200
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C3 · 400 con un cuerpo que no sirve»
- **C4** · Dado `ahora` = `2026-12-21T13:00:00.000Z` y el cuerpo `{}` · Cuando se atiende la ruta · Entonces
  `negociosModificadosDesde` se llama **una** vez con la fecha `2026-12-21T11:55:00.000Z` (la ventana de 65 minutos:
  la hora de la pasada más 5 minutos de solape, S2); con el cuerpo `{"desde":"2026-12-21T10:00:00.000Z"}` se llama con
  esa misma fecha
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C4 · la ventana de la pasada»
- **C5** · Dado `crm: null` (CRM apagado o sin su token, skill `plataforma-datos`) y el cuerpo `{}` firmado · Cuando se
  atiende la ruta · Entonces responde `{ status: 200, body: { ok: true, negocios: 0, aplicados: 0 } }`, no hay ningún
  PATCH a `leads` y queda el log JSON `evento: "crm_etapas_sin_crm"`
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C5 · sin adaptador del CRM la pasada no falla»
- **C6** · Dado que el CRM devuelve `[{ idExterno: "9001", etapa: "demo_hecha", email: "cliente.prueba@ejemplo.cl" }]` y
  `rpc/lead_por_email` devuelve el lead con `etapa_venta: "demo_agendada"` · Cuando se atiende la ruta · Entonces el
  email viaja en el cuerpo del `POST` a `…/rest/v1/rpc/lead_por_email` (`{"p_email":"cliente.prueba@ejemplo.cl"}`) y en
  ninguna URL, sale un `PATCH` a `…/rest/v1/leads?id=eq.00000000-0000-4000-8000-000000000001&…` cuyo filtro repite las
  etapas desde las que el cambio es un avance, con cuerpo `{"etapa_venta":"demo_hecha"}` y encabezado
  `Prefer: return=minimal`, y la respuesta es `{ status: 200, body: { ok: true, negocios: 1, aplicados: 1 } }`
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C6 · aplica el avance que llegó del CRM»
- **C7** · Dado el lead en `etapa_venta: "cliente"` y el CRM devuelve `demo_agendada` para su negocio · Cuando se
  atiende la ruta · Entonces no hay ningún `PATCH` a `…/rest/v1/leads` y la respuesta es
  `{ status: 200, body: { ok: true, negocios: 1, aplicados: 0 } }`
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C7 · no retrocede una etapa»
- **C8** · Dado el lead en `etapa_venta: "demo_hecha"` y el CRM devuelve `perdido` · Cuando se atiende la ruta ·
  Entonces el `PATCH` lleva `{"etapa_venta":"perdido"}` y la respuesta es `{ ok: true, negocios: 1, aplicados: 1 }`
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C8 · perdido llega desde el CRM en cualquier etapa»
- **C9** · Dado el cuerpo firmado `[{ "idExterno": "9001", "etapa": "<etiqueta>", "email": "cliente.prueba@ejemplo.cl" }]`
  y el lead sin `etapa_venta` · Cuando se atiende la ruta · Entonces `negociosModificadosDesde` no se llama y las seis
  etiquetas del pipeline «Lead», «Demo agendada», «Demo hecha», «Prueba», «Cliente» y «Perdido» producen un `PATCH` con
  `lead`, `demo_agendada`, `demo_hecha`, `prueba`, `cliente` y `perdido` respectivamente, mientras que «Calificado» y
  una etiqueta que no existe no producen `PATCH` y dejan el log `evento: "crm_etapas_etiqueta_desconocida"`
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C9 · mapea las seis etiquetas del pipeline»
- **C10** · Dado el avance de C6 aplicado · Cuando se revisan las llamadas simuladas · Entonces no hay ningún `POST` a
  `…/rest/v1/lead_eventos` (la fila la inserta el trigger `leads_evento_cambio` de la migración) ni a
  `…/rest/v1/salidas` (lo que vino del CRM no se le devuelve al CRM), y
  `grep -n "lead_eventos\|encolarSalida" src/lib/crm-etapas.ts` no devuelve ninguna línea
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C10 · no escribe lead_eventos ni encola salidas»
- **C11** · Dado que `rpc/lead_por_email` devuelve `[]` para el email del negocio · Cuando se atiende la ruta ·
  Entonces no hay `PATCH`, la respuesta es `{ ok: true, negocios: 1, aplicados: 0 }` y el log
  `evento: "crm_etapas_sin_lead"` no contiene el email ni el nombre de la persona
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C11 · un negocio sin lead en Supabase no detiene la pasada»
- **C12** · Dado dos negocios y que el `PATCH` del primero responde 500 en sus dos intentos · Cuando se atiende la
  ruta · Entonces el segundo igual se procesa (su `PATCH` existe), la respuesta es `{ status: 502, body: { ok: false } }`
  y el log `evento: "crm_etapas_supabase_fallido"` trae `status` e `intentos` y ningún dato personal
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C12 · Supabase caído deja constancia y responde 502»
- **C13** · Dado que `negociosModificadosDesde` rechaza con `new Error("HubSpot respondió 500 al buscar negocios")` ·
  Cuando se atiende la ruta · Entonces responde `{ status: 502, body: { ok: false } }`, no hay ninguna llamada a
  Supabase y el log `evento: "crm_etapas_crm_fallido"` no incluye el texto del error ni ningún token
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «C13 · el CRM caído no filtra su error»
- **C14** · Dado el Route Handler creado · Cuando corre
  `grep -n "request.text()\|x-iapro-firma\|N8N_HMAC_SECRET\|leerConfigSupabase\|crearProveedorCrm" src/app/api/crm/etapas/route.ts`
  · Entonces devuelve una línea por cada uno de los cinco patrones (el cuerpo crudo se lee antes de parsear y las
  variables se leen solo ahí), y `grep -c "export const runtime" src/app/api/crm/etapas/route.ts` devuelve `0`
  · **Verifica:** los dos comandos exactos de arriba (el Route Handler no se prueba con vitest: su lógica está en
  `src/lib/crm-etapas.ts`, igual que `src/app/api/salidas/pendientes/route.ts`)
- **C15** · Dado `n8n/workflows/pruebas/embudo-crm-etapas.json` · Cuando se lee el JSON · Entonces su `name` es
  `embudo-crm-etapas`, su `scheduleTrigger` tiene `rule.interval` igual a `[{ "field": "hours", "hoursInterval": 1 }]`,
  trae un solo nodo `n8n-nodes-base.code`, `active` es `false`, el texto no contiene `credentials`, y el bloque entre
  `// <bloque-puro crm-etapas>` y `// </bloque-puro>` es idéntico al de `n8n/codigo/crm-etapas.mjs`
  · **Verifica:** `src/lib/crm-etapas-n8n.test.ts` › «C15 · copia idéntica del JSON, cada hora»
- **C16** · Dado el bloque puro de `n8n/codigo/crm-etapas.mjs` y el secreto `prueba-prueba-prueba` · Cuando se firma el
  cuerpo `{}` con `firmar(crypto, "{}", secreto, 1766322000000)` · Entonces `verificarFirma` de `src/lib/firma.ts` la
  acepta con ese mismo cuerpo y ese reloj, y el código del nodo contiene `"/api/crm/etapas"`, `"X-Iapro-Firma"`,
  `$env.APP_URL` y `$env.N8N_HMAC_SECRET`
  · **Verifica:** `src/lib/crm-etapas-n8n.test.ts` › «C16 · firma igual que la app y llama solo a la ruta»
- **C17** · Dado el workflow y el bloque puro nuevos · Cuando corre
  `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` · Entonces pasa, con `embudo-crm-etapas.json` dentro de la lista de
  workflows esperados de «C1», sin `IF`, `Switch` ni `Filter` (C2), sin ningún campo con que la app decide (C5) y sin
  `api.hubapi.com` ni `HUBSPOT_TOKEN` (C10)
  · **Verifica:** el comando exacto de arriba, en verde

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** la ruta **escribe** `leads.etapa_venta` en la tabla de producción; cada escritura
  dispara dos triggers (`leads_evento_cambio`, que deja la fila en `lead_eventos`, y `leads_crm_cambio`, que encola una
  salida `crm` de tipo `upsert_contacto`). Un error de orden podría mover leads hacia atrás en masa: por eso el filtro
  del `PATCH` repite la condición de RN-18 en la base (C6) y no hay ningún camino que escriba sin ella. No se escribe
  nada en el CRM: la pasada solo lee.
- **Riesgo de seguridad:** ruta pública sin sesión. Se verifica la firma HMAC sobre el cuerpo crudo **antes** de
  parsearlo (C2), en tiempo constante (`src/lib/firma.ts`); sin secreto responde 503 (C1). Ningún log trae el email, el
  nombre, el token ni el mensaje de la herramienta (C11, C12, C13). El `fetch` de los tests es siempre simulado.
- **Nivel de riesgo esperado: alto.** Lo suben `n8n/workflows/**` y `n8n/codigo/**` (alto por
  `riesgo.reglas_proyecto` de `factory.config.json`: el gate no corre el workflow); `src/app/api/**` ya es medio por
  `herramientas[]`. Si el bloque terminara sin tocar n8n, bajaría a medio.
- **S1 · Choque Spec ↔ skill, gana la skill (se reporta):** Spec RF-52 y el diseño §6 dicen que el workflow «pide a
  HubSpot los negocios modificados y los manda a la app»; la skill `plataforma-automatizacion` (§La regla de oro, C10)
  prohíbe que n8n hable con el CRM y la guardia `src/lib/n8n-sin-negocio.test.ts` › «C10» lo verifica en el gate. Gana
  la skill: **la app** arma la lista con `ProveedorCrm.negociosModificadosDesde` (ya existe) y n8n solo manda el disparo
  firmado. El contrato del cuerpo que fija la Spec (`[{ idExterno, etapa, email }]`) se conserva y se acepta (C9), así
  que la ruta cumple las dos fuentes. Lo mismo decidió la recepción (su sección «Dudas», duda 1).
- **S2 · Ventana de la pasada = 65 minutos:** «modificados desde la última pasada» (Spec RF-52) sin guardar esa marca
  en ninguna parte: el workflow corre cada hora (Spec RF-52, diseño §6 línea 166) y la ventana por defecto es 60
  minutos más 5 de solape, para no perder nada entre pasadas. Aplicar dos veces la misma etapa no tiene efecto (C7: no
  hay `PATCH` si no es un avance). El cuerpo puede traer `desde` para una pasada puntual. Guardar la marca exigiría una
  migración, y ninguna entra en este bloque (§3 NO).
- **S3 · El orden de etapas lo pone RN-18:** RF-52 consume el módulo de orden/avance que construye el otro requisito
  del mismo bloque 2 (`src/lib/etapas.ts`); si al construir RF-52 ese módulo todavía no existe, se construye primero
  con la spec de RN-18, no con una copia dentro de `crm-etapas.ts`.
- **S4 · Nombre del bloque puro:** el archivo es `n8n/codigo/crm-etapas.mjs` (+ su `.d.mts`), siguiendo lo que ya hay
  en el repo (`embudo-salidas` → `salidas.mjs`), no `embudo-crm-etapas.mjs` como decía la lista de archivos probables
  de la recepción.
- **S5 · Activación:** importar y activar el workflow en el n8n **iapro · PRODUCCIÓN** y crear el pipeline «Escritura
  en un clic» con sus seis etapas son pasos del responsable en la última tanda
  (`docs/embudo-escritura/06-videos-y-sesiones.md`); hasta entonces la ruta existe y responde, y sin el pipeline el
  adaptador no devuelve negocios. La fábrica no configura n8n (skill `plataforma-automatizacion`).

## 7. Preguntas abiertas

- P1 · ¿La respuesta de la ruta debe informar algo más que `{ ok, negocios, aplicados }` (por ejemplo los omitidos por
  retroceso) para que Sergio lo vea en los logs? · **Bloquea:** no · **Se resuelve con:** Spec §6.5 RF-52 no fija el
  cuerpo de la respuesta; el contador elegido basta para los criterios y no lleva datos personales.
- P2 · ¿Un negocio del pipeline sin contacto asociado (hoy el adaptador lo descarta, `hubspot-crm.ts`) debería dejar un
  aviso a `EMAIL_AVISOS_DUENO`? · **Bloquea:** no · **Se resuelve con:** Spec §6.5 no lo pide; RF-48 limita los avisos
  al dueño a la demo agendada y cancelada.

## 8. Fuera de la Spec

- Reconciliar hacia el otro lado (que un cambio de `etapa_venta` hecho por la app corrija un negocio que el responsable
  movió mal en el CRM): la Spec solo pide que la app no retroceda (RN-18).
- Guardar en Supabase la marca de la última pasada del workflow y un panel de pasadas: ninguna § de la Spec lo pide.
- Avisar a Sergio cuando una pasada responde 502: la Spec no define ese aviso (hoy queda en los logs de Railway, skill
  `stack-app`).

---

<!-- 01-spec-RN-18.md -->
# Spec · tarea escritura-c · RN-18 · orden de las etapas de venta: la app nunca retrocede

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #escritura-c (tanda C, bloque 2 de 6)

## 1. Objetivo
Dejar en un solo lugar (`src/lib/etapas.ts`) la regla del orden de `leads.etapa_venta`: qué cambio de etapa se aplica y
cuál se descarta, quién puede poner `perdido` y cuál es la única vuelta atrás automática. Lo usan la app cuando se
agenda o se cancela la demo (RF-47, ya construido) y, en este mismo bloque, la ruta que recibe las etapas del CRM
(RF-52); así el responsable puede mover un negocio a mano sin que la app se lo deshaga.

## 2. Contexto (fuentes)
- Spec §6.5 · **RN-18** (mapa: línea 314, §6.5; sin ⚠): «Las etapas solo avanzan en el orden `lead` → `calificado` →
  `demo_agendada` → `demo_hecha` → `prueba` → `cliente`; la app nunca retrocede una etapa que el responsable movió a
  mano en el CRM, y `perdido` lo pone el responsable (o RF-55 con `cuenta_cancelada`). La única vuelta atrás automática
  es la cancelación de la demo (RF-47: `demo_agendada` → `calificado`)». Criterio de la Spec: `src/lib/etapas.test.ts`
  («no retrocede», «perdido solo desde el CRM o la conversión», «cancelación vuelve a calificado»).
- Spec §6.5 · RF-52 (mismo bloque, contexto): «la app mapea la etiqueta de la etapa a `etapa_venta` y la aplica según
  RN-18, con su `lead_eventos`»; su criterio incluye «aplica solo avances».
- Spec §6.5 · RF-51 (bloque 1, contexto): los cambios de `etapa_venta` que hace la app mueven el negocio por la cola.
- Spec §6.4 · RF-47 (ya construido, medido en el código): el webhook de Calendly pone `etapa_venta = demo_agendada` y
  «la cancelación deja la cita `cancelada` y la etapa en `calificado`».
- Spec §6.7 · RF-55 (tanda D, contexto): `cuenta_creada` → `prueba`, `plan_contratado` → `cliente`,
  `cuenta_cancelada` → `perdido`.
- Spec §6.3 · RF-42: los siete valores de `leads.etapa_venta` y el trigger que registra cada cambio en `lead_eventos`
  (`supabase/migrations/20261214120000_embudo_escritura.sql`, líneas 8-9, 120 y 130-131: ya aplicada).
- Spec §6.3 · RN-15 y RN-16: la decisión se calcula en la app (nunca en n8n) y nadie se queda sin avanzar.
- Código ya existente (premisa medida):
  - `src/lib/proveedores/crm.ts` declara `ETAPAS_VENTA` (las siete, `perdido` al final), `EtapaVenta`,
    `PIPELINE_ESCRITURA` y `ETIQUETA_ETAPA`; `src/lib/salidas.ts` ya lo importa desde fuera de `proveedores/`.
  - `src/lib/calendly-webhook.ts` trae hoy la regla escrita a mano en dos lugares: el conjunto
    `ETAPAS_ANTES_DE_LA_DEMO` (línea 148, con el comentario «RN-18: las etapas solo avanzan») y el filtro
    `or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))` de la línea 273, más la vuelta atrás con
    `etapa_venta=eq.demo_agendada` de la línea 325. **No existe** `src/lib/etapas.ts`.
- Skills de proyecto: `plataforma-datos` (Supabase es el cerebro; el estado del lead vive allí y HubSpot es la copia de
  trabajo; sin propiedades nuevas, D3) · `plataforma-automatizacion` (la app decide, n8n transporta; guardia
  `src/lib/n8n-sin-negocio.test.ts` C5 y C7: `etapa_venta` no puede aparecer en n8n y fuera de `src/lib/proveedores/`
  no se importa un adaptador concreto ni se lee `CRM_PROVEEDOR`; importar la **interfaz** `proveedores/crm.ts` sí está
  permitido y ya lo hace `salidas.ts`) · `stack-app` (lógica pura en `src/lib/` con su prueba co-ubicada).
- Sin ADR ni RO citados (`contexto.md`). Sin adjuntos. El issue trae «Respuestas» con una sola línea: autorización para
  construir la tanda sin pausa de revisión; no responde ninguna pregunta de contenido, así que no cambia ningún
  criterio de esta spec.

## 3. Alcance
**SÍ**
- `src/lib/etapas.ts`, lógica pura (sin `fetch`, sin variables de entorno, sin importar Supabase, HubSpot ni un
  adaptador), con el orden del embudo y las reglas de RN-18:
  - `ORDEN_ETAPAS`: las seis etapas en línea (`lead`, `calificado`, `demo_agendada`, `demo_hecha`, `prueba`,
    `cliente`); `perdido` queda fuera de la línea. La lista de valores válidos no se redefine: se importa
    `ETAPAS_VENTA` y `EtapaVenta` de `@/lib/proveedores/crm`.
  - `esAvance(actual, nueva)`: `true` solo si `nueva` está más adelante que `actual` en `ORDEN_ETAPAS` (sin etapa
    todavía, `null`, cuenta como antes de `lead`); `false` si es la misma, si es anterior o si alguna de las dos es
    `perdido`.
  - `etapaAAplicar(actual, propuesta, origen)` con `origen` ∈ `"app"` · `"crm"` · `"conversion"`: devuelve la etapa que
    hay que escribir o `null` si no se escribe nada. Aplica los avances; descarta los retrocesos; `perdido` solo con
    origen `"crm"` o `"conversion"`; desde `perdido` solo salen los orígenes `"crm"` y `"conversion"`; un valor que no
    es una etapa devuelve `null` y no lanza.
  - `etapaTrasCancelarDemo(actual)`: `"calificado"` solo si `actual` es `"demo_agendada"`; `null` en cualquier otra
    etapa (la única vuelta atrás automática, RF-47).
  - `filtroEtapasAnteriores(nueva)` y `filtroEtapaExacta(etapa)`: el fragmento de consulta de PostgREST que repite la
    condición en la base, para que un `PATCH` nunca retroceda una etapa que cambió entre la lectura y la escritura.
- `src/lib/etapas.test.ts` con las pruebas de C1 a C10.
- `src/lib/calendly-webhook.ts` deja de tener la regla escrita a mano y usa esos ayudantes (`ETAPAS_ANTES_DE_LA_DEMO`
  y los dos filtros literales salen del archivo), **sin cambiar lo que hace**: mismas llamadas, mismas URL, mismos
  cuerpos y mismas respuestas que hoy.

**NO**
- `POST /api/crm/etapas`, su firma `X-Iapro-Firma`, el mapeo de etiqueta → `etapa_venta`, la escritura en Supabase, su
  `lead_eventos` y el workflow `embudo-crm-etapas` (→ RF-52, mismo bloque 2 de esta tanda · Spec §6.5 RF-52;
  `issue.md:16` «2 POST /api/crm/etapas y workflow embudo-crm-etapas (RF-52, RN-18)»). Aquí solo se deja la regla que
  esa ruta usará.
- Encolar `negocio` o `mover_negocio` y guardar `leads.crm_negocio_id` (→ RF-51, bloque 1 de esta tanda · Spec §6.5
  RF-51; `issue.md:16` «1 negocio en «Demo agendada» y movimiento por etapas vía salidas (RF-51)»). La columna
  `crm_negocio_id` no existe en `supabase/migrations/` y esta spec no la crea.
- `POST /api/conversion` y poner `prueba`, `cliente` o `perdido` desde el SaaS (→ tanda D, sin número de issue aún ·
  Spec §6.7 RF-55; recepción «Pedidos hermanos»). Aquí solo existe el origen `"conversion"` como regla.
- Rehacer RF-47: la cita en `citas`, los avisos de RF-48, la salida `negocio`, el manejo de la reprogramación y el
  camino de error (202) quedan igual. Tampoco se toca `src/lib/calendly-webhook.test.ts` ni ninguna prueba de la
  tanda B: sirven de red para comprobar que nada cambió (C10).
- Escribir en `lead_eventos` desde la app: lo registra el trigger de la migración de RF-42.
- Una migración nueva o una columna nueva en `leads`.
- Poner `etapa_venta = calificado` cuando el lead califica: ninguna RF lo asigna (ver §7 P1).
- Tocar `src/lib/proveedores/crm.ts`, `src/lib/salidas.ts`, `src/lib/supabase.ts`, un workflow de `n8n/` o
  `src/lib/n8n-sin-negocio.test.ts`.
- Una dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/etapas.ts` | crear | `ORDEN_ETAPAS`, `esAvance`, `etapaAAplicar`, `etapaTrasCancelarDemo`, `filtroEtapasAnteriores`, `filtroEtapaExacta` (C1 a C9) |
| `src/lib/etapas.test.ts` | crear | pruebas de C1 a C10 |
| `src/lib/calendly-webhook.ts` | modificar | usa los ayudantes de `src/lib/etapas.ts` en vez de la regla escrita a mano, sin cambiar su comportamiento (C10, C11) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar escritura-c`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `src/lib/etapas.ts` · Cuando se importan `ORDEN_ETAPAS` y `ETAPAS_VENTA` (esta última de
  `@/lib/proveedores/crm`) · Entonces `ORDEN_ETAPAS` es exactamente
  `["lead", "calificado", "demo_agendada", "demo_hecha", "prueba", "cliente"]`, no contiene `"perdido"`, y cada valor de
  `ETAPAS_VENTA` está en `ORDEN_ETAPAS` o es `"perdido"` (una etapa nueva en el modelo rompe la prueba).
  · **Verifica:** `src/lib/etapas.test.ts` › «C1 · el orden del embudo son las seis etapas y perdido queda fuera»
- **C2** · Dado el orden de C1 · Cuando se llama `esAvance` con cada par consecutivo (`lead`→`calificado`,
  `calificado`→`demo_agendada`, `demo_agendada`→`demo_hecha`, `demo_hecha`→`prueba`, `prueba`→`cliente`), con
  `null`→cada una de las seis y con el salto `lead`→`cliente` · Entonces devuelve `true` en todos; y con cada par
  invertido (`cliente`→`prueba`, `demo_hecha`→`calificado`, `calificado`→`lead`…), con la misma etapa dos veces
  (`prueba`→`prueba`) y con cualquier par que incluya `"perdido"` (`prueba`→`perdido`, `perdido`→`cliente`) devuelve
  `false`.
  · **Verifica:** `src/lib/etapas.test.ts` › «C2 · esAvance solo mira hacia adelante»
- **C3** · Dado un lead con `etapa_venta = "demo_hecha"` · Cuando se llama `etapaAAplicar("demo_hecha", "calificado",
  "crm")` y `etapaAAplicar("demo_hecha", "lead", "crm")` · Entonces las dos devuelven `null` (la app no deshace lo que
  el responsable movió a mano); con `etapaAAplicar("demo_hecha", "prueba", "crm")` devuelve `"prueba"`.
  · **Verifica:** `src/lib/etapas.test.ts` › «C3 · no retrocede»
- **C4** · Dado un lead con `etapa_venta = "prueba"` · Cuando se llama `etapaAAplicar("prueba", "perdido", <origen>)`
  con los tres orígenes · Entonces con `"app"` devuelve `null` y con `"crm"` y `"conversion"` devuelve `"perdido"`; y lo
  mismo desde `null`, `"lead"`, `"calificado"`, `"demo_agendada"`, `"demo_hecha"` y `"cliente"`.
  · **Verifica:** `src/lib/etapas.test.ts` › «C4 · perdido solo desde el CRM o la conversión»
- **C5** · Dado un lead con `etapa_venta = "perdido"` · Cuando se llama `etapaAAplicar("perdido", "prueba", <origen>)`
  · Entonces con `"app"` devuelve `null` y con `"crm"` y `"conversion"` devuelve `"prueba"` (solo el responsable en el
  CRM o una conversión del SaaS sacan a alguien de `perdido`).
  · **Verifica:** `src/lib/etapas.test.ts` › «C5 · de perdido solo se sale desde el CRM o la conversión»
- **C6** · Dado un lead con `etapa_venta = "prueba"` · Cuando se llama `etapaAAplicar("prueba", "prueba", <origen>)` con
  los tres orígenes · Entonces devuelve `null` en los tres: no se escribe nada y el trigger de `lead_eventos` no suma
  una fila repetida.
  · **Verifica:** `src/lib/etapas.test.ts` › «C6 · la misma etapa no se vuelve a escribir»
- **C7** · Dado que se cancela la demo · Cuando se llama `etapaTrasCancelarDemo` con `"demo_agendada"` · Entonces
  devuelve `"calificado"`; y con `null`, `"lead"`, `"calificado"`, `"demo_hecha"`, `"prueba"`, `"cliente"` y
  `"perdido"` devuelve `null` (la única vuelta atrás automática).
  · **Verifica:** `src/lib/etapas.test.ts` › «C7 · cancelación vuelve a calificado»
- **C8** · Dado el orden de C1 · Cuando se llama `filtroEtapasAnteriores` · Entonces
  `filtroEtapasAnteriores("demo_agendada")` es exactamente
  `"or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))"` (el mismo fragmento que hoy usa
  `src/lib/calendly-webhook.ts`), `filtroEtapasAnteriores("lead")` es `"etapa_venta=is.null"`,
  `filtroEtapasAnteriores("cliente")` es
  `"or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada,demo_hecha,prueba))"`,
  `filtroEtapasAnteriores("perdido")` es `"etapa_venta=not.eq.perdido"`, y para cada etapa de `ORDEN_ETAPAS` la lista
  de etapas del fragmento es igual a las anteriores a ella en `ORDEN_ETAPAS` (nunca ella misma ni una posterior);
  `filtroEtapaExacta("demo_agendada")` es `"etapa_venta=eq.demo_agendada"`.
  · **Verifica:** `src/lib/etapas.test.ts` › «C8 · el filtro repite la condición en la base»
- **C9** · Dado un valor que no es una etapa, porque el CRM mandó una etiqueta desconocida o vacía · Cuando se llama
  `etapaAAplicar("calificado", "Negociación" as EtapaVenta, "crm")`, `etapaAAplicar("calificado", "" as EtapaVenta,
  "crm")` y `etapaAAplicar("Negociación" as EtapaVenta, "prueba", "crm")` · Entonces las tres devuelven `null` y
  ninguna lanza: un dato raro del CRM no escribe nada ni rompe la ruta que la llama (RN-16).
  · **Verifica:** `src/lib/etapas.test.ts` › «C9 · un valor que no es una etapa no se aplica y no lanza»
- **C10** · Dado `src/lib/etapas.ts` y `src/lib/calendly-webhook.ts` leídos con `readFileSync` en la prueba · Entonces
  el texto de `src/lib/etapas.ts` no contiene `fetch(`, `process.env`, `"use client"`, `lib/supabase`, `lib/hubspot`,
  `lib/salidas` ni `lib/registroLead`, y declara `ORDEN_ETAPAS` importando `ETAPAS_VENTA` de `@/lib/proveedores/crm`
  (no vuelve a escribir la lista de las siete etapas); y el texto de `src/lib/calendly-webhook.ts` importa
  `@/lib/etapas`, ya no contiene `ETAPAS_ANTES_DE_LA_DEMO` ni los literales
  `or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado))` y `etapa_venta=eq.demo_agendada`.
  · **Verifica:** `src/lib/etapas.test.ts` › «C10 · etapas.ts es lógica pura y el webhook usa sus reglas»
- **C11** · Dado el webhook de Calendly ya construido (RF-47 y RF-48) · Cuando se corre
  `pnpm vitest run src/lib/calendly-webhook.test.ts src/lib/integracion-escritura.test.ts src/lib/salidas.test.ts
  src/lib/proveedores/hubspot-crm.test.ts src/lib/n8n-sin-negocio.test.ts` · Entonces todas las pruebas pasan
  («Test Files» y «Tests» sin `failed`): la reserva sigue poniendo `demo_agendada` solo desde `null`, `lead` o
  `calificado`, la cancelación sigue volviendo a `calificado` con el filtro `etapa_venta=eq.demo_agendada`, la
  reprogramación sigue sin retroceder la etapa y la guardia de n8n sigue en verde.
  · **Verifica:** el comando de arriba (mide que el cambio de `src/lib/calendly-webhook.ts` no cambió comportamiento).

## 6. Riesgos y supuestos
- **Riesgo de datos:** este bloque no agrega ninguna escritura nueva a Supabase ni al orquestador: `src/lib/etapas.ts`
  es lógica pura. Sí toca el archivo que decide el único `PATCH` de `leads.etapa_venta` que existe hoy
  (`src/lib/calendly-webhook.ts`, RF-47): si el fragmento de filtro cambiara, un lead podría retroceder de
  `demo_hecha` a `demo_agendada` en la base de producción. Por eso C8 fija el texto exacto del filtro y C11 corre las
  pruebas de RF-47 y de la integración de la tanda B. No hay migración ni borrado de datos.
- **Riesgo de seguridad:** ninguno nuevo. `src/lib/etapas.ts` no lee variables de entorno, no habla con ninguna
  herramienta y no maneja datos personales; en las pruebas no hay email, celular ni token (C1 a C9 usan solo nombres de
  etapa).
- **Nivel esperado:** `bajo` por el script (`src/lib/etapas.ts`, `src/lib/etapas.test.ts` y
  `src/lib/calendly-webhook.ts` no están en la tabla alta ni en `riesgo.reglas_proyecto` de `factory.config.json`). El
  juicio puede subir `src/lib/calendly-webhook.ts` a `medio` porque decide qué `etapa_venta` se escribe en la base de
  producción (skill `plataforma-datos` §revisor-riesgo: cambiar qué se escribe en el CRM o en la base es al menos
  `medio`). La tanda completa sale `alto` por lo de los otros bloques (`n8n/workflows/**` y `n8n/codigo/**` de RF-52 y
  una migración si RF-51 necesita `crm_negocio_id`): ese nivel no lo baja esta spec. Lo subiría a `alto` aquí: tocar
  `supabase/migrations/**`, `n8n/**`, `package.json` o cualquier ruta de la tabla alta de `scripts/fabrica/riesgo.mjs`.
- **S1** · `perdido` queda fuera de `ORDEN_ETAPAS` y por eso `esAvance` lo rechaza siempre: RN-18 lo nombra aparte
  («`perdido` lo pone el responsable (o RF-55 con `cuenta_cancelada`)») y no lo pone en la cadena de avance
  (Spec §6.5 RN-18).
- **S2** · Desde `perdido` se sale solo con origen `"crm"` o `"conversion"` (C5). RN-18 no dice qué pasa si el
  responsable mueve un negocio de «Perdido» a «Prueba» a mano; el supuesto sigue su frase «la app nunca retrocede una
  etapa que el responsable movió a mano en el CRM»: quien manda ahí es el responsable, y la app sola (origen `"app"`)
  nunca saca a nadie de `perdido`. Queda como P2 para la revisión (Spec §6.5 RN-18; issue «Respuestas»: cada spec toma
  su supuesto explícito).
- **S3** · El origen `"conversion"` existe en la regla aunque `POST /api/conversion` llegue en la tanda D (Spec §6.7
  RF-55; recepción «Dudas 2»): RN-18 ya nombra a RF-55 como quien puede poner `perdido`, así que la regla se construye
  completa y la ruta que la usa llega después.
- **S4** · `src/lib/etapas.ts` importa `ETAPAS_VENTA` y `EtapaVenta` de `@/lib/proveedores/crm` en vez de repetir la
  lista: la guardia C7 de `src/lib/n8n-sin-negocio.test.ts` solo prohíbe importar un **adaptador concreto**
  (`hubspot-crm`, `brevo-correo`, `meta-social`, `calendly-agenda`) o leer `CRM_PROVEEDOR`, y `src/lib/salidas.ts` ya
  importa esa interfaz desde fuera de `proveedores/` (medido en el código).
- **S5** · El trigger de `leads` de la migración de RF-42 registra el cambio de `etapa_venta` en `lead_eventos` y
  encola la salida al CRM: por eso esta spec no escribe ninguna de las dos cosas desde la app
  (Spec §6.3 RF-42; skill `plataforma-automatizacion` «los triggers de `leads` encolan solos»).
- **S6** · `src/lib/calendly-webhook.ts` lo tocan también el bloque 1 (RF-51, negocio y `crm_negocio_id`) y quizá el
  bloque 2 por RF-52: los bloques de una tanda se construyen uno tras otro en la misma rama, así que el cambio de esta
  spec (reemplazar la regla escrita a mano) va primero y los demás parten de él (referencia §Tanda).

## 7. Preguntas abiertas
- P1 · ¿Quién pone `etapa_venta = calificado`? Hoy ninguna RF lo asigna: RF-47 pone `demo_agendada` y solo la
  cancelación deja `calificado`, así que un lead que califica y no agenda nunca pasa por esa etapa. Esta spec fija el
  orden, no quién escribe cada etapa · **Bloquea:** no · **Se resuelve con:** Spec §6.4 RN-17 y §6.5 RN-18 (misma
  pregunta abierta en `.fabrica/tareas/74/01-spec-RN-17.md` P1).
- P2 · Si el responsable mueve un negocio de «Perdido» a «Prueba» a mano en el CRM, ¿la app debe seguirlo (supuesto S2:
  sí) o `perdido` es definitivo? · **Bloquea:** no · **Se resuelve con:** Spec §6.5 RN-18 («`perdido` lo pone el
  responsable») y §6.7 RF-55.
- P3 · ¿Qué hace la app si el CRM manda una etiqueta que no es ninguna de las seis del pipeline (una etapa nueva que
  creó el responsable)? Esta spec la descarta sin escribir nada (C9); el aviso de ese descarte, si hace falta, es de
  RF-52 · **Bloquea:** no · **Se resuelve con:** Spec §6.5 RF-52 («mapea la etiqueta de la etapa a `etapa_venta`»).

## 8. Fuera de la Spec
- Un aviso a `EMAIL_AVISOS_DUENO` cuando la app descarta un retroceso del CRM: ni RN-18 ni RF-52 lo piden; queda solo
  el dato en los logs de la ruta (RF-52).
- Una columna en `leads` que guarde quién movió la etapa (responsable, app o SaaS): el historial lo da `lead_eventos`
  (Spec RF-42) y la Spec no pide la columna.
- Reponer la etapa en el CRM cuando la app descarta lo que vino de allá (dejar el negocio y Supabase iguales): la Spec
  solo pide no retroceder en Supabase; la etapa del CRM la deja como la dejó el responsable.
