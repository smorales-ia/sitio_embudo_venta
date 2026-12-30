# Spec · tarea 151 · RF-62 · el segmento de correo de cada lead del Diagnóstico

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #151 (tanda, bloque 2 «segmentos y transiciones», junto con RN-24)

## 1. Objetivo
La app calcula en qué segmento de correo está cada lead de la oferta `diagnostico` (`s1`, `s2`, `s3`, `s4` o
`ninguna`) y lo guarda en `leads.correo_secuencia`, en la misma pasada de la cola de salida. Así S1 a S4 (y la regla de
frecuencia de RN-25) leen un solo dato decidido por la app, y cada cambio queda en el historial y llega como copia a
HubSpot sin que n8n decida nada.

## 2. Contexto (fuentes)
- **RF-62** (Spec §2.7): `src/lib/correos/segmentos.ts` calcula el segmento de cada lead `diagnostico` con las
  condiciones de RN-24 y lo guarda en `leads.correo_secuencia`; sin `consentimiento_marketing` → `ninguna`; cada cambio
  deja fila en `lead_eventos` y encola la copia al CRM; lo recalcula la misma pasada de la cola, sin ruta nueva ni `IF`
  en n8n. Pruebas que nombra: «cada combinación de calificación, cita y asistencia da el segmento esperado», «sin
  consentimiento queda en ninguna», «nunca devuelve dos segmentos».
- **RN-24** (Spec §2.7): condiciones de cada segmento (`s1` quien cumple RN-09; `s2` cita `agendada` o `hecha`; `s3`
  `no_es_momento` o terminó S1 o S2 sin agendar; `s4` `no_es_para_ti` o boletín; `ninguna` sin consentimiento); un
  solo segmento a la vez. Sus transiciones de cita las cubre su propia spec (`01-spec-RN-24.md`, mismo bloque).
- **RN-09** (Spec §2.6): entrada a S1 (califica, consentimiento, sin cita `agendada`, sin estado de correo, creado
  entre 7 días y 2 horas antes).
- **RF-44** y **RN-16** (Spec §6.3) y skill `plataforma-automatizacion` §La cola de salida: la copia al CRM la encola
  el trigger `leads_crm_cambio` («una tarea no encola el upsert al CRM a mano»); si Supabase falla, nadie queda
  detenido y el dato queda en los logs.
- **RF-53** y **RN-19** (Spec §6.6): la secuencia SE ya vive en `leads.correo_*`; un lead está en una sola secuencia a
  la vez, y `src/lib/correos/secuencia-escritura.ts:206-208` no deja entrar a SE a quien tiene otro `correo_secuencia`.
- Valores de `iapro_email_secuencia` en HubSpot: `s1 · s2 · s3 · s4 · ninguna` (Spec §2.1.1, línea 109).
- Diseño (manda la Spec): `docs/campana-marketing/01-diseno-construccion.md` §2 (paso 1 de la pasada), §3 (tabla de
  segmentos, «cualquiera → `s2`» al agendar, «la asistencia no cambia el segmento») y §4 (valores de
  `correo_secuencia`; la copia al CRM por cada cambio de `correo_secuencia`).
- Código medido (FA-48): `lead_eventos` solo tiene `grant select` para `service_role`
  (`supabase/migrations/20261128200000_leads.sql:98`), así que la app no puede escribirla: la fila la deja un trigger.
  Hoy `leads_evento_cambio` y `leads_crm_cambio` (`supabase/migrations/20261214120000_embudo_escritura.sql:137-196`)
  **no** miran `correo_secuencia`. `segmentos.ts` no existe. La pasada de la cola es `manejarPendientesSalidas`
  (`src/lib/salidas.ts:482`).
- Reglas: RO-04 y RO-06 (`docs/brain/reglas/salidas.md`) no aplican: esta RF no crea nada irreversible fuera de la base
  ni atiende un webhook. Sin ADR del tema. Sin adjuntos.

## 3. Alcance
**SÍ**
- Función pura `segmentoDe(lead, ahora)` en `src/lib/correos/segmentos.ts` que devuelve uno de `SEGMENTOS`
  (`"s1" | "s2" | "s3" | "s4" | "ninguna"`, exportado `as const`) o `null` («no se toca»), con este orden fijo:
  1. `oferta` distinta de `diagnostico` → `null`.
  2. `consentimiento_marketing` distinto de `true` → `ninguna`.
  3. `correo_secuencia = 'se'` con `correo_estado = 'activo'` → `null` (termina SE, supuesto S4).
  4. Alguna cita en `agendada` o `hecha` → `s2`.
  5. `calificacion = 'no_es_para_ti'` → `s4`.
  6. `calificacion = 'no_es_momento'` → `s3`.
  7. `calificacion = 'califica'`: `correo_secuencia = 's1'` con `correo_estado = 'terminado'` → `s3`;
     `correo_secuencia = 's1'` con `correo_estado = 'activo'` → `s1`; `correo_estado` nulo y creado entre 2 horas y
     7 días antes de `ahora` (ambos bordes incluidos) → `s1`; el resto lo completa RN-24 (cita cancelada) o es `null`.
  8. Lo demás (p. ej. `calificacion = 'pendiente'`) → `null`.
  La asistencia (`asistio`) no cambia el resultado.
- Pasada `pasadaSegmentos(deps)` en el mismo archivo (`deps`: `supabase`, `fetchImpl`, `sleep`, `ahora?`, `logger?`,
  como `PasadaSecuenciaDeps` de RF-53): lee de Supabase los leads de la oferta `diagnostico` con sus `citas(estado)`,
  calcula `segmentoDe` y, solo si el resultado no es `null` y difiere de `correo_secuencia`, hace un `PATCH` a ese lead
  con `{ "correo_secuencia": <segmento> }`. Nunca lanza.
- `manejarPendientesSalidas` (`src/lib/salidas.ts`) llama a `pasadaSegmentos` en cada pasada firmada, también cuando
  falta la dirección del sitio (la secuencia espera, el segmento no).
- En la migración de la campaña: columna `lead_eventos.correo_secuencia`, la función `leads_registrar_evento()` que la
  copia, y `correo_secuencia` en la condición de los triggers `leads_evento_cambio` y `leads_crm_cambio` (sin quitar
  ninguna de las condiciones que ya tienen).
- `siguienteCorreoSe` (RF-53) trata `correo_secuencia = 'ninguna'` como «sin secuencia» en la entrada a SE, para que
  quien estuvo sin consentimiento en el Diagnóstico pueda entrar a SE al volver por la oferta `escritura` con la casilla
  marcada (supuesto S5).
- Camino de error: si la lectura o un `PATCH` fallan, queda un log JSON sin email ni nombre, la pasada sigue con los
  demás leads y la ruta responde igual que hoy (RN-16).

**NO**
- Las transiciones de cita de RN-24: quien cancela y no reagenda vuelve a `s1` retomando su paso o pasa a `s3`, y
  `correo_agendo_desde` al agendar (→ `01-spec-RN-24.md` de esta tanda, bloque 2 · Spec §2.7 RN-24). Ningún criterio
  de esta spec fija el resultado de un lead con su cita `cancelada`.
- El paso de `s2` a `s3` al terminar S2 o a los 15 días sin marca de asistencia (→ #152 · Spec §2.7 RF-64; lo pide el
  cuerpo del issue #152, copiado en `docs/campana-marketing/02-plan-construccion-tandas.md:159`: «a los 15 días el lead
  pasa a S3 igual»; #152 aún no tiene spec).
- El alta del boletín desde el pie con `correo_secuencia = 's4'` y la baja definitiva de RN-27 (→ #153 · Spec §2.7
  RF-66 y RN-27; cuerpo del issue #153 en `docs/campana-marketing/02-plan-construccion-tandas.md:177`; #153 aún no
  tiene spec).
- Qué propiedades escribe la salida `crm` en HubSpot (`iapro_email_secuencia` ← `correo_secuencia` y las otras 8):
  es la copia de RF-61 (bloque 1 de esta tanda · Spec §2.7 RF-61). Aquí solo se asegura que el cambio la encole.
- Enviar o elegir correos de cualquier segmento, el motor de S1 sobre Supabase y la frecuencia de RN-25 (RF-61 en el
  bloque 1 y RN-25 en el bloque 3 de esta tanda · Spec §2.7).
- Las columnas `asistio`, `asistio_en`, `asistio_aviso_en`, `correo_pausado_en` y `boletin_ultimo_envio`:
  `segmentoDe` no las lee de la base.
- Una restricción `check` sobre los valores de `correo_secuencia`, una ruta nueva, un workflow o un `IF` de n8n, un
  `POST` de la app a `lead_eventos` o a `salidas`, cambios a `src/lib/email/**`, a las rutas de `src/app/api/**` o a
  cualquier otra regla de `secuencia-escritura.ts`.
- Tocar migraciones ya aplicadas (`20261128200000_leads.sql`, `20261214120000_embudo_escritura.sql` y las demás).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/segmentos.ts` | crear | `SEGMENTOS`, `segmentoDe`, `pasadaSegmentos` y sus tipos |
| `src/lib/correos/segmentos.test.ts` | crear | pruebas de C1 a C15 con `fetch`, reloj y logger simulados |
| `src/lib/salidas.ts` | modificar | `manejarPendientesSalidas` llama a `pasadaSegmentos` |
| `src/lib/salidas.test.ts` | modificar | solo si una prueba existente cuenta llamadas a `fetch` o logs y la pasada nueva la mueve |
| `src/lib/salidas-rutas.test.ts` | modificar | ídem |
| `src/lib/correos/secuencia-escritura.ts` | modificar | `ninguna` no cuenta como otra secuencia en la entrada a SE (C15) |
| `supabase/migrations/20261230120000_campana_segmentos.sql` | modificar | la crea el bloque 1 (RF-61); se le suma lo de C9 y C10 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/151/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (lead base de los ejemplos: `oferta = 'diagnostico'`, `consentimiento_marketing = true`,
`email = 'prueba@example.com'`, `nombre = 'Cliente Prueba'`, sin citas, `correo_secuencia`, `correo_estado` y
`correo_paso` nulos, `creado_en` = `ahora` − 1 día, `ahora = 2027-01-05T15:00:00Z`; lo que una fila no dice es igual
al lead base):

- **C1** · Dado cada fila de esta tabla · Cuando se llama `segmentoDe(lead, ahora)` · Entonces devuelve el valor de la
  última columna, y repetir la llamada con `asistio` en `true`, `false` y `null` devuelve el mismo valor:

  | # | calificacion | citas | correo_secuencia / correo_estado | creado_en | resultado |
  |---|---|---|---|---|---|
  | a | califica | — | — | ahora − 1 día | `"s1"` |
  | b | califica | `[{estado:"agendada"}]` | — | | `"s2"` |
  | c | califica | `[{estado:"hecha"}]` | `s1` / `agendo` | | `"s2"` |
  | d | no_es_momento | — | — | | `"s3"` |
  | e | no_es_para_ti | — | — | | `"s4"` |
  | f | no_es_momento | `[{estado:"agendada"}]` | — | | `"s2"` |
  | g | no_es_para_ti | `[{estado:"hecha"}]` | — | | `"s2"` |
  | h | califica | — | `s1` / `terminado` | ahora − 20 días | `"s3"` |
  | i | califica | — | `s1` / `activo` | ahora − 20 días | `"s1"` |
  | j | califica | — | — | ahora − 2 horas | `"s1"` |
  | k | califica | — | — | ahora − 7 días | `"s1"` |
  | l | califica | — | — | ahora − 1 hora | `null` |
  | m | califica | — | — | ahora − 8 días | `null` |
  | n | pendiente | — | — | | `null` |

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C1 · cada combinación de calificación, cita y asistencia da
  el segmento esperado»
- **C2** · Dado el lead base con `consentimiento_marketing` en `false` y, aparte, en `null`, combinado con cada
  `calificacion` de `CALIFICACIONES` (`src/lib/lead.ts`) y con citas `[]` o `[{estado:"agendada"}]` · Cuando se llama
  `segmentoDe` · Entonces devuelve `"ninguna"` en todos los casos
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C2 · sin consentimiento queda en ninguna»
- **C3** · Dado el producto de `consentimiento_marketing` ∈ {`true`, `false`, `null`} × `calificacion` ∈
  `CALIFICACIONES` × citas ∈ {ninguna, `agendada`, `hecha`, `cancelada`} × `asistio` ∈ {`true`, `false`, `null`} ×
  `correo_estado` ∈ {`null`, `activo`, `terminado`, `agendo`} con `correo_secuencia = 's1'` · Cuando se llama
  `segmentoDe` dos veces con cada combinación · Entonces cada resultado es `null` o un `string` incluido en
  `SEGMENTOS` (nunca un arreglo) y las dos llamadas dan lo mismo
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C3 · nunca devuelve dos segmentos»
- **C4** · Dado el lead base con `oferta = 'escritura'` (con `correo_secuencia` nulo y, aparte, `'se'`) · Cuando se
  llama `segmentoDe` · Entonces devuelve `null`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C4 · la oferta escritura no se toca»
- **C5** · Dado el lead base (`diagnostico`, `califica`) con `correo_secuencia = 'se'` y `correo_estado = 'activo'`,
  con citas `[]` y, aparte, `[{estado:"agendada"}]` · Cuando se llama `segmentoDe` · Entonces devuelve `null`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C5 · quien está activo en SE termina SE»
- **C6** · Dado un `fetch` simulado cuya lectura de `leads` devuelve el lead `L1` (id
  `11111111-1111-4111-8111-111111111111`, `calificacion = 'no_es_momento'`, `correo_secuencia` nulo) · Cuando corre
  `pasadaSegmentos({ supabase, fetchImpl, sleep, ahora, logger })` · Entonces hubo un `GET` a
  `<url>/rest/v1/leads?…` cuya URL contiene `oferta=eq.diagnostico` y `citas(estado)` y no contiene el email, y un
  `PATCH` a `<url>/rest/v1/leads?id=eq.11111111-1111-4111-8111-111111111111` con el header `apikey` de la config y el
  cuerpo JSON exactamente `{"correo_secuencia":"s3"}`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C6 · guarda el segmento que cambió»
- **C7** · Dado una lectura que devuelve un lead con `correo_secuencia = 's4'` y `calificacion = 'no_es_para_ti'`, y
  otro con `calificacion = 'pendiente'` · Cuando corre `pasadaSegmentos` · Entonces `fetch` no recibe ningún `PATCH`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C7 · sin cambio no escribe»
- **C8** · Dado la lectura de C6 · Cuando corre `pasadaSegmentos` · Entonces ninguna llamada a `fetch` va a una URL que
  contenga `/rest/v1/lead_eventos` o `/rest/v1/salidas` (la fila del historial y la copia al CRM las deja la base)
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C8 · la app no escribe el historial ni la cola a mano»
- **C9** · Dado el archivo `supabase/migrations/20261230120000_campana_segmentos.sql` · Cuando se lee su texto en
  minúsculas · Entonces contiene `alter table public.lead_eventos` con `add column if not exists correo_secuencia text`;
  la última `create or replace function public.leads_registrar_evento()` inserta en `public.lead_eventos` las columnas
  `lead_id, paso_embudo, calificacion, etapa_venta, oferta, correo_secuencia` con `new.correo_secuencia`; y el último
  `create trigger leads_evento_cambio` tiene en su `when` `old.correo_secuencia is distinct from new.correo_secuencia`
  junto a las 4 condiciones de `20261214120000_embudo_escritura.sql:141-144` (`paso_embudo`, `calificacion`,
  `etapa_venta`, `oferta`)
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C9 · cada cambio de segmento deja su fila en lead_eventos»
- **C10** · Dado el mismo archivo · Cuando se lee en minúsculas · Entonces el último `create trigger leads_crm_cambio`
  tiene en su `when` `old.correo_secuencia is distinct from new.correo_secuencia` y las 18 condiciones de
  `20261214120000_embudo_escritura.sql:177-194` (de `nombre` a `etapa_venta`), y ejecuta `public.leads_encolar_crm()`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C10 · cada cambio de segmento encola la copia al CRM»
- **C11** · Dado un `fetch` simulado que responde 500 a la lectura de `leads` (todas las veces) · Cuando corre
  `pasadaSegmentos` · Entonces la promesa se resuelve sin lanzar, no hay ningún `PATCH`, `logger.error` recibe un JSON
  con `"evento":"segmentos_supabase_fallido"` y `"status":500`, y ningún log contiene `prueba@example.com` ni
  `Cliente Prueba`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C11 · si Supabase no lee, la pasada sigue sin escribir»
- **C12** · Dado una lectura con dos leads que cambian (`L1` → `s3`, `L2` con `calificacion = 'no_es_para_ti'` → `s4`)
  y un `fetch` que responde 500 al `PATCH` de `L1` y 204 al de `L2` · Cuando corre `pasadaSegmentos` · Entonces hubo
  `PATCH` a los dos leads, `logger.error` recibe un JSON con `"evento":"segmento_no_marcado"`, el `lead_id` de `L1` y
  `"status":500`, y ningún log contiene el email ni el nombre
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C12 · un PATCH fallido no detiene a los demás»
- **C13** · Dado `manejarPendientesSalidas` con secreto y firma válidos, Supabase configurado, `sitio` vacío y un
  `fetch` simulado que a la lectura de `leads` de la oferta `diagnostico` devuelve `L1` de C6 · Cuando se llama ·
  Entonces responde `status` 200 con `body.salidas`, y `fetch` recibió el `GET` de C6 y el `PATCH` con
  `{"correo_secuencia":"s3"}`; con la firma inválida responde 401 y no hay ninguna llamada a `/rest/v1/leads`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C13 · la misma pasada de la cola recalcula el segmento»
- **C14** · Dado el texto de `src/lib/correos/segmentos.ts` · Cuando se lee · Entonces no contiene `@/lib/hubspot`,
  `@/lib/email/rutas`, `@/lib/proveedores`, `api.hubapi.com` ni `HUBSPOT_TOKEN`; y `src/lib/n8n-sin-negocio.test.ts`
  sigue en verde sin cambios en ese archivo
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C14 · el segmento no habla con el CRM»; y
  `git diff --name-only --diff-filter=A origin/dev...HEAD -- 'src/app/api' 'n8n' ':(exclude).fabrica'` no imprime nada
  (sin ruta ni workflow nuevos)
- **C15** · Dado un lead `oferta = 'escritura'`, `calificacion = 'califica'`, `consentimiento_marketing = true`, sin
  citas, `correo_estado` nulo, `creado_en` = `ahora` − 1 día y `correo_secuencia = 'ninguna'` · Cuando se llama
  `siguienteCorreoSe(lead, ahora)` de `@/lib/correos/secuencia-escritura` · Entonces devuelve `1`; con
  `correo_secuencia = 's3'` devuelve `null` (la regla de RN-19 sigue igual para un segmento real)
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «C15 · ninguna no cierra la entrada a SE»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe `leads.correo_secuencia` en la base de producción en cuanto el código llegue a `main`;
  la primera pasada marca a todos los leads del Diagnóstico que cambian (el valor anterior era nulo y no hay vuelta
  atrás salvo a mano). Hasta que `Sergio` aplique la migración en la última tanda, los cambios no dejan fila en
  `lead_eventos` ni encolan la copia al CRM (los triggers nuevos no existen); el segmento sí queda guardado.
- **Riesgo de datos (CRM):** con la migración aplicada, cada cambio encola un `upsert_contacto`; la primera pasada
  puede encolar tantas salidas `crm` como leads cambien (la cola entrega 50 por pasada). Si la copia de RF-61 manda a
  `iapro_email_secuencia` un valor que no es opción en HubSpot (Spec §2.1.1: `s1 · s2 · s3 · s4 · ninguna`; `se` no
  lo es), el upsert entero falla: lo debe cuidar RF-61 y probarlo INT-1.
- **Riesgo de volumen:** la lectura trae los leads del Diagnóstico; si el constructor pone un tope por pasada, un lead
  fuera de la página no se recalcula hasta que entre. El orden y el tope son técnicos (constructor), pero un lead
  nuevo no puede quedar fuera para siempre.
- **Nivel esperado: alto**, por `supabase/migrations/**` (riesgo `reglas_proyecto`); `src/lib/salidas.ts` sube a medio
  por sí solo. Las líneas de código quedan bajo el límite de 400. Ninguna ruta del candado. Lo subiría más: nada
  (ya es el máximo); el juicio de la skill `plataforma-automatizacion` (cambiar lo que un trigger de `leads` encola) lo
  confirma.
- **S1** · «`s1` quien cumple RN-09» se lee como entrar **o** seguir en S1: quien va `activo` en `s1` sigue en `s1`
  aunque ya no esté en la ventana de 7 días · fuente: diseño §3, tabla «Cuándo sale» de S1 (agenda → S2, termina → S3,
  baja/rebote/queja → fuera).
- **S2** · El orden de §3 SÍ (consentimiento antes que la cita, la cita antes que la calificación) · fuente: RF-62
  («sin consentimiento queda en ninguna») y diseño §3, transición «cualquiera → `s2`» al agendar.
- **S3** · `null` = «no se toca»: un lead sin condición de RN-24 que se cumpla (p. ej. `califica` creado hace más de
  7 días que nunca entró a S1, o con rebote) conserva su `correo_secuencia` · fuente: RN-24 dice «un solo segmento a
  la vez», no que todo lead tenga uno; el diseño §3 manda a «fuera» al rebote sin segmento nuevo.
- **S4** · Quien está `activo` en SE no se mueve hasta terminarla · fuente: RN-19 (un lead en una sola secuencia) y la
  misma regla al revés en `src/lib/correos/secuencia-escritura.ts:206-208`.
- **S5** · `ninguna` no es una secuencia y no cierra la entrada a SE (C15) · fuente: RN-24 («`ninguna` sin
  `consentimiento_marketing`») y diseño §1 (la secuencia SE no se puede romper). Sin este ajuste, quien dejó sin marcar
  la casilla en el Diagnóstico y vuelve por `escritura` con la casilla marcada nunca recibiría SE.

## 7. Preguntas abiertas
- P1 · Un lead `califica` con la casilla de marketing que nunca entró a S1 (llegó hace más de 7 días) no queda en
  ningún segmento: ¿debe ir a `s3`? · **Bloquea:** no (S3: no se le escribe, igual que hoy) · **Se resuelve con:**
  Spec §2.7 RN-24 (condición de `s3`).
- P2 · Una persona en `s3` o `s4` del Diagnóstico que después pide la oferta `escritura` y califica: ¿entra a SE?
  Hoy RN-19 la deja fuera (S4, C15) · **Bloquea:** no · **Se resuelve con:** Spec §6.6 RN-19 y §2.7 RN-24.

## 8. Fuera de la Spec
- Nada: el issue pide RF-62 tal como la Spec la escribe. Los nombres `segmentoDe`, `pasadaSegmentos`, `SEGMENTOS` y
  los eventos de log `segmentos_supabase_fallido` y `segmento_no_marcado` son contrato técnico de esta spec, no de
  producto.
