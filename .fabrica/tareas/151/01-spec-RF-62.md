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
