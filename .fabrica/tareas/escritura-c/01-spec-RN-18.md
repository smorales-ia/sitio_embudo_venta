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
