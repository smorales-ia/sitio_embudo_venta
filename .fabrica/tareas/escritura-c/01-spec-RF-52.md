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
