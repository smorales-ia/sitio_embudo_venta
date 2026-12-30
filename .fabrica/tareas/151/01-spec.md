# Spec · bloque 2/4 · segmentos y transiciones (tarea 151)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-62 · C1». -->

- **Bloque:** 2/4 · **RF:** RF-62, RN-24 · **Base:** no

---

<!-- 01-spec-RF-62.md -->
# Spec · tarea 151 · RF-62 · el segmento de correo de cada lead del Diagnóstico

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #151 (tanda, bloque 2 «segmentos y transiciones», junto con RN-24) · reescrita con las «Respuestas» del issue (DF-047)

## 1. Objetivo
La app decide en qué segmento de correo está cada lead de la oferta `diagnostico` (`s1`, `s2`, `s3`, `s4` o `ninguna`) y
lo guarda en `leads.correo_secuencia` en la misma pasada de la cola de salida, después de copiar el estado de S1 y antes
de decidir qué correo toca. Así S1 a S4 y la frecuencia de RN-25 leen un solo dato que decide la app. Cada cambio queda
en el historial y llega como copia a HubSpot, sin que n8n decida nada. Quien pasa del Diagnóstico a la oferta
`escritura` puede recibir SE y vuelve a `s3` cuando SE termina.

## 2. Contexto (fuentes)
- **RF-62** (Spec §2.7): `src/lib/correos/segmentos.ts` calcula el segmento de cada lead `diagnostico` con las
  condiciones de RN-24 y lo guarda en `leads.correo_secuencia`. Sin `consentimiento_marketing` queda en `ninguna`. Cada
  cambio deja su fila en `lead_eventos` y encola la copia al CRM. Lo recalcula la misma pasada de la cola, sin ruta nueva
  ni `IF` en n8n. La Spec nombra tres pruebas: «cada combinación de calificación, cita y asistencia da el segmento
  esperado», «sin consentimiento queda en ninguna» y «nunca devuelve dos segmentos».
- **RN-24** (Spec §2.7): condiciones y transiciones de cada segmento, un solo segmento a la vez. Su orden de
  precedencia y `transicionSegmento` son de su propia spec, en el mismo bloque y el mismo archivo
  (`01-spec-RN-24.md`). Esta spec suma solo la excepción de SE (C6) y lo que se guarda.
- **RN-09** (Spec §2.6): entrada a S1 (ventana de 2 horas a 7 días). **RF-53** y **RN-19** (Spec §6.6): entrada a SE
  y «un lead está en una sola secuencia a la vez» (`src/lib/correos/secuencia-escritura.ts:204-213`).
- **RF-44**, **RN-16** (Spec §6.3) y skill `plataforma-automatizacion` §La cola de salida: la copia al CRM la encola el
  trigger `leads_crm_cambio` («una tarea no encola el upsert al CRM a mano»). Si Supabase falla, nadie queda detenido y
  el dato queda en los logs.
- **RF-61** (bloque 1 de esta tanda, `01-spec-RF-61.md`): crea la migración de la campaña, rehace `leads_crm_cambio` con
  las columnas de correo (incluida `correo_secuencia`) y encola una sola vez la salida `crm` `importar_estado_s1`
  (clave `crm:importar_estado_s1`), que copia el estado de S1 solo a filas con `correo_secuencia` y `correo_estado`
  nulos. S1 no decide mientras esa salida no esté `hecha`.
- **Respuestas** (`issue.md` §Respuestas, mandan sobre la spec anterior):
  - **RF-62 · P1** (decisión D9 del diseño): quien calificó, aceptó marketing, no tiene cita y quedó fuera de la
    ventana de 7 días de RN-09 entra a `s3`. Parte en el correo quincenal de contenido, nunca en la invitación.
  - **RF-62 · P2** (D10): quien está en `s3` o `s4` y después pide la oferta `escritura` y califica entra a SE y sale
    del segmento del Diagnóstico mientras SE dure. Al terminar SE vuelve a `s3`. Es la única excepción a RN-19 y va en
    RN-24.
  - **RN-24 · P1** (igual que RF-62 · P1) y **RN-24 · P2**: solo una cita con fecha futura lleva a `s2`. Afectan a los
    ejemplos de C1 y C2.
  - **INT-1 · P1**: si las columnas nuevas todavía no existen, la pasada de segmentos no escribe nada y deja su evento
    en los logs, como RF-32 cuando falta Supabase.
- Issue «Notas»: «Nadie puede perder su paso en la secuencia: la migración copia … antes de que el motor nuevo decida».
  Diseño `docs/campana-marketing/01-diseno-construccion.md` §1 («Regla de la tanda A»), §2 (paso 1 de la pasada: el
  segmento) y §3. En esta copia del repo el diseño todavía no trae D9 ni D10: mandan las respuestas.
- Código medido (FA-48):
  - `segmentos.ts` no existe.
  - `lead_eventos` solo tiene `grant select` para `service_role` (`supabase/migrations/20261128200000_leads.sql:98`),
    así que la fila de historial la deja un trigger.
  - `leads_evento_cambio` y `leads_registrar_evento()` (`20261214120000_embudo_escritura.sql:123-146`) no miran
    `correo_secuencia`. Ninguna migración posterior los redefine.
  - Una persona es una fila por email y «la oferta más reciente manda» (`20261214120000_embudo_escritura.sql:4`): quien
    pasa del Diagnóstico a `escritura` queda con `oferta = 'escritura'`.
  - La pasada de la cola es `manejarPendientesSalidas` (`src/lib/salidas.ts:482`). Corre `pasadaCrm` (línea 530) y
    después SE, solo si hay `sitio` (líneas 534-546).
- RO-04 y RO-06 (`docs/brain/reglas/salidas.md`): esta RF no crea nada irreversible fuera de la base ni atiende un
  webhook. No hay ADR del tema ni adjuntos.

## 3. Alcance
**SÍ**
- `src/lib/correos/segmentos.ts` exporta `SEGMENTOS` (`["s1", "s2", "s3", "s4", "ninguna"] as const`) y la fila que leen
  `segmentoDe` y `transicionSegmento` (RN-24). La fila admite además:
  - `asistio` (opcional), que ninguna de las dos funciones usa;
  - `etapa_venta` y `correo_paso`;
  - `citas` con `estado` e `inicio`;
  - `lead_eventos` con `correo_secuencia`.
- **Excepción de SE en `segmentoDe`** (Respuesta RF-62 · P2). Solo vale para `correo_secuencia = 'se'` y va **antes** de
  la lista de precedencia de RN-24, en este orden:
  1. SE no terminó → `null`: mientras dure SE no se toca.
  2. SE terminó y ninguna fila de `lead_eventos` tiene `correo_secuencia` `s3` o `s4` → `null`: nunca estuvo en el
     Diagnóstico.
  3. SE terminó, alguna fila de `lead_eventos` tiene `s3` o `s4` y `consentimiento_marketing` es distinto de `true` →
     `"ninguna"`.
  4. SE terminó, alguna fila de `lead_eventos` tiene `s3` o `s4` y hay consentimiento → `"s3"`.

  Un lead con otro `correo_secuencia` sigue directo a la lista de RN-24, que empieza en «`oferta` distinta de
  `diagnostico` → `null`». «SE terminó» se define en el supuesto S4. Volver de SE a `s3` cambia solo `correo_secuencia`:
  `transicionSegmento` devuelve `{ correo_secuencia: "s3" }`.
- **Entrada a SE desde el Diagnóstico** (Respuesta RF-62 · P2): en `siguienteCorreoSe`, un `correo_secuencia` `s3`,
  `s4` o `ninguna` ya no cierra la entrada a SE. Todas las demás condiciones de RF-53 siguen iguales: oferta,
  calificación, consentimiento, sin cita, `correo_estado` nulo y ventana desde `creado_en`. `s1` y `s2` la siguen
  cerrando (RN-19).
- **Pasada `pasadaSegmentos(deps)`** en `segmentos.ts`. Sus `deps` son `supabase`, `fetchImpl`, `sleep`, `ahora?` y
  `logger?`, como `PasadaSecuenciaDeps` de RF-53. Nunca lanza. Hace, en orden:
  1. Pregunta si la salida `importar_estado_s1` está `hecha`, con la misma comprobación que la pasada de S1 de RF-61,
     sin duplicarla. Si no existe o no está `hecha`, no hace nada más y deja el log `segmentos_esperando_importacion`.
  2. Lee de Supabase:
     - los leads de la oferta `diagnostico`;
     - los que tienen `correo_secuencia = 'se'` y `correo_estado = 'terminado'`;
     - de cada uno, sus `citas(estado,inicio)` y sus `lead_eventos(correo_secuencia)`;
     - sin pedir `email` ni `nombre`.
  3. Por cada lead llama a `transicionSegmento`. Si el resultado no es `null`, hace un `PATCH` a ese lead con
     exactamente ese objeto.
- **Respuesta INT-1 · P1**: si la lectura responde 400 con `code` `42703` (una columna que no existe: la migración de la
  campaña no está aplicada), la pasada no escribe nada y deja el log `segmentos_sin_migracion`.
- `manejarPendientesSalidas` (`src/lib/salidas.ts`) llama a `pasadaSegmentos` en cada pasada firmada:
  - después de `pasadaCrm`, que hace la importación de RF-61;
  - antes de las pasadas de secuencia (SE y la S1 de RF-61);
  - también cuando falta `sitio`: la secuencia espera, el segmento no.
- En la migración de la campaña:
  - la columna `lead_eventos.correo_secuencia`;
  - `leads_registrar_evento()` que la copia;
  - `correo_secuencia` en la condición de `leads_evento_cambio`, sin quitar ninguna de las 4 condiciones que ya tiene;
  - `correo_secuencia` presente en la condición de `leads_crm_cambio`, que rehace RF-61. Si el bloque 1 no la trae, este
    bloque la suma.
- Camino de error (RN-16): si la lectura o un `PATCH` fallan, queda un log JSON sin email ni nombre, la pasada sigue con
  los demás leads y la ruta responde como hoy.

**NO**
- El resto de la precedencia de `segmentoDe` y todo `transicionSegmento` (RN-24 · `01-spec-RN-24.md`, mismo bloque):
  - quien cancela y vuelve a `s1` o pasa a `s3`;
  - `correo_agendo_desde` al agendar;
  - cuándo una cita pasada o `hecha` cuenta para `s2`;
  - rebote, baja, queja y `convertido`.

  Esta spec no fija el resultado de esos casos. Sus ejemplos usan solo leads sin citas o con una cita `agendada` futura.
- Qué correo de S3 recibe primero quien entra a `s3` por la Respuesta RF-62 · P1: el quincenal de contenido, nunca la
  invitación. Es el motor de S3 (→ #153 · Spec §2.7 RF-65). El cuerpo del issue #153 lo pide así, copiado en
  `docs/campana-marketing/02-plan-construccion-tandas.md:177`: «el cierre va solo en s3-invita, cada 2 meses». Aquí
  solo se asegura que la entrada a `s3` no escriba `correo_paso` ni `correo_estado` (C2).
- El paso de `s2` a `s3` al terminar S2 o a los 15 días sin marca de asistencia (→ #152 · Spec §2.7 RF-64; el cuerpo del
  issue #152 lo pide en `docs/campana-marketing/02-plan-construccion-tandas.md:159`: «a los 15 días el lead pasa a S3
  igual»).
- El alta del boletín con `correo_secuencia = 's4'` y la baja definitiva (→ #153 · Spec §2.7 RF-66 y RN-27;
  `02-plan-construccion-tandas.md:177`).
- Qué propiedades escribe la salida `crm` en HubSpot (`iapro_email_secuencia` ← `correo_secuencia` y las demás) y el
  trigger `leads_crm_cambio` rehecho (RF-61, bloque 1 · Respuesta RF-61 · P4). Aquí solo se comprueba que un cambio de
  segmento lo dispara (C12).
- Enviar o elegir correos, el motor de S1 y la frecuencia de RN-25 (RF-61 en el bloque 1 y RN-25 en el bloque 3).
- Cualquier otra regla de `secuencia-escritura.ts`: ventana, ramas, salida de SE, textos, `marcaDelEnvio`.
- Las columnas `asistio_en`, `asistio_aviso_en`, `correo_pausado_en` y `boletin_ultimo_envio`.
- Una restricción `check` sobre `correo_secuencia`, una ruta nueva, un workflow o un `IF` de n8n.
- Un `POST` o `PATCH` de la app a `lead_eventos` o a `salidas`, o cambios a `src/lib/email/**` y a `src/app/api/**`.
- Tocar migraciones ya aplicadas (`20261128200000_leads.sql`, `20261214120000_embudo_escritura.sql` y las demás).
- El texto de RN-24 en la Spec con la excepción de SE: lo actualiza una sesión local al cerrar la tanda (Respuesta
  INT-1 · P2).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/segmentos.ts` | crear | `SEGMENTOS`, el tipo de la fila, la excepción de SE en `segmentoDe` (junto a RN-24) y `pasadaSegmentos` |
| `src/lib/correos/segmentos.test.ts` | crear | pruebas «RF-62 · C1» a «RF-62 · C19», salvo C7, con `fetch`, reloj y logger simulados |
| `src/lib/correos/secuencia-escritura.ts` | modificar | `s3`, `s4` y `ninguna` no cierran la entrada a SE (C7) |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | prueba «RF-62 · C7» |
| `src/lib/salidas.ts` | modificar | `manejarPendientesSalidas` llama a `pasadaSegmentos` después de `pasadaCrm` y antes de las secuencias |
| `src/lib/salidas.test.ts` | modificar | solo si una prueba existente cuenta llamadas a `fetch` o logs y la pasada nueva la mueve |
| `src/lib/salidas-rutas.test.ts` | modificar | ídem |
| `supabase/migrations/20261230120000_campana_segmentos.sql` | modificar | la crea el bloque 1 (RF-61); se le suma lo de C11 y, si falta, lo de C12 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/151/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de los ejemplos.** `ahora = 2027-01-05T15:00:00Z`. El lead base tiene:
- `oferta = 'diagnostico'`, `calificacion = 'califica'` y `consentimiento_marketing = true`;
- `email = 'prueba@example.com'` y `nombre = 'Cliente Prueba'`;
- `citas = []` y `lead_eventos = []`;
- `correo_secuencia`, `correo_estado`, `correo_paso` y `etapa_venta` nulos;
- `creado_en` = `ahora` − 1 día.

Lo que un caso no dice es igual al lead base. «Cita futura» es `{ estado: "agendada", inicio: ahora + 2 días }`.

**El segmento (función pura)**
- **C1** · Dado cada fila de esta tabla · Cuando se llama `segmentoDe(lead, ahora)` · Entonces devuelve el valor de la
  última columna. Repetir la llamada con `asistio` en `true`, `false` y `null` devuelve el mismo valor:

  | # | calificacion | citas | correo_secuencia / correo_estado | creado_en | resultado |
  |---|---|---|---|---|---|
  | a | califica | — | — | ahora − 1 día | `"s1"` |
  | b | califica | cita futura | — | | `"s2"` |
  | c | no_es_momento | — | — | | `"s3"` |
  | d | no_es_momento | cita futura | — | | `"s2"` |
  | e | no_es_para_ti | — | — | | `"s4"` |
  | f | no_es_para_ti | cita futura | — | | `"s2"` |
  | g | califica | — | `s1` / `terminado` | ahora − 20 días | `"s3"` |
  | h | califica | — | `s1` / `activo` | ahora − 20 días | `"s1"` |
  | i | califica | — | — | ahora − 2 horas | `"s1"` |
  | j | califica | — | — | ahora − 7 días | `"s1"` |
  | k | califica | — | — | ahora − 1 hora | `null` |
  | l | pendiente | — | — | | `null` |

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C1 · cada combinación de calificación, cita y
  asistencia da el segmento esperado»
- **C2** · Dado el lead base con `creado_en` = `ahora` − 8 días y, aparte, `ahora` − 60 días (`califica`, con
  consentimiento, sin citas y `correo_estado` nulo) · Cuando se llama `segmentoDe(lead, ahora)` y
  `transicionSegmento(lead, ahora)` · Entonces el primero devuelve `"s3"` y el segundo exactamente
  `{ correo_secuencia: "s3" }`, sin `correo_paso` ni `correo_estado`, en los dos casos.
  · **Respuesta:** issue.md §Respuestas RF-62 · P1 (y RN-24 · P1)
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C2 · fuera de la ventana de S1 entra a s3»
- **C3** · Dado el lead base con `consentimiento_marketing` en `false` y, aparte, en `null`, combinado con:
  - cada `calificacion` de `CALIFICACIONES` (`src/lib/lead.ts`);
  - citas `[]` o `[cita futura]`.

  · Cuando se llama `segmentoDe` · Entonces devuelve `"ninguna"` en todos los casos.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C3 · sin consentimiento queda en ninguna»
- **C4** · Dado el producto de:
  - `consentimiento_marketing` ∈ {`true`, `false`, `null`};
  - `calificacion` ∈ `CALIFICACIONES`;
  - citas ∈ {ninguna, cita futura, `agendada` con `inicio` = `ahora` − 3 días, `hecha`, `cancelada`};
  - `asistio` ∈ {`true`, `false`, `null`};
  - (`correo_secuencia`, `correo_estado`) ∈ {(nulo, nulo), (`s1`, `activo`), (`s1`, `terminado`), (`s1`, `agendo`),
    (`s2`, `terminado`), (`s3`, nulo), (`se`, `activo`), (`se`, `terminado`)};
  - `lead_eventos` ∈ {`[]`, `[{ correo_secuencia: "s3" }]`}.

  · Cuando se llama `segmentoDe` dos veces con cada combinación · Entonces cada resultado es `null` o un `string`
  incluido en `SEGMENTOS` (nunca un arreglo), y las dos llamadas dan lo mismo.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C4 · nunca devuelve dos segmentos»
- **C5** · Dado el lead base con `oferta = 'escritura'`, sin SE, con `correo_secuencia` nulo y, aparte, `'s3'` · Cuando
  se llama `segmentoDe` · Entonces devuelve `null` en los dos casos.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C5 · la oferta escritura sin SE no se toca»
- **C6** · Dado un lead con `oferta = 'escritura'`, `correo_secuencia = 'se'`, `etapa_venta = 'calificado'` y
  `lead_eventos = [{ correo_secuencia: "s3" }]` · Cuando se llama `segmentoDe` en cada caso · Entonces devuelve:
  - (a) `correo_estado = 'activo'`, `correo_paso = 1` → `null`;
  - (b) como (a), pero con `oferta = 'diagnostico'` y una cita futura → `null`;
  - (c) `correo_estado = 'terminado'`, `correo_paso = 3` → `"s3"`, y `transicionSegmento` devuelve exactamente
    `{ correo_secuencia: "s3" }`;
  - (d) como (c), con `lead_eventos = [{ correo_secuencia: "s4" }]` → `"s3"`;
  - (e) como (c), con `lead_eventos` `[]` y, aparte, `[{ correo_secuencia: null }]` → `null`;
  - (f) como (c), con `etapa_venta = 'demo_hecha'` → `null`; y con `etapa_venta = 'demo_hecha'` y `correo_paso = 5` →
    `"s3"`;
  - (g) como (c), con `etapa_venta = 'cliente'` y, aparte, `'prueba'` → `null`;
  - (h) como (c), con `consentimiento_marketing = false` → `"ninguna"`;
  - (i) como (e), con `consentimiento_marketing = false` → `null`.

  · **Respuesta:** issue.md §Respuestas RF-62 · P2
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C6 · mientras dura SE no se toca y al terminar vuelve a s3»
- **C7** · Dado un lead con:
  - `oferta = 'escritura'`, `calificacion = 'califica'` y `consentimiento_marketing = true`;
  - sin citas, `correo_estado` nulo y `etapa_venta` nulo;
  - `creado_en` = `ahora` − 1 día.

  · Cuando se llama `siguienteCorreoSe(lead, ahora)` de `@/lib/correos/secuencia-escritura` · Entonces:
  - con `correo_secuencia` `'s3'`, `'s4'` y `'ninguna'` devuelve `1`;
  - con `'s1'` y `'s2'` devuelve `null`;
  - con `'s3'` y `creado_en` = `ahora` − 8 días devuelve `null`;
  - `marcaDelEnvio(lead con 's3', 1, ahora)` devuelve `correo_secuencia: "se"`, `correo_clics: 0` e
    `interes: "frio"`.

  · **Respuesta:** issue.md §Respuestas RF-62 · P2
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RF-62 · C7 · quien viene de s3 o s4 entra a SE»

**La pasada que lo guarda** (en todos, salvo C13 y C14, el `fetch` simulado responde a la comprobación de la
importación con la salida `importar_estado_s1` en `hecha`)
- **C8** · Dado un `fetch` simulado cuya lectura de `leads` devuelve el lead `L1`:
  - id `11111111-1111-4111-8111-111111111111`;
  - `calificacion = 'no_es_momento'` y `correo_secuencia` nulo.

  · Cuando corre `pasadaSegmentos({ supabase, fetchImpl, sleep, ahora, logger })` · Entonces:
  - hubo un `GET` a `<url>/rest/v1/leads?…` cuya URL contiene `diagnostico`, `terminado`, `citas(` y `lead_eventos(` y
    no contiene `email`, `nombre` ni `prueba@example.com`;
  - hubo un `PATCH` a `<url>/rest/v1/leads?id=eq.11111111-1111-4111-8111-111111111111`, con el header `apikey` de la
    config y el cuerpo JSON exactamente `{"correo_secuencia":"s3"}`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C8 · guarda el segmento que cambió»
- **C9** · Dado una lectura que devuelve dos leads:
  - uno con `correo_secuencia = 's4'` y `calificacion = 'no_es_para_ti'`;
  - otro con `calificacion = 'pendiente'`.

  · Cuando corre `pasadaSegmentos` · Entonces `fetch` no recibe ningún `PATCH`.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C9 · sin cambio no escribe»
- **C10** · Dado la lectura de C8 · Cuando corre `pasadaSegmentos` · Entonces ninguna llamada a `fetch` con método
  distinto de `GET` va a una URL que contenga `/rest/v1/lead_eventos` o `/rest/v1/salidas`. La fila del historial y la
  copia al CRM las deja la base.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C10 · la app no escribe el historial ni la cola a mano»
- **C11** · Dado el archivo `supabase/migrations/20261230120000_campana_segmentos.sql` · Cuando se lee su texto en
  minúsculas · Entonces:
  - contiene `alter table public.lead_eventos` con `add column if not exists correo_secuencia text`;
  - la última `create or replace function public.leads_registrar_evento()` inserta en `public.lead_eventos` las
    columnas `lead_id, paso_embudo, calificacion, etapa_venta, oferta, correo_secuencia`, con `new.correo_secuencia`;
  - el último `create trigger leads_evento_cambio` tiene en su `when`
    `old.correo_secuencia is distinct from new.correo_secuencia`, junto a las 4 condiciones de
    `20261214120000_embudo_escritura.sql:141-144` (`paso_embudo`, `calificacion`, `etapa_venta`, `oferta`).

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C11 · cada cambio de segmento deja su fila en lead_eventos»
- **C12** · Dado el mismo archivo · Cuando se lee en minúsculas · Entonces el último `create trigger leads_crm_cambio`
  tiene en su `when` `old.correo_secuencia is distinct from new.correo_secuencia` y ejecuta
  `public.leads_encolar_crm()`.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C12 · cada cambio de segmento encola la copia al CRM»
- **C13** · Dado que la comprobación de la importación responde, en tres casos, `[]`, `[{"estado":"pendiente"}]` y
  `[{"estado":"fallida"}]` · Cuando corre `pasadaSegmentos` · Entonces, en los tres casos:
  - no hay ningún `GET` a una URL con `lead_eventos(`;
  - no hay ningún `PATCH`;
  - `logger.log` recibe un JSON con `"evento":"segmentos_esperando_importacion"`;
  - la promesa se resuelve sin lanzar.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C13 · el segmento espera la copia del estado de S1»
- **C14** · Dado:
  - la importación `hecha`;
  - una lectura de `leads` que responde 400 con el cuerpo
    `{"code":"42703","message":"column lead_eventos_1.correo_secuencia does not exist"}`.

  · Cuando corre `pasadaSegmentos` · Entonces:
  - no hay ningún `PATCH`;
  - `logger.log` recibe un JSON con `"evento":"segmentos_sin_migracion"`;
  - la promesa se resuelve sin lanzar.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C14 · sin la migración no escribe y lo deja en el log»
- **C15** · Dado un `fetch` simulado que responde 500 a la lectura de `leads`, todas las veces · Cuando corre
  `pasadaSegmentos` · Entonces:
  - la promesa se resuelve sin lanzar;
  - no hay ningún `PATCH`;
  - `logger.error` recibe un JSON con `"evento":"segmentos_supabase_fallido"` y `"status":500`;
  - ningún log contiene `prueba@example.com` ni `Cliente Prueba`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C15 · si Supabase no lee, la pasada sigue sin escribir»
- **C16** · Dado:
  - una lectura con dos leads que cambian: `L1` de C8 → `s3`, y `L2` (id `22222222-2222-4222-8222-222222222222`,
    `calificacion = 'no_es_para_ti'`) → `s4`;
  - un `fetch` que responde 500 al `PATCH` de `L1` y 204 al de `L2`.

  · Cuando corre `pasadaSegmentos` · Entonces:
  - hubo `PATCH` a los dos leads;
  - `logger.error` recibe un JSON con `"evento":"segmento_no_marcado"`, el `lead_id` de `L1` y `"status":500`;
  - ningún log contiene el email ni el nombre.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C16 · un PATCH fallido no detiene a los demás»
- **C17** · Dado `manejarPendientesSalidas` con:
  - secreto y firma válidos, Supabase configurado, `crm: null` y `sitio` vacío;
  - un `fetch` simulado que responde la importación `hecha` y, a la lectura de segmentos, devuelve `L1` de C8.

  · Cuando se llama · Entonces:
  - responde `status` 200 con `body.salidas`;
  - `fetch` recibió el `GET` de C8 y el `PATCH` con `{"correo_secuencia":"s3"}`.

  Con la firma inválida responde 401 y no hay ninguna llamada a `/rest/v1/leads`.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C17 · la misma pasada de la cola recalcula el segmento»
- **C18** · Dado el escenario de C17, pero con `sitio = 'https://sitio-prueba.cl'` · Cuando se llama
  `manejarPendientesSalidas` · Entonces el `PATCH` del segmento de `L1` aparece en las llamadas a `fetch` antes que
  cualquier `GET` a `/rest/v1/leads` cuya URL contenga `oferta=eq.escritura` (la lectura de SE).
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C18 · el segmento se decide antes que el correo»
- **C19** · Dado el texto de `src/lib/correos/segmentos.ts` · Cuando se lee · Entonces no contiene `@/lib/hubspot`,
  `@/lib/email/rutas`, `@/lib/proveedores`, `api.hubapi.com` ni `HUBSPOT_TOKEN`, y `src/lib/n8n-sin-negocio.test.ts`
  sigue en verde sin cambios.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RF-62 · C19 · el segmento no habla con el CRM». Además,
  `git diff --name-only --diff-filter=A origin/dev...HEAD -- 'src/app/api' 'n8n' ':(exclude).fabrica'` no imprime
  nada: no hay ruta ni workflow nuevos.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):**
  - En cuanto el código llega a `main` con la migración aplicada y la importación `hecha`, la primera pasada escribe
    `leads.correo_secuencia` en todos los leads del Diagnóstico que cambian. No hay vuelta atrás salvo a mano.
  - Por la Respuesta RF-62 · P1, eso incluye pasar a `s3` a todos los leads `califica` con consentimiento, sin cita y
    sin estado de S1 creados hace más de 7 días.
  - Cada cambio deja una fila en `lead_eventos` y encola un `upsert_contacto` al único portal de HubSpot, el real. La
    primera pasada puede encolar tantas salidas `crm` como leads cambien, y la cola entrega 50 por pasada.
- **Riesgo de orden:** si el segmento escribiera antes de la copia del estado de S1, `importar_estado_s1` saltaría esa
  fila y el lead perdería su paso de S1 (issue «Notas»). Por eso la pasada espera la importación (C13) y corre después
  de `pasadaCrm` (C17, C18).
- **Riesgo de correo:** con C7, una persona de `s3` o `s4` creada hace menos de 7 días que pide `escritura` y califica
  recibe `se-e1`. RN-25 (bloque 3) impide dos correos de marketing con menos de 2 días entre ellos (Respuesta
  RF-62 · P2).
- **Riesgo de volumen:** la lectura trae los leads del Diagnóstico y los de SE terminada. Si el constructor pone un
  tope por pasada, el orden y el tope son técnicos, pero ningún lead puede quedar fuera de la página para siempre.
- **Nivel esperado: alto.** Lo sube `supabase/migrations/**` (`riesgo.reglas_proyecto`); `src/lib/salidas.ts` es medio
  por sí solo. El juicio de la skill `plataforma-automatizacion` lo confirma: cambiar lo que un trigger de `leads` encola
  es al menos medio. Nada lo sube más, porque alto ya es el máximo. Ninguna ruta del candado.
- **S1** · «`s1` quien cumple RN-09» se lee como entrar **o** seguir en S1: quien va `activo` en `s1` sigue en `s1`
  aunque ya no esté en la ventana (C1 h). · Fuente: diseño §3, tabla «Cuándo sale» de S1.
- **S2** · `null` significa «no se toca». Un lead sin ninguna condición que se cumpla conserva su `correo_secuencia`,
  por ejemplo uno creado hace menos de 2 horas (C1 k). · Fuente: RN-24 («un solo segmento a la vez»).
- **S3** · La excepción de SE es solo a RN-19: el resto de la entrada de RF-53 sigue igual. Una persona de `s3` o `s4`
  cuyo lead se creó hace más de 7 días no entra a SE (C7). · Fuente: Respuesta RF-62 · P2 («la única excepción a
  RN-19») y RF-53 («creado hace más de 2 horas y menos de 7 días»).
- **S4** · «SE terminó» = `correo_estado = 'terminado'`, `etapa_venta` distinta de `prueba` y `cliente`, y además
  `correo_paso` ≥ 5 o `etapa_venta` distinta de `demo_agendada` y `demo_hecha`. · Fuente:
  - RF-53: `se-e3` «cierra la rama», y quien llega a `demo_hecha` todavía recibe `se-e4` y `se-e5`;
  - `ETAPAS_CONVERTIDAS` en `secuencia-escritura.ts:62`: `prueba` y `cliente` no reciben prospección.
- **S5** · «Estuvo en `s3` o `s4`» se mide con una fila de `lead_eventos` con ese `correo_secuencia` (C11). Antes de esta
  tanda nadie tiene segmento, así que no hay historial que falte. · Fuente: RF-62 («cada cambio de segmento deja su fila
  en `lead_eventos`»).
- **S6** · `ninguna` no es una secuencia y no cierra la entrada a SE (C7). · Fuente: RN-24 («`ninguna` sin
  `consentimiento_marketing`») y RN-19 («una sola secuencia a la vez»).
- **S7** · La comprobación de la importación es la de RF-61: la salida `crm` con clave `crm:importar_estado_s1`
  (`01-spec-RF-61.md` C4 y C8). Si la spec rehecha de RF-61 cambia la clave o expone una función, esta pasada usa esa,
  sin copiarla. · Fuente: issue «Notas» («antes de que el motor nuevo decida») y Respuesta INT-1 · P1.
- **S8** · La pasada guarda lo que devuelve `transicionSegmento` de RN-24, no solo `correo_secuencia`. · Fuente:
  `01-spec-RN-24.md` S7.

## 7. Preguntas abiertas
- P1 · Una persona de `s3` o `s4` cuyo lead se creó hace más de 7 días pide `escritura` y califica. Con S3 no entra a
  SE, porque la ventana de RF-53 se mide desde `creado_en`. ¿Debe medirse desde que pidió `escritura`? · **Bloquea:**
  no (S3: se aplica RF-53 tal cual; la Respuesta RF-62 · P2 solo exceptúa RN-19) · **Se resuelve con:** Spec §6.6 RF-53
  y el texto de RN-24 que la sesión local escriba al cerrar la tanda.

## 8. Fuera de la Spec
- La excepción de SE (Respuesta RF-62 · P2) y la entrada a `s3` fuera de la ventana (Respuesta RF-62 · P1) todavía no
  están en el texto de RN-24 de la Spec. Mandan las respuestas, y la Spec la ajusta una sesión local al cerrar la tanda
  (Respuesta INT-1 · P2).
- Los nombres `SEGMENTOS`, `pasadaSegmentos` y los eventos de log (`segmentos_esperando_importacion`,
  `segmentos_sin_migracion`, `segmentos_supabase_fallido`, `segmento_no_marcado`) son contrato técnico de esta spec,
  no de producto.

---

<!-- 01-spec-RN-24.md -->
# Spec · tarea 151 · RN-24 · un solo segmento por persona y sus transiciones

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #151 (tanda, bloque 2 «segmentos y
  transiciones», junto con RF-62) · **Rehecha con las «Respuestas» del issue** (`issue.md:26-34`, DF-047) y alineada
  con `01-spec-RF-62.md` rehecha (choque que registró `01-spec-INT-1.md` §7 P1).

## 1. Objetivo
La app decide, con una regla pura y sin red, en qué segmento de correo de marketing está cada lead del Diagnóstico
(`s1`, `s2`, `s3`, `s4` o `ninguna`). Cada lead está en uno solo a la vez. La regla también dice qué cambia en
`leads.correo_*` cuando la persona pasa de un segmento a otro: agenda, cancela o termina S1 o S2. Así S2, S3 y S4 tienen
sobre qué correr, nadie recibe dos secuencias y nadie con la casilla de marketing marcada queda olvidado.

## 2. Contexto (fuentes)
- Spec §2.7 · **RN-24** (el requisito; Verifica: `src/lib/correos/segmentos.test.ts` «RN-24»). Sin ⚠ en el mapa.
- Spec §2.6 · RN-09 (quién entra a S1: `califica`, con consentimiento, sin cita `agendada`, sin estado de correo, creado
  entre 2 horas y 7 días antes) · RN-14 (quien agenda sale con `agendo` y su último correo en `correo_agendo_desde`;
  quien retira el consentimiento queda `baja`).
- Spec §6.6 · RF-53 (entrada a SE) · RN-19 (una sola secuencia a la vez; nadie revive). RN-24 la extiende al Diagnóstico.
- Spec §2.7 · RF-62 (mismo bloque y mismo archivo, `01-spec-RF-62.md`): calcula y **guarda** el segmento, y es dueña de
  tres piezas que esta spec usa sin redefinir:
  - la **excepción de SE** en `segmentoDe` (su §3 y C6): para `correo_secuencia = 'se'` decide ella, **antes** de la
    lista de esta spec; «SE terminó» es su S4 y «estuvo en `s3` o `s4`» su S5 (fila de `lead_eventos` con ese
    `correo_secuencia`);
  - la **entrada a SE** desde `s3`, `s4` o `ninguna` en `siguienteCorreoSe` (su C7 y S3: el resto de RF-53 sigue igual,
    con `correo_estado` nulo y la ventana desde `leads.creado_en`);
  - `pasadaSegmentos`, su lectura, la espera de la importación y sus logs (C8 a C18).
- Spec §2.7 · RF-64 (al terminar S2 pasa a S3) · RF-61 (bloque 1: el motor de S1 sobre Supabase y la importación
  `importar_estado_s1`).
- **Respuestas del responsable** (`issue.md` §Respuestas):
  - RN-24 · P1 (`issue.md:28`) y RF-62 · P1 (`:26`), decisión D9: quien califica, aceptó marketing, no tiene cita y
    quedó fuera de la ventana de RN-09 va a `s3`.
  - RN-24 · P2 (`:29`): solo una cita con fecha futura lleva a `s2` desde `s3`.
  - RN-24 · P3 (`:30`): quien cancela con la ventana de RN-09 cerrada y sin correos de S1 pasa a `s3`.
  - RN-24 · P4 (`:31`): un rebote con el consentimiento todavía en `true` no cambia de segmento (eso es RN-27, #153).
  - RF-62 · P2 (`:27`), decisión D10: de `s3` o `s4` a SE y, al terminarla, de vuelta a `s3`. «Va en RN-24» se refiere
    al texto de la Spec; en el código lo construye la excepción de RF-62 (arriba). Esta spec solo fija que su lista no la
    deshace (C17).
  - INT-1 · P1 (`:34`): orden de la migración y de la pasada (ver §6).
- Diseño `docs/campana-marketing/01-diseno-construccion.md` §3: tabla de segmentos en las líneas 97-103 y transiciones
  en las líneas 107-116. El issue pide usarlo como supuesto; manda la Spec. La copia del diseño en la rama trae solo D1 a
  D8 (§0, líneas 20-29). D9 y D10 se toman de las Respuestas.
- Código medido (FA-48):
  - `src/lib/correos/segmentos.ts` no existe (Glob `src/lib/correos/*`: solo `secuencia-escritura.ts` y su prueba).
  - `citas` tiene `estado` (`agendada` · `cancelada` · `hecha`), `inicio`, `oferta` y `reservada_en`
    (`supabase/migrations/20261214120000_embudo_escritura.sql:24-35`). Hoy nadie escribe `hecha` (Grep en `src/`).
  - Un lead es una fila por email y «la oferta más reciente manda» (`20261214120000_embudo_escritura.sql:4`;
    `src/lib/supabase.ts:50`).
  - La ventana de RN-09 la exportan `ENTRADA_HASTA_MS` y `ENTRADA_DESDE_MS` (`secuencia-escritura.ts:43-44`). RF-61
    borra `src/lib/email/secuencia.ts`, que hoy repite esas mismas constantes. `TOTAL_CORREOS_S1 = 7` está en
    `src/content/email-s1.ts:12`.

## 3. Alcance
**SÍ**
- `segmentoDe(lead, ahora)` en `src/lib/correos/segmentos.ts`. Es una función pura que devuelve **un** valor: `"s1"`,
  `"s2"`, `"s3"`, `"s4"`, `"ninguna"` o `null` («no se toca»).
  - Si `correo_secuencia = 'se'`, decide la excepción de SE de RF-62 y esta lista no se mira.
  - En otro caso gana la primera regla de esta lista que calza:
    1. `oferta` distinta de `diagnostico` → `null`. También vale para quien ya volvió de SE a `s3`.
    2. `consentimiento_marketing` distinto de `true` → `"ninguna"`.
    3. `correo_estado` en `baja`, `rebote`, `queja` o `convertido` → `null` (nadie revive · RN-19, RN-14).
    4. En `s2` con `correo_estado = terminado` (terminó S2): con una cita `agendada` futura → `"s2"` (reagendó); sin
       ella → `"s3"`.
    5. En `s3`: con una cita `agendada` futura → `"s2"`; sin ella → `"s3"`. Una cita vieja no lo saca de S3.
    6. Alguna cita `agendada` o `hecha` → `"s2"`.
    7. `calificacion = no_es_para_ti` → `"s4"`.
    8. `calificacion = no_es_momento` → `"s3"`.
    9. `calificacion` distinta de `califica` → `null`.
    10. En `s1` con `correo_estado = terminado` → `"s3"`.
    11. Canceló y venía de S1 o S2 → `"s1"` si le quedan correos de S1; si no, `"s3"`.
    12. En `s1` con `correo_estado = activo` → `"s1"`.
    13. `correo_estado` nulo y creado hace menos de 2 horas → `null` (todavía no entra a S1 · RN-09).
    14. `correo_estado` nulo y creado entre 2 horas y 7 días antes de `ahora`, ambos bordes incluidos → `"s1"` (RN-09).
    15. Lo demás → `"s3"`. Es quien califica y no tiene cita ni S1 por delante (D9).

  Definiciones que usa la lista:
  - **Cita `agendada` futura:** estado `agendada` con `inicio` nulo o posterior a `ahora`.
  - **En `sX`:** `correo_secuencia = 'sX'`.
  - **Canceló:** tiene al menos una cita `cancelada` y ninguna `agendada` ni `hecha`.
  - **Venía de S1 o S2:** `correo_secuencia` es `s1` o `s2`.
  - **Le quedan correos de S1:** se cumple una de estas dos condiciones:
    - `correo_estado = agendo`, `correo_agendo_desde = 's1-e<correo_paso>'` y `correo_paso` entre 1 y
      `TOTAL_CORREOS_S1 − 1`;
    - `correo_estado` nulo y el lead creado hace 7 días o menos.
- `transicionSegmento(lead, ahora)`: función pura que devuelve **solo los campos que cambian** respecto del lead. Si no
  cambia nada, o si `segmentoDe` es `null`, devuelve `null`. Solo puede devolver `correo_secuencia`, `correo_estado` y
  `correo_agendo_desde`:
  - a `"ninguna"`: `correo_secuencia = 'ninguna'`, y `correo_estado = 'baja'` si estaba `activo` (RN-14).
  - a `"s2"`:
    - `correo_secuencia = 's2'`;
    - `correo_estado = 'agendo'` si el estado no es nulo ni `agendo`;
    - si venía de `s1` con `correo_paso` ≥ 1: `correo_agendo_desde = 's1-e<correo_paso>'` (RN-14).
  - a `"s1"`: `correo_secuencia = 's1'`, y `correo_estado = 'activo'` si estaba `agendo`. Retoma en el mismo paso:
    `correo_paso` no cambia.
  - a `"s3"` o `"s4"`: solo `correo_secuencia`. Incluye la vuelta de SE a `s3` de RF-62 (su C6 c).
- `pasadaSegmentos` (de RF-62) guarda **todo** lo que devuelve `transicionSegmento` en un solo `PATCH` por lead, no solo
  `correo_secuencia` (`01-spec-RF-62.md` S8).
- Ni la pasada de segmentos ni la importación de RF-61 pueden quitarle a alguien su paso de S1: mientras la salida
  `importar_estado_s1` exista sin estar `hecha`, `pasadaSegmentos` no escribe en `leads` (`01-spec-RF-62.md` C13). Esta
  spec lo prueba con un lead que la regla 15 movería a `s3` (C19).
- Las funciones nuevas reciben el reloj (`ahora`) y no hacen ninguna llamada de red. La ventana se importa de las
  constantes exportadas (`ENTRADA_HASTA_MS` y `ENTRADA_DESDE_MS`, de donde las deje RF-61) y el total, de
  `TOTAL_CORREOS_S1`, sin repetir los números.

**NO**
- La excepción de SE en `segmentoDe` (cuándo SE terminó, quién vuelve a `s3`, quién queda en `ninguna` al volver) y la
  entrada a SE desde `s3`, `s4` o `ninguna` en `siguienteCorreoSe`: son de RF-62 (`01-spec-RF-62.md` §3, C6 y C7, mismo
  bloque). Esta spec no toca `src/lib/correos/secuencia-escritura.ts`.
- La lectura de `pasadaSegmentos`, su orden en la pasada de la cola, sus logs y el camino sin migración (RF-62, C8 a
  C18), y los triggers de `lead_eventos` y `leads_crm_cambio` (RF-62 C11 y C12; RF-61).
- Mandar correos de S1 y decidir qué correo de S1 toca (RF-61, bloque 1 de esta tanda). La frecuencia de 2 días es
  RN-25 (bloque 3).
- Los correos de S2, la marca de asistencia y el paso de S2 a S3 a los 15 días sin respuesta (→ #152 · Spec §2.7
  RF-63, RF-64, RN-26). #152 aún no tiene spec; su issue pide «Requisitos: RF-63, RF-64, RN-26», copiado en
  `docs/campana-marketing/02-plan-construccion-tandas.md:157`. Esta spec solo lee el `correo_estado = terminado` que
  deje S2.
- Los correos de S3 y S4, la pausa de los 90 días, el boletín y su formulario, y la baja definitiva con rebote o queja
  (→ #153 · Spec §2.7 RF-65, RF-66, RN-27). #153 aún no tiene spec; su issue pide «Requisitos: RF-65, RF-66, RN-27»
  (`02-plan-construccion-tandas.md:175`).
- Marcar una cita como `hecha`. Nadie lo escribe hoy y RN-24 no lo pide.
- Tocar `src/lib/calificacion.ts`, una migración o un texto de `src/content/`.
- Escribir `correo_agendo_desde` al agendar desde `s3` o `s4` (§8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/segmentos.ts` | crear | la lista de precedencia de `segmentoDe` (después de la excepción de SE de RF-62) y `transicionSegmento`; `pasadaSegmentos` (RF-62) guarda lo que devuelve `transicionSegmento` |
| `src/lib/correos/segmentos.test.ts` | crear | pruebas «RN-24 · C1» a «RN-24 · C19» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/151/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Lead base de todos los casos, salvo que el Dado diga otra cosa (el mismo `ahora` de
`01-spec-RF-62.md`):
- id `22222222-2222-4222-8222-222222222222`, email `prueba@example.com`, nombre `Cliente Prueba`;
- `oferta = "diagnostico"`, `calificacion = "califica"` y `consentimiento_marketing = true`;
- sin citas y sin `lead_eventos`;
- `correo_secuencia`, `correo_estado`, `correo_paso`, `correo_agendo_desde` y `etapa_venta` nulos;
- `creado_en` = `ahora` − 1 día, con `ahora = 2027-01-05T15:00:00.000Z`.

**Consentimiento y otra oferta**
- **C1** · Dado el lead base con `consentimiento_marketing = false`, una cita `agendada`, `correo_secuencia = 's1'` y
  `correo_estado = activo` · Cuando se llaman `segmentoDe(lead, ahora)` y `transicionSegmento(lead, ahora)` · Entonces:
  - devuelven `"ninguna"` y `{ correo_secuencia: "ninguna", correo_estado: "baja" }`;
  - con `consentimiento_marketing = null` y `correo_estado = agendo`, devuelven `"ninguna"` y
    `{ correo_secuencia: "ninguna" }`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C1 · sin consentimiento queda en ninguna y gana a la cita y a S1»
- **C2** · Dado el lead base con `oferta = escritura`, en tres casos:
  - (a) `correo_secuencia = 'se'` y `correo_estado = activo`;
  - (b) sin secuencia ni estado;
  - (c) `correo_secuencia = 's3'`, estado nulo y `lead_eventos = [{ correo_secuencia: "s3" }]`.

  · Cuando se llaman las dos funciones · Entonces las dos devuelven `null` en los tres casos. La persona sale del
  Diagnóstico mientras SE dura, y quien espera a SE no se mueve.
  · **Respuesta:** issue.md §Respuestas RF-62 · P2
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C2 · la oferta escritura no se toca mientras dura SE»

**S1 y la entrada por RN-09**
- **C3** · Dado el lead base · Cuando se llama `segmentoDe` con `creado_en` = hace 3 días, hace 2 horas y hace 1 hora
  · Entonces:
  - devuelve `"s1"`, `"s1"` y `null`;
  - `transicionSegmento` del primero devuelve exactamente `{ correo_secuencia: "s1" }`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C3 · s1 quien cumple RN-09»
- **C4** · Dado el lead base con `creado_en` = hace 8 días y, en un segundo caso, hace 60 días · Cuando se llaman las dos
  funciones · Entonces devuelven `"s3"` y exactamente `{ correo_secuencia: "s3" }` en los dos casos.
  · **Respuesta:** issue.md §Respuestas RN-24 · P1
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C4 · fuera de la ventana de RN-09 y sin cita va a s3»
- **C5** · Dado el lead base con `correo_secuencia = 's1'`, `correo_estado = activo`, `correo_paso = 3` y `creado_en` =
  hace 20 días · Cuando se llaman las dos funciones · Entonces devuelven `"s1"` y `null`.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C5 · quien va en S1 sigue en S1 fuera de la ventana»

**S2: agendar**
- **C6** · Dado el lead base con `correo_secuencia = 's1'`, `correo_estado = activo`, `correo_paso = 3` y una cita
  `agendada` con `inicio` = mañana · Cuando se llaman las dos funciones · Entonces:
  - `segmentoDe` devuelve `"s2"`;
  - `transicionSegmento` devuelve exactamente
    `{ correo_secuencia: "s2", correo_estado: "agendo", correo_agendo_desde: "s1-e3" }`;
  - con `correo_estado = agendo` y `correo_agendo_desde = "s1-e3"` ya escritos (el motor de S1 pasó antes),
    `transicionSegmento` devuelve exactamente `{ correo_secuencia: "s2" }`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C6 · quien agenda pasa a s2 y sale de S1 con agendo_desde»
- **C7** · Dado el lead base con `creado_en` = hace 1 hora y una cita `hecha` · Cuando se llaman las dos funciones ·
  Entonces devuelven `"s2"` y exactamente `{ correo_secuencia: "s2" }`.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C7 · una cita hecha también es s2»
- **C8** · Dado el lead base con una cita `agendada`, en tres casos:
  - `calificacion = no_es_para_ti`;
  - `calificacion = no_es_momento`;
  - `califica`, con `correo_secuencia = 's1'`, `correo_estado = terminado` y `correo_paso = 7`.

  · Cuando se llama `segmentoDe` · Entonces:
  - los tres devuelven `"s2"`, un solo `string` y nunca un arreglo;
  - el tercero, con `transicionSegmento`, devuelve
    `{ correo_secuencia: "s2", correo_estado: "agendo", correo_agendo_desde: "s1-e7" }`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C8 · la cita gana sobre la calificación: nunca dos segmentos»

**S3 y S4**
- **C9** · Dado el lead base sin citas y, en un segundo caso, solo con citas `cancelada` · Cuando se llama `segmentoDe`
  con `calificacion = no_es_para_ti` y con `calificacion = no_es_momento` · Entonces:
  - devuelve `"s4"` y `"s3"`;
  - `transicionSegmento` devuelve `{ correo_secuencia: "s4" }` y `{ correo_secuencia: "s3" }`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C9 · s4 no es para ti y s3 todavía no es el momento»
- **C10** · Dado el lead base con `correo_secuencia = 's1'`, `correo_estado = terminado`, `correo_paso = 7`, sin citas y
  `creado_en` = hace 30 días · Cuando se llaman las dos funciones · Entonces devuelven `"s3"` y exactamente
  `{ correo_secuencia: "s3" }`.
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C10 · terminó S1 sin agendar pasa a s3»
- **C11** · Dado el lead base con `correo_secuencia = 's2'`, `correo_estado = terminado` y una cita `agendada` con
  `inicio` = hace 20 días · Cuando se llama `segmentoDe` · Entonces:
  - devuelve `"s3"`;
  - si además tiene otra cita `agendada` con `inicio` = en 2 días, devuelve `"s2"`, y `transicionSegmento` devuelve
    exactamente `{ correo_estado: "agendo" }`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C11 · terminó S2 pasa a s3 y reagendar lo devuelve a s2»
- **C12** · Dado el lead base con `calificacion = no_es_momento`, `correo_secuencia = 's3'` y `correo_estado = pausado`
  · Cuando se llama `segmentoDe` en tres casos:
  - (a) con una cita `agendada` con `inicio` = hace 30 días;
  - (b) con una cita `agendada` con `inicio` = en 3 días;
  - (c) con una cita `agendada` con `inicio` nulo.

  · Entonces:
  - devuelve `"s3"`, `"s2"` y `"s2"`;
  - para (b), `transicionSegmento` devuelve exactamente `{ correo_secuencia: "s2", correo_estado: "agendo" }`.

  · **Respuesta:** issue.md §Respuestas RN-24 · P2
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C12 · desde s3 solo una cita futura lleva a s2»

**Cancelar**
- **C13** · Dado el lead base con `creado_en` = hace 20 días, `correo_estado = agendo`, `correo_paso = 3`,
  `correo_agendo_desde = 's1-e3'`, una sola cita `cancelada` y `correo_secuencia = 's2'` (en un segundo caso, `'s1'`)
  · Cuando se llaman las dos funciones · Entonces:
  - `segmentoDe` devuelve `"s1"`;
  - `transicionSegmento` devuelve `{ correo_secuencia: "s1", correo_estado: "activo" }`, y en el segundo caso solo
    `{ correo_estado: "activo" }`;
  - `correo_paso` no aparece en el resultado.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C13 · cancela y le quedan correos: vuelve a s1 en su paso»
- **C14** · Dado el lead base con `correo_secuencia = 's2'` y una sola cita `cancelada`, en tres casos:
  - (a) `correo_estado = agendo`, `correo_paso = 7` y `correo_agendo_desde = 's1-e7'`;
  - (b) estado y paso nulos, creado hace 10 días;
  - (c) igual que (b), pero creado hace 3 días.

  · Cuando se llama `segmentoDe` · Entonces:
  - devuelve `"s3"`, `"s3"` y `"s1"`;
  - para (c), `transicionSegmento` devuelve exactamente `{ correo_secuencia: "s1" }`.

  · **Respuesta:** issue.md §Respuestas RN-24 · P3
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C14 · cancela sin correos de S1 pendientes pasa a s3»

**Nadie revive y nadie queda olvidado**
- **C15** · Dado el lead base con `correo_secuencia = 's1'` y una cita `agendada` (consentimiento `true`), con
  `correo_estado` en `rebote`, `baja`, `queja` y `convertido` · Cuando se llaman las dos funciones con el `fetch` global
  espiado · Entonces:
  - los cuatro devuelven `null` y `null`;
  - `fetch` no se llamó ninguna vez.

  · **Respuesta:** issue.md §Respuestas RN-24 · P4
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C15 · nadie revive y la regla no usa la red»
- **C16** · Dado el lead base con `correo_secuencia = 's1'`, `correo_estado = agendo`, `correo_paso = 4`,
  `correo_agendo_desde = 's1-e4'`, **ninguna** cita y `creado_en` = hace 40 días (agendó antes de que existiera `citas`)
  · Cuando se llaman las dos funciones · Entonces devuelven `"s3"` y exactamente `{ correo_secuencia: "s3" }`.
  · **Respuesta:** issue.md §Respuestas RN-24 · P1 (D9)
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C16 · con consentimiento y sin nada por delante va a s3»

**Después de volver de SE (D10)**
- **C17** · Dado el lead base con `oferta = escritura`, `correo_secuencia = 's3'`, `correo_estado = terminado`,
  `correo_paso = 3` y `lead_eventos = [{ correo_secuencia: "s3" }, { correo_secuencia: "se" }, { correo_secuencia: "s3" }]`
  (ya volvió de SE por la excepción de RF-62) · Cuando se llaman las dos funciones · Entonces:
  - devuelven `null` y `null`;
  - también devuelven `null` y `null` con `consentimiento_marketing = false`, y con una cita `agendada` con `inicio` =
    en 2 días;
  - con `oferta = diagnostico` (pidió de nuevo el Diagnóstico) y sin citas, devuelven `"s3"` y `null`.

  · **Respuesta:** issue.md §Respuestas RF-62 · P2
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C17 · la lista de RN-24 no deshace la vuelta de SE a s3»

**Lo que la pasada de RF-62 guarda**
- **C18** · Dado un `fetch` simulado con estas respuestas:
  - la comprobación de la salida `importar_estado_s1` devuelve `[{"estado":"hecha"}]`;
  - la lectura de `leads` devuelve dos leads:
    - L1, el lead de C6 (`s1`, `activo`, `correo_paso = 3`, cita `agendada` mañana);
    - L2 (id `33333333-3333-4333-8333-333333333333`), `oferta = escritura`, `correo_secuencia = 'se'`,
      `correo_estado = terminado`, `correo_paso = 3`, `etapa_venta = 'calificado'` y
      `lead_eventos = [{ correo_secuencia: "s3" }]` (el caso de `01-spec-RF-62.md` C6 c).

  · Cuando corre `pasadaSegmentos({ supabase, fetchImpl, sleep, ahora, logger })` · Entonces:
  - hubo un `PATCH` a `/rest/v1/leads?id=eq.22222222-2222-4222-8222-222222222222` con el cuerpo JSON exactamente
    `{"correo_secuencia":"s2","correo_estado":"agendo","correo_agendo_desde":"s1-e3"}`;
  - hubo un `PATCH` a `/rest/v1/leads?id=eq.33333333-3333-4333-8333-333333333333` con el cuerpo exactamente
    `{"correo_secuencia":"s3"}`;
  - la URL del `GET` a `/rest/v1/leads` contiene `citas(` con `inicio` dentro de su selección;
  - ninguna URL contiene `prueba@example.com`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C18 · la pasada guarda la transición completa»
- **C19** · Dado el `fetch` de C18, pero con L1 cambiado por el lead base con `creado_en` = hace 20 días (la regla 15 lo
  pasaría a `s3`) y la comprobación de `importar_estado_s1` devolviendo `[{"estado":"pendiente"}]` (en un segundo caso,
  `[{"estado":"fallida"}]`) · Cuando corre `pasadaSegmentos` · Entonces:
  - la promesa se resuelve sin lanzar;
  - no hay ningún `PATCH` a `/rest/v1/leads`;
  - `logger.log` recibe un JSON con `"evento":"segmentos_esperando_importacion"`;
  - ningún log contiene `prueba@example.com` ni `Cliente Prueba`.

  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C19 · nadie pierde su paso: el segmento espera la importación»

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - Las dos funciones son puras.
  - Lo que se escribe en `leads` lo hace la pasada de RF-62 en la base de producción, en cuanto el código llegue a
    `main`.
  - Con D9 (regla 15), la primera pasada pasa a `s3` a todos los leads `califica` con consentimiento que hoy no tienen
    nada por delante. Eso puede ser cientos de `PATCH`, y cada uno encola una salida `crm` (trigger de RF-61 y RF-62).
    No tiene vuelta atrás salvo a mano.
  - El peor caso es poner `s3` a quien va a mitad de S1 antes de la importación. La importación solo copia a filas con
    `correo_secuencia` y `correo_estado` nulos (RF-61 · C3), así que esa persona perdería su paso. C19 (y
    `01-spec-RF-62.md` C13) lo impiden.
  - Además, Sergio aplica la migración antes de mezclar a `main` (Respuesta INT-1 · P1, `issue.md:34`; RO-02).
- **Riesgo de producto:** decide quién recibe correos de marketing. La lista no toca a nadie con `oferta = escritura` ni
  a nadie en SE (C2, C17): SE, que está en producción, sigue igual por este lado.
- **Nivel esperado:**
  - El script da `bajo` para estos dos archivos: `src/lib/correos/**` no está en `riesgo.reglas_proyecto`.
  - El revisor-riesgo debería subirlo a `medio`, porque cambia lo que la cola encola (skill
    `plataforma-automatizacion`: lo que un trigger de `leads` encola).
  - El bloque 2 sale `alto` por `supabase/migrations/**` (RF-62 y RF-61), y la tanda completa también.
- **Coordinación dentro del bloque 2:** `segmentos.ts` es de RF-62 y de RN-24. Esta versión reemplaza a la anterior, que
  chocaba con RF-62 (`01-spec-INT-1.md` §7 P1). Ahora:
  - «viene del Diagnóstico» y «SE terminó» son los de RF-62 (S4 y S5); esta spec ya no define «historial del
    Diagnóstico» por `lead_eventos.oferta`;
  - sin consentimiento y en SE terminada, decide RF-62 (C6 h e i); la regla 2 de aquí solo vale fuera de SE;
  - la entrada a SE es la de RF-62 (C7): `correo_estado` nulo y ventana desde `leads.creado_en`; esta spec ya no la
    cuenta desde la entrada a la oferta;
  - la regla «SE no terminó → `null`» vive solo en la excepción de RF-62.
- **S1** · «Venía de S1 o S2» (regla 11) se lee como `correo_secuencia` `s1` o `s2`. RF-61 importa el estado de S1 con
  `correo_secuencia = 's1'`. Fuente: Spec RF-61; diseño §3, línea 112.
- **S2** · Un lead de S1 en `agendo` y **sin** filas en `citas` va a `s3` (C16). Agendó antes de RF-47, ya tuvo su
  reunión y hoy no recibe nada. Es el mismo caso de la Respuesta RN-24 · P1 (D9: «dieron el consentimiento y hoy no
  reciben nada»), y el diseño §3 manda a S3 a quien terminó S2 (línea 101).
- **S3** · Mientras alguien está en `s2` y antes del fin de su cita, `correo_paso` y `correo_agendo_desde` conservan lo
  que dejó S1, porque S2 no manda nada en esa ventana (RN-26). Si #152 reusa `correo_paso` para contar S2, tiene que
  conservar esta lectura de «le quedan correos». Fuente: Spec RN-26; diseño §3, línea 112 («retoma en el paso donde
  estaba»).
- **S4** · «Terminó S2» se lee como `correo_secuencia = 's2'` y `correo_estado = 'terminado'`, igual que S1 y SE
  (`src/lib/correos/secuencia-escritura.ts:231`). Fuente: Spec RF-64.
- **S5** · Entrar a `s2` deja `correo_estado = agendo` aunque venga de `terminado` o de `pausado`. Así la regla 4 no
  saca a la persona apenas llega, y «reagenda → vuelve a S2 desde cero» (diseño §3, línea 100). Fuente: RN-14 y diseño
  §3.
- **S6** · El motor de S1 (RF-61) toma como entrada a S1 a quien tiene `correo_secuencia = 's1'` y `correo_estado`
  nulo dentro de la ventana de RN-09 (C3 y C14 c). Lo prueba el bloque de integración.
- **S7** · La pasada guarda lo que devuelve `transicionSegmento`, no solo `correo_secuencia` (C18). Si guardara solo el
  segmento, quien agenda desde S1 quedaría `s2` con `correo_estado = activo` y el motor de S1 le seguiría mandando
  correos. Fuente: RN-14 («quien agenda sale con `agendo`»); `01-spec-RF-62.md` S8 cita este supuesto.
- **S8** · Quien volvió de SE a `s3` conserva `oferta = escritura`, y la regla 1 lo deja quieto (C17). Recibirá lo que
  #153 mande a `s3` según cómo lea a esos leads (P1). Fuente: Respuesta RF-62 · P2 («al terminar SE vuelve a `s3`»).

## 7. Preguntas abiertas
- P1 · Una persona de `s3` o `s4` que pide la oferta `escritura` y no califica allí, o que no alcanza a entrar a SE en
  su ventana, queda con `oferta = escritura` y conserva `s3` o `s4` (C2 c). Lo mismo quien volvió de SE a `s3` (C17).
  ¿Debe seguir recibiendo S3 o el boletín cuando exista #153? Supuesto: sí, porque su segmento no cambia. ·
  **Bloquea:** no · **Se resuelve con:** Spec RN-24, RF-65 y RF-66; #153.
- P2 · Quien llegó a `s3` después de S2 tiene una cita del Diagnóstico que quedó `agendada` (nadie escribe `hecha`), y
  RF-53 no deja entrar a SE a quien tiene una cita `agendada` o `hecha`. Así, esa persona no entra a SE aunque pida la
  oferta. Supuesto: la regla de citas de RF-53 queda igual (`01-spec-RF-62.md` §3: «todas las demás condiciones de
  RF-53 siguen iguales»). · **Bloquea:** no · **Se resuelve con:** Spec RF-53 y Respuesta RF-62 · P2.
- La pregunta de la versión anterior sobre desde cuándo contar la ventana de 7 días de SE para quien viene de `s3` o
  `s4` es la misma que `01-spec-RF-62.md` P1, con su supuesto (desde `leads.creado_en`). No se repite aquí.

## 8. Fuera de la Spec
- La excepción a RN-19 de la Respuesta RF-62 · P2 (D10) y la regla 15 (D9) no están todavía en el texto de la Spec (RN-24
  y RN-19), ni en la copia del diseño §0 de esta rama. La Spec la actualiza una sesión local al cerrar la tanda
  (Respuesta INT-1 · P2, `issue.md:35`). Aquí no se toca `docs/_md/`.
- `correo_agendo_desde` al agendar desde `s3` o `s4`. El diseño (§3, línea 109, «cualquiera → s2») pide guardar el
  último correo recibido, pero RN-24 solo lo pide al salir de S1 (RN-14), y los códigos de S3 y S4 aún no existen
  (RF-65, RF-66). Aquí no se escribe.
- El paso de `s2` a `s3` a los 15 días sin respuesta de asistencia (diseño §3, líneas 118-120) es de S2 (#152).
