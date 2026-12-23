# Spec · tarea 117 · la pasada de etapas del CRM responde 502 sin decir por qué y n8n la da por exitosa (RF-52)

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** fix · **Scope:** `embudo-iapro` · **Issue:** #117

## 1. Objetivo

La pasada horaria de etapas del CRM (`POST /api/crm/etapas`, RF-52) falla en producción con 502 y nadie lo ve: la app
anota el fallo sin su motivo y el workflow `embudo-crm-etapas` de n8n se traga el error y termina en verde. Este cambio
deja el motivo del fallo del CRM en el log de Railway, hace que la corrida de n8n termine en error con el mensaje
recibido, y fija con pruebas de la ruta (no de la librería) que el 502 es la respuesta de la app cuando HubSpot rechaza
la pasada, no una caída del proceso. Es para Sergio, que lee los logs de Railway y las ejecuciones de n8n.

## 2. Contexto (fuentes)

- **Spec §6.5 · RF-52** (la ruta firmada y el workflow `embudo-crm-etapas` cada hora; «Sin `IF` de negocio en n8n»).
- **Spec §6.5 · RN-18** (solo se aplican avances): no cambia; lo siguen cubriendo `src/lib/crm-etapas.test.ts` «C6» a
  «C8».
- **Spec §6.3 · RN-15** (la app decide, n8n transporta) y **RN-16** (si el CRM falla, nadie se bloquea y el dato
  queda pendiente o en los logs).
- **Skills de proyecto:** `plataforma-automatizacion` (§La regla de oro: la guardia `src/lib/n8n-sin-negocio.test.ts`;
  §Los workflows de hoy: bloque puro en `n8n/codigo/` con su prueba de copia idéntica; §Nunca en tests ni en la
  fábrica: la fábrica no publica workflows) · `plataforma-datos` (§Token y ambientes; §Nunca en tests ni en la
  fábrica: `fetch` simulado, nunca HubSpot real) · `stack-app` (§Pantalla y servidor: la ruta nunca devuelve detalles
  internos; §Hosting: los errores van a los logs de Railway).
- **Issue #117:** `issue.md:15` (orden: reproducir el 502 con un test de la ruta · arreglar la causa · que la pasada
  deje rastro del error), `issue.md:26` (sospechas y pipeline `default` sin negocios), `issue.md:28` (el `catch` de
  n8n debe guardar el mensaje y la corrida no debe terminar en verde), `issue.md:30` (alcance SÍ y NO), `issue.md:32`
  (republicar a mano, trampa del import), `issue.md:16` (el error visto en n8n: `Request failed with status code 502`,
  sin `httpCode`).
- **Código medido (FA-48):**
  - `src/lib/crm-etapas.ts:144-150`: si `negociosModificadosDesde` lanza, la librería anota
    `crm_etapas_crm_fallido` **sin motivo** y responde `fallo(502)` → `{ ok: false }` con estado 502. El 502 es una
    respuesta prevista de la app; una excepción no atrapada en la ruta daría 500, no 502.
  - `src/app/api/crm/etapas/route.ts`: `r.body` es siempre `{ ok: false }` o `{ ok, negocios, aplicados }` (números):
    serializable. `crearProveedorCrm` no lanza (`src/lib/proveedores/elegir.ts:50-66`). Las dos sospechas del issue no
    producen un 502; C2 las descarta con la ruta real.
  - `src/lib/proveedores/hubspot-crm.ts:122-141`: cada fallo de HubSpot sale como un `Error` con texto propio de la app
    («HubSpot respondió 403 al leer los pipelines»), sin el cuerpo de la respuesta ni el token. El mismo texto ya se
    guarda en `salidas.error` (`src/lib/salidas.ts:299-301`, `fallaDelCrm`).
  - `docs/guias/tus-pasos.md:23`: el token `HUBSPOT_TOKEN` se creó con los alcances `crm.objects.contacts.read` y
    `crm.objects.contacts.write`, «Nada más». La pasada pide primero `GET /crm/v3/pipelines/deals` y después busca
    negocios: sin alcances de negocios HubSpot responde 403 → `fallo(502)`. Es la causa más probable (S1) y no se
    corrige con código.
  - `src/lib/crm-etapas.test.ts:299-309` («C13 · el CRM caído no filtra su error», de la tanda `escritura-c`) exige hoy
    que el log **no** traiga el texto del error: este cambio lo reemplaza (C4).
  - `n8n/workflows/pruebas/embudo-crm-etapas.json`: el `catch` del nodo devuelve `{ ok: false, estado }` y la corrida
    termina **Success**; el bloque puro (`n8n/codigo/crm-etapas.mjs`) solo tiene `firmar`; su prueba de copia es
    `src/lib/crm-etapas-n8n.test.ts` («C15», «C16»).
  - `vitest.config.mts` incluye `src/**/*.test.ts`; precedente de prueba de ruta en `src/lib/`:
    `src/lib/email/rutas.test.ts:4` importa `POST` de `@/app/api/email/baja/route` con `vi.stubEnv` y `vi.stubGlobal`.
- Sin ⚠ en el mapa para RF-52, RN-15, RN-16 ni RN-18. Sin adjuntos. Sin «Respuestas» en el issue. Sin pedidos
  hermanos (recepción) y ninguna spec deja nada a `→ #117`.

## 3. Alcance

**SÍ**
- Pruebas de la **ruta** `POST /api/crm/etapas` (el `POST` exportado de `route.ts`, con `process.env` y `fetch`
  simulados): reproducen el 502 con HubSpot respondiendo 403, la pasada en verde con el pipeline `default` sin
  negocios, y el 502 con un pipeline que no tiene la etiqueta.
- El log `crm_etapas_crm_fallido` lleva el campo `motivo`: el texto del `Error` que lanzó el adaptador, recortado a
  300 caracteres; `"sin detalle"` si lo lanzado no es un `Error`. La respuesta sigue siendo `{ ok: false }` con 502.
- El caso «C13» de `src/lib/crm-etapas.test.ts` se reemplaza por el contrato nuevo.
- El bloque puro de `embudo-crm-etapas` suma `pasadaEtapas`: firma, llama a la ruta, devuelve el resumen y, si la
  llamada falla, **lanza** un `Error` con el estado y el mensaje recibidos, para que la ejecución de n8n termine en
  error. El nodo del workflow usa esa función, sin `catch` propio, y su copia del bloque sigue idéntica.

**NO**
- Cambiar `src/app/api/crm/etapas/route.ts`: medido, ya es delgado y no causa el 502 (C1, C2); `crm-etapas.test.ts`
  «C14» lo sigue vigilando.
- Cambiar `src/lib/proveedores/hubspot-crm.ts` o `src/lib/proveedores/crm.ts`: sus mensajes ya dicen el estado y el
  paso (`hubspot-crm.ts:135`).
- Cambiar los códigos de la ruta (503 · 401 · 400 · 502 · 200) o tratar `CrmSinPipeline` como «sin CRM» con 200: un
  pipeline que no se encuentra sigue siendo 502 (C3).
- Devolver el motivo en el cuerpo de la respuesta: vive solo en el log de Railway (skill `stack-app` §Pantalla y
  servidor).
- Agregar alcances al token de HubSpot, cambiar `HUBSPOT_TOKEN`, el pipeline o sus etapas, o crear propiedades: pasos
  de Sergio (§6 S1), nunca de la fábrica (skill `plataforma-datos`; `issue.md:30`).
- Tocar la Spec, las migraciones, `embudo-salidas` (`n8n/workflows/pruebas/embudo-salidas.json`,
  `n8n/codigo/salidas.mjs`) o `src/lib/salidas.ts` (`issue.md:30`).
- Agregar a n8n un `IF`, un nodo nuevo o una lectura del cuerpo de la respuesta para decidir algo (RN-15).
- Actualizar `docs/guias/tus-pasos.md`, `docs/embudo-escritura/06-videos-y-sesiones.md` o las skills con los alcances
  de negocios (§8).
- Publicar o activar el workflow en el n8n de iapro · PRODUCCIÓN: paso de Sergio (§6).

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/crm-etapas.ts` | modificar | el log `crm_etapas_crm_fallido` suma `motivo` (texto del `Error`, máx. 300 caracteres, o `"sin detalle"`) (C4, C5) |
| `src/lib/crm-etapas.test.ts` | modificar | reemplaza el caso «C13 · el CRM caído no filtra su error» por los casos de C4 y C5 |
| `src/lib/crm-etapas-ruta.test.ts` | crear | pruebas de la ruta con `POST` de `@/app/api/crm/etapas/route`, `vi.stubEnv` y `fetch` global simulado (C1 a C3) |
| `n8n/codigo/crm-etapas.mjs` | modificar | el bloque puro suma `pasadaEtapas` y la exporta junto a `firmar` (C6, C7) |
| `n8n/codigo/crm-etapas.d.mts` | modificar | tipos de `pasadaEtapas` (el test la importa desde TypeScript) |
| `n8n/workflows/pruebas/embudo-crm-etapas.json` | modificar | el nodo copia el bloque nuevo y llama a `pasadaEtapas` sin `catch` propio (C8) |
| `src/lib/crm-etapas-n8n.test.ts` | modificar | casos de C6 a C8; «C15» y «C16» siguen en verde |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 117`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Del cambio** (valores inventados: token `pat-prueba`, secreto `prueba-prueba-prueba`, Supabase
`https://abcdefghijklmnopqrst.supabase.co` con clave `sb_secret_x`; `CRM_PROVEEDOR` sin definir = `hubspot`).

Pruebas de la ruta, en `src/lib/crm-etapas-ruta.test.ts`. En cada caso: `N8N_HMAC_SECRET`, `HUBSPOT_TOKEN`,
`SUPABASE_URL` y `SUPABASE_SECRET_KEY` con esos valores por `vi.stubEnv`; `fetch` global simulado por `vi.stubGlobal`;
`console.log` y `console.error` espiados; y la petición
`new Request("http://localhost/api/crm/etapas", { method: "POST", body: "{}" })` con `X-Iapro-Firma` calculada sobre
`{}` con el secreto y el reloj del momento de la prueba.

- **C1** · Dado que el `fetch` simulado responde **403** con cuerpo `{"status":"error","category":"MISSING_SCOPES"}` a
  `GET https://api.hubapi.com/crm/v3/pipelines/deals` · Cuando se llama a `POST` · Entonces la respuesta tiene estado
  `502`, `await res.json()` es `{ ok: false }` y el encabezado `Cache-Control` es `no-store`; ninguna URL pedida
  empieza con `https://abcdefghijklmnopqrst.supabase.co`; la petición a HubSpot lleva `Authorization: Bearer pat-prueba`;
  `console.error` recibió una línea JSON con `evento: "crm_etapas_crm_fallido"`, `ruta: "/api/crm/etapas"` y
  `motivo: "HubSpot respondió 403 al leer los pipelines"`; y ninguna línea de `console.log` ni de `console.error`
  contiene `pat-prueba` ni `MISSING_SCOPES`
  · **Verifica:** `src/lib/crm-etapas-ruta.test.ts` › «#117 C1 · HubSpot sin permiso de negocios: 502 con su motivo en el log»
- **C2** · Dado que el `fetch` simulado responde 200 a `GET …/crm/v3/pipelines/deals` con
  `{ results: [{ id: "default", label: "Escritura en un clic", stages: [<las seis etapas «Lead», «Demo agendada»,
  «Demo hecha», «Prueba», «Cliente», «Perdido» con ids inventados>] }] }` y 200 con `{ results: [] }` a
  `POST https://api.hubapi.com/crm/v3/objects/deals/search` · Cuando se llama a `POST` · Entonces la respuesta tiene
  estado `200` y `await res.json()` es `{ ok: true, negocios: 0, aplicados: 0 }`; el cuerpo de la búsqueda trae el
  filtro `{ propertyName: "pipeline", operator: "EQ", value: "default" }`; ninguna URL pedida empieza con
  `https://abcdefghijklmnopqrst.supabase.co`; y `console.error` no recibió ninguna línea
  · **Verifica:** `src/lib/crm-etapas-ruta.test.ts` › «#117 C2 · pipeline default sin negocios: 200 y nada que aplicar»
- **C3** · Dado que el `fetch` simulado responde 200 a `GET …/crm/v3/pipelines/deals` con
  `{ results: [{ id: "default", label: "Pipeline de ventas", stages: [] }] }` · Cuando se llama a `POST` · Entonces la
  respuesta tiene estado `502` y cuerpo `{ ok: false }`, no se pidió `…/crm/v3/objects/deals/search`, y la línea
  `crm_etapas_crm_fallido` de `console.error` trae `motivo: "No existe el pipeline «Escritura en un clic» en HubSpot"`
  · **Verifica:** `src/lib/crm-etapas-ruta.test.ts` › «#117 C3 · pipeline sin la etiqueta: 502 con su motivo en el log»

Librería, en `src/lib/crm-etapas.test.ts` (con los `pasada`, `crmSimulado` y `supabaseSimulado` que ya tiene):

- **C4** · Dado que `negociosModificadosDesde` rechaza con `new Error("HubSpot respondió 500 al buscar negocios")` ·
  Cuando se atiende la pasada con cuerpo `{}` firmado · Entonces responde `{ status: 502, body: { ok: false } }`, el
  `fetch` de Supabase no se llama, el log de error `crm_etapas_crm_fallido` trae
  `motivo: "HubSpot respondió 500 al buscar negocios"` y `ruta: "/api/crm/etapas"`, y `JSON.stringify(r.body)` no
  contiene `HubSpot`; el caso «C13 · el CRM caído no filtra su error» ya no existe en el archivo
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «#117 C4 · el CRM caído deja su motivo en el log y no en la respuesta»
- **C5** · Dado que `negociosModificadosDesde` rechaza primero con `new Error("x".repeat(400))` y, en un segundo caso,
  con el texto suelto `"fallo raro"` (no un `Error`) · Cuando se atiende la pasada · Entonces las dos responden
  `{ status: 502, body: { ok: false } }`; en el primero `motivo` es `"x".repeat(300)`; en el segundo `motivo` es
  `"sin detalle"`
  · **Verifica:** `src/lib/crm-etapas.test.ts` › «#117 C5 · el motivo se recorta a 300 caracteres y sin Error dice sin detalle»

Workflow de n8n, en `src/lib/crm-etapas-n8n.test.ts` (importa `pasadaEtapas` y `firmar` de
`../../n8n/codigo/crm-etapas.mjs`; `httpRequest` es un `vi.fn` simulado, nunca red):

- **C6** · Dado `httpRequest` que resuelve `{ ok: true, negocios: 0, aplicados: 0 }` · Cuando se llama
  `pasadaEtapas({ httpRequest, crypto, app: "https://app.ejemplo.cl", secreto: "prueba-prueba-prueba", ahoraMs: 1766322000000 })`
  · Entonces resuelve a `{ ok: true, negocios: 0, aplicados: 0 }` y `httpRequest` recibió **una** llamada con
  `method: "POST"`, `url: "https://app.ejemplo.cl/api/crm/etapas"`, `body: "{}"` y encabezados
  `Content-Type: application/json` y `X-Iapro-Firma` igual a `firmar(crypto, "{}", "prueba-prueba-prueba", 1766322000000)`;
  y si `httpRequest` resuelve el texto `'{"ok":true,"negocios":2,"aplicados":1}'`, resuelve a
  `{ ok: true, negocios: 2, aplicados: 1 }`
  · **Verifica:** `src/lib/crm-etapas-n8n.test.ts` › «#117 C6 · la pasada devuelve el resumen de la app»
- **C7** · Dado `httpRequest` que rechaza con
  `Object.assign(new Error("Request failed with status code 502"), { response: { status: 502 } })` y, en un segundo
  caso, con `new Error("Request failed with status code 502")` sin `httpCode` ni `response` (como el error visto en
  producción) · Cuando se llama `pasadaEtapas` con los datos de C6 · Entonces rechaza con un `Error` cuyo `message`
  es exactamente `"La pasada de etapas del CRM falló (estado 502): Request failed with status code 502"` en el primero
  y `"La pasada de etapas del CRM falló (estado sin dato): Request failed with status code 502"` en el segundo, y
  ninguno de los dos mensajes contiene `prueba-prueba-prueba`
  · **Verifica:** `src/lib/crm-etapas-n8n.test.ts` › «#117 C7 · la pasada fallida lanza con el estado y el mensaje»
- **C8** · Dado `n8n/workflows/pruebas/embudo-crm-etapas.json` · Cuando se lee el `jsCode` de su nodo de código ·
  Entonces el bloque entre `// <bloque-puro crm-etapas>` y `// </bloque-puro>` es idéntico al de
  `n8n/codigo/crm-etapas.mjs` y contiene `pasadaEtapas`; el código **fuera** del bloque contiene `pasadaEtapas(`,
  `$env.APP_URL` y `$env.N8N_HMAC_SECRET`, y no contiene `catch` ni `ok: false`; el workflow sigue con un solo
  `scheduleTrigger` cada hora, un solo nodo de código, `active: false` y sin `credentials`
  · **Verifica:** `src/lib/crm-etapas-n8n.test.ts` › «#117 C8 · el nodo no se traga el error», con «C15 · copia
  idéntica del JSON, cada hora» y «C16 · firma igual que la app y llama solo a la ruta» en verde
- **C9** · Dado el workflow y el bloque puro cambiados · Cuando corre `pnpm vitest run src/lib/n8n-sin-negocio.test.ts`
  · Entonces pasa: sin `IF`, `Switch` ni `Filter`, sin ningún campo con que la app decide (su lista `CAMPOS_NEGOCIO`,
  que incluye palabras sueltas como `rol`, `oferta`, `plazo` e `interes`, así que los textos nuevos del bloque no las
  usan) y sin `api.hubapi.com` ni `HUBSPOT_TOKEN`
  · **Verifica:** el comando exacto de arriba, en verde (RN-15)

## 6. Riesgos y supuestos

- **Riesgo de datos:** ninguna escritura nueva. La pasada puede hacer `PATCH` a `leads.etapa_venta` como hoy (RN-18,
  sin cambios); el cambio solo agrega un campo a un log y cambia cómo termina la ejecución de n8n. Ninguna prueba
  llama a HubSpot, Supabase ni n8n reales.
- **Riesgo de seguridad:** el `motivo` es texto que arma la app en el adaptador (estado HTTP y paso), sin el cuerpo de
  la respuesta de HubSpot, sin el token y sin el email (C1 lo prueba con el adaptador real y el token inventado); el
  mismo texto ya se guarda en `salidas.error`. El mensaje que lanza n8n lleva solo el estado y el mensaje del error de
  `httpRequest`, nunca el secreto (C7). La respuesta de la ruta no cambia: `{ ok: false }`.
- **Riesgo en el orquestador:** el JSON corregido **no** llega solo a n8n. Sergio lo republica a mano en el n8n de
  **iapro · PRODUCCIÓN** (`n8n-production-8d8d4569…`), flujo `embudo-crm-etapas`: abrir el nodo «Pasada de etapas del
  CRM», reemplazar su código entero por el `jsCode` del JSON y guardar; **no** importar el archivo sobre el flujo
  guardado, porque n8n agrega los nodos en vez de reemplazarlos (`issue.md:32`). Va en «Pendientes» del PR.
- **Nivel de riesgo esperado: alto.** Lo suben `n8n/workflows/**` y `n8n/codigo/**` (alto, skill
  `plataforma-automatizacion` §Qué mira cada agente, «ya suben solos por `riesgo.reglas_proyecto`»). `src/lib/crm-etapas.ts`
  y las pruebas son bajos; `route.ts` no se toca. Sin el cambio de n8n bajaría a bajo.
- **S1 · La causa en producción es el permiso del token, no el código** (inferida): el token se creó solo con
  alcances de contactos (`docs/guias/tus-pasos.md:23`) y la pasada empieza por `GET /crm/v3/pipelines/deals`; HubSpot
  responde 403 y la app devuelve su 502 previsto (C1). **Señal que lo confirma (FA-04), para Sergio:** en los logs de
  Railway de producción del 22-dic-2026 cerca de la 01:00 debe estar la línea
  `{"evento":"crm_etapas_crm_fallido","ruta":"/api/crm/etapas"}`; si no está y hay un reinicio del proceso, la causa
  es otra y la próxima corrida, ya con este cambio, deja el `motivo`. **Arreglo, paso de Sergio:** en HubSpot →
  Configuración → Integraciones → Aplicaciones privadas → «Embudo iapro» → Alcances, sumar
  `crm.objects.deals.read` y `crm.objects.deals.write` (lectura para esta pasada, RF-52; escritura para crear y mover
  negocios, RF-51) y confirmar; si HubSpot entrega un token nuevo, pegarlo en `HUBSPOT_TOKEN` de Railway production.
  Después, la pasada siguiente debe responder 200 (C2 lo prueba con el pipeline `default` sin negocios).
- **S2 · Mientras falte ese permiso también falla RF-51:** `crearNegocio` y `moverNegocio` usan las mismas llamadas de
  negocios (`src/lib/proveedores/hubspot-crm.ts:212-241`); una demo agendada por `/escritura` dejaría su salida `crm`
  de tipo `negocio` en error y, al quinto intento, `fallida` para siempre (`src/lib/salidas.ts:292-337`; skill
  `plataforma-automatizacion` §La cola de salida, límites). Por eso el permiso va antes de abrir `/escritura` a la
  gente (`issue.md:34`).
- **S3 · El 502 sigue siendo la respuesta cuando el CRM falla:** la librería ya lo documenta («502 si el CRM o
  Supabase no respondieron», `src/lib/crm-etapas.ts:102`) y el issue pide que la falla se vea (`issue.md:28`); con C7
  y C8, n8n marca la ejecución en error.
- **S4 · Dato de skill desactualizado, se reporta:** la skill `stack-app` §Tests y gate dice que solo `src/lib/`
  entra en `vitest.config.mts`; el archivo real incluye `src/**/*.test.ts`. La prueba de la ruta va igual en
  `src/lib/` (lo que pide la skill y el precedente de `src/lib/email/rutas.test.ts`): sin choque práctico.
- **S5 · `this.helpers.httpRequest`:** el nodo le pasa a `pasadaEtapas` una función que llama a
  `this.helpers.httpRequest(...)` conservando su `this`, igual que el nodo actual llama a ese helper. Fuente:
  `n8n/workflows/pruebas/embudo-crm-etapas.json`.

## 7. Preguntas abiertas

- P1 · ¿Se agregan a `docs/guias/tus-pasos.md` (paso 2a) y a `docs/embudo-escritura/06-videos-y-sesiones.md` los
  alcances de negocios del token, para que una cuenta nueva no repita este fallo? · **Bloquea:** no · **Se resuelve
  con:** `issue.md:30` (no lo incluye en el alcance SÍ); queda para otro pedido o para Sergio.
- P2 · ¿Hay salidas `crm` de tipo `negocio` que ya quedaron `fallida` por el permiso y haya que reactivar? ·
  **Bloquea:** no · **Se resuelve con:** `issue.md:26` (el portal no tiene negocios) y `issue.md:34` (todavía no
  entra gente por `/escritura`): hoy no debería haber ninguna.

## 8. Fuera de la Spec

- Un aviso a Sergio (correo o mensaje) cuando la pasada falla: la Spec §6.5 no lo define; queda la ejecución en rojo
  en n8n y el `motivo` en los logs de Railway (igual que lo dejó la tanda `escritura-c` en su §8).
- Documentar en `docs/guias/tus-pasos.md`, en `docs/embudo-escritura/06-videos-y-sesiones.md` y en la skill
  `plataforma-datos` (§Token y ambientes dice «lectura y escritura de contactos») que el token necesita además los
  alcances de negocios para RF-51 y RF-52.
- Que la app traduzca el 403 de HubSpot a un texto para Sergio («al token le faltan permisos de negocios»): ninguna §
  de la Spec lo pide.
