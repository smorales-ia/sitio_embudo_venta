# Spec · tarea 66 · RN-15 · la app decide, n8n transporta y cada herramienta se cambia por su adaptador

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 (tanda A, bloque 3 «cola de salida, rutas firmadas y workflow embudo-salidas», junto a RF-44 y RN-16) · **Respuestas:** issue.md §Respuestas (RN-15 · P1, RF-43 · P3, RF-44 · P1)

## 1. Objetivo
Dejar una prueba guardiana que impida que una regla de negocio se cuele en n8n o que una pieza del embudo hable
directo con una herramienta reemplazable (HubSpot, Brevo, Meta, Calendly) sin pasar por su adaptador. No cambia
nada que vea la persona: protege a Sergio de que mañana cambiar de CRM o de correo obligue a reescribir el embudo.

## 2. Contexto (fuentes)
- **Spec RN-15** (§6.3): toda decisión del embudo se calcula en la app a partir de Supabase; HubSpot, Calendly, Brevo,
  Meta, LinkedIn y n8n son reemplazables: cambiar uno toca solo su adaptador y su variable; ningún workflow de n8n
  contiene una condición de negocio. Criterio de la Spec: revisión del diff por el revisor de código, y los JSON de
  `n8n/workflows/pruebas/` sin nodos `IF` ni `Switch` salvo el de «hay filas o no». Sin ⚠ en el mapa.
- **Spec §6.1**, fila «El cerebro es Supabase»: qué es una decisión (quién califica, qué correo toca, qué respuesta se
  manda, en qué etapa está la venta) y «n8n nunca decide: transporta».
- **Spec RNF-08** (§4, apoyo; no es requisito de esta tanda): cambiar de herramienta no toca `src/lib/embudo*`,
  `salidas.ts`, `correos/` ni `social.ts`; `api.hubapi.com` solo en `hubspot.ts` y `hubspot-crm.ts`.
- **Spec RF-42** (columnas de `leads` con que la app decide: `oferta`, `etapa_venta`, `operaciones_mes`, `mutuarias`,
  `correo_*`, `interes`), **RN-17** (`rol`, `operaciones`, `mutuarias`, `plazo`), **§2.1.1** (`iapro_calificacion`,
  `iapro_paso_embudo`, `iapro_tamano_empresa`, `iapro_proceso_principal`, `iapro_consentimiento_marketing`) y **RN-04**
  (`lifecyclestage`): de ahí sale la lista de nombres de campo de negocio de C5.
- **Spec RF-43** (adaptadores en `src/lib/proveedores/`, variables `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`,
  `SOCIAL_PROVEEDOR`, `AGENDA_PROVEEDOR`) y **RF-44** (`salidas.ts`, rutas `src/app/api/salidas/`, workflow
  `embudo-salidas` con `BREVO_API_KEY` y `META_PAGE_TOKEN` solo en n8n; §6.2 para la carpeta de las rutas).
- **Respuestas de Sergio** (issue.md §Respuestas), que mandan sobre la spec anterior:
  - RN-15 · P1: RN-15 se lee «en la app»; cambiar de herramienta de correo o redes puede tocar también su workflow de
    n8n → la guardia no vigila los hosts de correo y redes dentro de `n8n/` (C11).
  - RF-43 · P3: los adaptadores de correo y redes de la app solo arman la salida para la cola; el envío real lo hace
    n8n con sus credenciales → `api.brevo.com` y `graph.facebook.com` no aparecen en el código de `src/` (C9).
  - RF-44 · P1: las salidas al CRM las manda la app con su `HUBSPOT_TOKEN`, que no sale del servidor → el host y el
    token de HubSpot no aparecen en `n8n/` (C10).
- Diseño (supuesto que el issue manda usar): `docs/embudo-escritura/01-diseno-construccion.md` §2 punto 1 («La app
  decide, Supabase recuerda, n8n transporta»), §3 (rutas de cada pieza), §5 (cambiar de herramienta = adaptador +
  variable) y §6 (workflow `embudo-salidas` por destino, sin `IF` de negocio).
- Skills de proyecto: `plataforma-automatizacion` §Reglas («El orquestador transporta, no decide»; workflow en
  `n8n/workflows/pruebas/` con su prueba `src/lib/*n8n*.test.ts`), `plataforma-datos` §Token (`HUBSPOT_TOKEN` solo en
  el servidor), `CLAUDE.md` Innegociable 5 («n8n nunca decide»), `stack-app` §Tests (vitest co-ubicado en `src/lib/`).
- Patrón existente: `src/lib/recordatorios-n8n.test.ts` (lee el JSON del workflow con `readFileSync` y ya afirma
  `not.toContain("n8n-nodes-base.if")` para ese archivo).
- Specs hermanas leídas: `01-spec-RF-44.md` (crea `embudo-salidas.json`, `n8n/codigo/salidas.mjs`, `salidas.ts` y las
  dos rutas; S1 y S8: la pasada `crm` la hace la app con el `ProveedorCrm` inyectado y el reparto por destino va en el
  nodo Code) y `01-spec-RF-43.md` (`src/lib/proveedores/`: `elegir.ts`, `hubspot-crm.ts`, interfaces; `api.hubapi.com`
  solo en `hubspot.ts` y `proveedores/hubspot-crm.ts`). Ninguna otra spec deja algo a esta (Grep `→ #66` fuera de la
  carpeta 66: sin resultados). Sin adjuntos.

## 3. Alcance
**SÍ**
- Una prueba guardiana que recorre **todos** los `*.json` de `n8n/workflows/pruebas/` (incluido `embudo-salidas.json`
  de RF-44) y falla si alguno tiene un nodo `n8n-nodes-base.switch`, `n8n-nodes-base.filter` o
  `n8n-nodes-base.if`, salvo un único `if` por workflow que solo pregunta «hay filas o no» (S1).
- La misma prueba falla si el texto de un workflow de esa carpeta o de un `n8n/codigo/*.mjs` nombra un campo con que
  la app decide (lista cerrada de C5).
- La misma prueba falla si un archivo de código de `src/` fuera de `src/lib/proveedores/` importa un adaptador
  concreto (`hubspot-crm`, `brevo-correo`, `meta-social`, `calendly-agenda`) o nombra las variables de elección
  (`CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR`, `AGENDA_PROVEEDOR`).
- La misma prueba falla si `src/lib/salidas.ts` o las dos rutas de `src/app/api/salidas/` importan `hubspot.ts` o un
  adaptador concreto, o nombran el host de una herramienta.
- La misma prueba falla si `api.hubapi.com` aparece en código de `src/` fuera de `src/lib/hubspot.ts` y
  `src/lib/proveedores/`, o si `api.brevo.com` o `graph.facebook.com` aparecen en cualquier código de `src/`
  (Respuesta RF-43 · P3).
- La misma prueba falla si un archivo de `n8n/workflows/pruebas/` o de `n8n/codigo/` nombra `api.hubapi.com` o
  `HUBSPOT_TOKEN`: el CRM lo maneja la app (Respuesta RF-44 · P1).
- Los hosts de correo y redes dentro de `n8n/` no son violación: ahí vive el transporte (Respuesta RN-15 · P1).
- Cada verificación se comprueba también contra un caso inventado en memoria que la viola (la guardia no pasa en
  vacío).

**NO**
- Crear el workflow `n8n/workflows/pruebas/embudo-salidas.json`, `n8n/codigo/salidas.mjs`, `src/lib/salidas.ts` ni
  las rutas `src/app/api/salidas/{pendientes,hecha}/route.ts`: los construye RF-44 en este mismo bloque 3
  (→ #66 · RF-44 · Spec §6.3). Esta spec solo los vigila.
- Crear `src/lib/proveedores/`, sus interfaces, `elegirProveedor`, `crearProveedorCrm` ni la batería
  `contrato.test-kit.ts` (→ #66 · RF-43 · Spec §6.3, bloque 2).
- Cambiar los workflows existentes (`embudo-recordatorios.json`, `embudo-email-envios.json`,
  `supabase-despierto.json`) ni `n8n/codigo/recordatorios.mjs` o `email-envios.mjs`: hoy ya cumplen (S5).
- Cambiar `src/lib/hubspot.ts`, `src/lib/registroLead.ts` ni las rutas de §2.4 y §2.6 que hoy llaman directo a
  HubSpot: la llamada directa de RF-15 se mantiene (Spec RF-44).
- Vigilar hosts de Brevo o de Meta dentro de `n8n/` (Respuesta RN-15 · P1).
- Mover el estado de la secuencia S1 de HubSpot a Supabase (Spec TBD-20, otra tanda).
- Un módulo nuevo de producción para la guardia: las ayudas viven dentro del archivo de prueba, como en
  `src/lib/recordatorios-n8n.test.ts`.
- Dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/n8n-sin-negocio.test.ts` | crear | prueba guardiana de RN-15: C1 a C11 (ayudas puras dentro del archivo, lectura con `readFileSync`/`readdirSync`, sin red) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (solo lo propio de esta tarea). «Código de `src/`» = cada archivo `*.ts` y `*.tsx` bajo `src/` que no
termina en `.test.ts` ni en `.test.tsx`. No hay pantalla ni mutación: no aplican mensaje canónico ni feedback de
progreso; el «camino de error» de una guardia es marcar la violación (C3, C4, C6, C7, C9, C10).
- **C1** · Dado la carpeta `n8n/workflows/pruebas/` tras el bloque 3 · Cuando la prueba lista sus archivos `*.json`
  con `readdirSync` · Entonces la lista contiene al menos `embudo-email-envios.json`, `embudo-recordatorios.json`,
  `embudo-salidas.json` y `supabase-despierto.json`, y cada uno se parsea como JSON con un arreglo `nodes`
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C1 · recorre todos los workflows de n8n/workflows/pruebas, incluido embudo-salidas»
- **C2** · Dado cada workflow de C1 · Cuando la prueba busca nodos de decisión · Entonces ningún nodo tiene `type`
  `n8n-nodes-base.switch` ni `n8n-nodes-base.filter`, y los de `type` `n8n-nodes-base.if` son a lo más uno por
  workflow y ese uno cumple S1 (exactamente una condición en `parameters.conditions.conditions`, con
  `operator.type = "array"` y `operator.operation` igual a `"empty"` o `"notEmpty"`)
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C2 · ningún workflow tiene IF, Switch ni Filter salvo el de hay filas o no»
- **C3** · Dado un workflow inventado en memoria con un nodo `{ name: "Por calificación", type: "n8n-nodes-base.switch" }`,
  otro con un `n8n-nodes-base.if` cuya única condición es `{ leftValue: "={{ $json.etapa }}", operator: { type: "string", operation: "equals" } }`
  y otro con un `n8n-nodes-base.filter` · Cuando se les aplica la verificación de C2 · Entonces cada uno queda
  marcado como violación con el `name` de su nodo
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C3 · la guardia marca un Switch, un IF de negocio y un Filter»
- **C4** · Dado un workflow inventado con un único `n8n-nodes-base.if` cuya única condición es
  `{ leftValue: "={{ $json.salidas }}", operator: { type: "array", operation: "notEmpty" } }` · Cuando se le aplica la
  verificación de C2 · Entonces no hay violación; y Dado el mismo workflow con dos nodos `if` así · Entonces sí la hay
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C4 · el IF de hay filas o no se admite una sola vez»
- **C5** · Dado el texto crudo de cada `*.json` de `n8n/workflows/pruebas/` y de cada `n8n/codigo/*.mjs` · Cuando la
  prueba lo busca con la expresión sin distinguir mayúsculas
  `(^|[^a-z])(calificacion|etapa_venta|oferta|rol|tamano_empresa|proceso_principal|plazo|operaciones_mes|mutuarias|paso_embudo|correo_secuencia|correo_paso|correo_estado|email_secuencia|email_paso|email_estado|interes|lifecyclestage|consentimiento_marketing)([^a-z]|$)`
  · Entonces no hay ninguna coincidencia en ningún archivo (hoy, medido con Grep sobre `n8n/`: «No matches found»)
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C5 · ningún workflow ni código de n8n nombra un campo con que la app decide»
- **C6** · Dado el texto inventado `if (s.etapa_venta === "cliente") return [];` y el texto `const tag = "recordatorio-24h";`
  · Cuando se les aplica la expresión de C5 · Entonces el primero coincide y el segundo no
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C6 · la búsqueda de campos de negocio detecta una condición en código»
- **C7** · Dado cada archivo de código de `src/` que no está bajo `src/lib/proveedores/` · Cuando la prueba busca
  imports (estáticos `from "…"` y dinámicos `import("…")`) · Entonces ninguno importa una ruta que termine en
  `proveedores/hubspot-crm`, `proveedores/brevo-correo`, `proveedores/meta-social` o `proveedores/calendly-agenda`, y
  ninguno contiene los textos `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR` ni `AGENDA_PROVEEDOR`; y Dado el
  texto inventado `import { crearHubspotCrm } from "@/lib/proveedores/hubspot-crm";` · Entonces la misma búsqueda lo
  marca
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C7 · fuera de proveedores nadie importa un adaptador concreto ni lee su variable»
- **C8** · Dado `src/lib/salidas.ts`, `src/app/api/salidas/pendientes/route.ts` y `src/app/api/salidas/hecha/route.ts`
  · Cuando la prueba los lee · Entonces los tres existen, ninguno importa una ruta que termine en `/hubspot` ni un
  adaptador concreto de C7, y ninguno contiene `api.hubapi.com`, `api.brevo.com` ni `graph.facebook.com`
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C8 · la cola de salida no habla directo con ninguna herramienta»
- **C9** · Dado cada archivo de código de `src/` · Cuando la prueba busca los hosts · Entonces `api.hubapi.com`
  aparece solo en `src/lib/hubspot.ts` o bajo `src/lib/proveedores/`, y `api.brevo.com` y `graph.facebook.com` no
  aparecen en ninguno, tampoco bajo `src/lib/proveedores/` (hoy, medido con Grep sobre `src/`: el único archivo que no
  es prueba con alguno de los tres es `src/lib/hubspot.ts`); y Dado el texto inventado
  `await fetch("https://graph.facebook.com/v21.0/me/messages", init);` atribuido a la ruta
  `src/lib/proveedores/meta-social.ts` · Entonces la misma búsqueda lo marca
  · **Respuesta:** issue.md §Respuestas RF-43 · P3
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C9 · el host de HubSpot vive solo en su adaptador y los de correo y redes no están en la app»
- **C10** · Dado el texto crudo de cada archivo de `n8n/workflows/pruebas/` y de `n8n/codigo/` · Cuando la prueba busca
  `api.hubapi.com` y `HUBSPOT_TOKEN` · Entonces no aparecen en ninguno (hoy, medido con Grep sobre `n8n/`: ninguno de
  los dos); y Dado el texto inventado `const r = await fetch("https://api.hubapi.com/crm/v3/objects/deals", { headers:
  { Authorization: "Bearer " + $env.HUBSPOT_TOKEN } });` · Entonces la misma búsqueda lo marca
  · **Respuesta:** issue.md §Respuestas RF-44 · P1
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C10 · n8n no habla con el CRM: lo hace la app con su token»
- **C11** · Dado el texto inventado `await fetch("https://api.brevo.com/v3/smtp/email", { headers: { "api-key":
  $env.BREVO_API_KEY } });` y el archivo real `n8n/workflows/pruebas/embudo-email-envios.json` (que hoy contiene
  `api.brevo.com`) · Cuando se les aplican las búsquedas de C5 y C10 · Entonces ninguna los marca, y ese archivo pasa
  también la verificación de C2
  · **Respuesta:** issue.md §Respuestas RN-15 · P1
  · **Verifica:** `src/lib/n8n-sin-negocio.test.ts` › «C11 · el transporte de correo y redes en n8n no es violación»

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. La prueba solo lee archivos del repo; no escribe en Supabase, HubSpot ni n8n, y no
  usa red ni secretos (los textos inventados nombran variables, nunca valores).
- **Riesgo de seguridad:** ninguno propio. La guardia ayuda al revisor de seguridad: un host de herramienta fuera de
  su adaptador, o el token de HubSpot en n8n, queda a la vista.
- **Nivel esperado:** para esta RN sola, `bajo` (un archivo `*.test.ts` en `src/lib/`). La tanda completa sale `alto`
  por `supabase/migrations/**` del bloque 1 (skill `plataforma-datos`) y al menos `medio` por `src/app/api/**` del
  bloque 3 (RF-44); el juicio de `plataforma-automatizacion` sube a `alto` lo que el gate no verifica en n8n (el
  workflow `embudo-salidas` no se activa en esta tanda: lo activa Sergio en la última, skill
  `plataforma-automatizacion` §Reglas).
- **Rojo esperado:** C1 y C8 fallan hasta que RF-44 cree `embudo-salidas.json`, `salidas.ts` y las dos rutas en este
  mismo bloque; C2 a C7 y C9 a C11 pasan de entrada (son guardias: el código de hoy ya cumple, S5). El probador lo
  anota así.
- **Aviso a los bloques 2 y 3:** con C9, ningún adaptador de `src/lib/proveedores/` (p. ej. un futuro
  `brevo-correo.ts` o `meta-social.ts`) puede llamar a Brevo o a Meta: solo arma la salida (Respuesta RF-43 · P3). Con
  C10, `embudo-salidas.json` y `n8n/codigo/salidas.mjs` no traen nada de HubSpot (coincide con `01-spec-RF-44.md` C22).
- **S1** · «Hay filas o no» = un nodo `n8n-nodes-base.if` con una sola condición de tipo `array` y operación `empty`
  o `notEmpty` (formato de condiciones del nodo IF v2 de n8n). Fuente: Spec RN-15 («salvo el de "hay filas o no"»);
  el formato del nodo, del propio n8n. Hoy ningún workflow usa un IF: los tres resuelven «hay filas o no» dentro del
  nodo Code.
- **S2** · Repartir por `destino` (`correo`, `social`) es transporte, no negocio (Spec RF-44 «armadas por destino»),
  pero por el criterio de RN-15 no puede ser un nodo `Switch`: el reparto va dentro del nodo Code de `embudo-salidas`
  (`n8n/codigo/salidas.mjs`), como ya fija `01-spec-RF-44.md` S8.
- **S3** · El «horario hábil solo para correo de marketing» del diseño §6 lo decide la app (que
  `POST /api/salidas/pendientes` no entregue esos correos fuera de horario), no n8n: si lo decidiera el workflow sería
  una condición de negocio (RN-15). Esta guardia no lo mide (no hay un nombre de campo que lo delate) y queda para el
  revisor de código, como dice el criterio de la Spec.
- **S4** · Las salidas `crm` las ejecuta la app dentro de la pasada de `pendientes` con el `ProveedorCrm` que la ruta
  obtiene de `crearProveedorCrm(process.env)` (`src/lib/proveedores/elegir.ts`) y que `salidas.ts` recibe inyectado
  (Respuesta RF-44 · P1; `01-spec-RF-44.md` §4 y S1). Por eso C8 no impide que la ruta importe `proveedores/elegir`:
  impide solo `hubspot.ts` y los adaptadores concretos.
- **S5** · Medido el 15-dic-2026 con Grep sobre el repo: 0 nodos `n8n-nodes-base.(if|switch|filter)` en `n8n/`; 0
  coincidencias de la expresión de C5 en `n8n/`; 0 apariciones de `api.hubapi.com` o `HUBSPOT_TOKEN` en `n8n/`;
  `api.brevo.com` en `n8n/` en `embudo-email-envios.json`, `embudo-recordatorios.json` y `supabase-despierto.json`
  (transporte, admitido por C11); 0 apariciones de `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR`,
  `AGENDA_PROVEEDOR` o `proveedores/` en `src/`; en `src/`, `api.hubapi.com` solo en `src/lib/hubspot.ts` entre los
  archivos que no son prueba, y `api.brevo.com` y `graph.facebook.com` en ninguno.
- **S6** · La primera mitad de RN-15 («toda decisión se calcula en la app a partir de Supabase») no tiene una señal
  mecánica completa: C2 a C11 cubren lo medible y lo demás es la «revisión del diff por el revisor de código» que la
  Spec pone como criterio.

## 7. Preguntas abiertas
- Ninguna. La P1 de la spec anterior (alcance de RN-15 frente a las credenciales de n8n) la respondió Sergio
  (issue.md §Respuestas RN-15 · P1) y queda aplicada en C11.

## 8. Fuera de la Spec
- Nada: el issue pide RN-15 tal como está en la Spec §6.3; no trae pedidos extra para esta regla.
