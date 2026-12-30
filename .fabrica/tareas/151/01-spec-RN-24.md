# Spec · tarea 151 · RN-24 · un solo segmento por persona y sus transiciones

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #151 (tanda, bloque 2 «segmentos y transiciones», junto con RF-62)

## 1. Objetivo
La app decide, con una regla pura y sin red, en qué segmento de correo de marketing está cada lead de la oferta
`diagnostico` (`s1`, `s2`, `s3`, `s4` o `ninguna`), uno solo a la vez, y qué cambia en `leads.correo_*` cuando pasa de
uno a otro (agenda, cancela, termina S1 o S2). Así S2, S3 y S4 tienen sobre qué correr y nadie recibe dos secuencias.

## 2. Contexto (fuentes)
- Spec §2.7 · **RN-24** (el requisito; Verifica: `src/lib/correos/segmentos.test.ts` «RN-24»). Sin ⚠ en el mapa.
- Spec §2.6 · RN-09 (quién entra a S1: `califica`, consentimiento, sin cita `agendada`, sin estado, creado entre 2 horas
  y 7 días antes) · RN-14 (quien agenda sale con `agendo` y el último correo en `correo_agendo_desde`; quien retira el
  consentimiento queda `baja`).
- Spec §6.6 · RN-19 (un lead en una sola secuencia; nadie revive), que RN-24 extiende a `diagnostico`.
- Spec §2.7 · RF-62 (misma tanda, mismo bloque): calcula y **guarda** el segmento, `lead_eventos` y copia al CRM.
- Spec §2.7 · RF-64 (S2 «al terminar, pasa a S3») y RF-66 (el alta del boletín guarda `calificacion = no_es_para_ti`).
- Diseño `docs/campana-marketing/01-diseno-construccion.md` §3 (tabla de segmentos, líneas 97-103; transiciones,
  líneas 107-116): el issue pide usarlo como supuesto; manda la Spec.
- Código medido (FA-48): `src/lib/correos/segmentos.ts` no existe; `citas` tiene `estado` (`agendada` · `cancelada` ·
  `hecha`), `inicio` y `reservada_en` (`supabase/migrations/20261214120000_embudo_escritura.sql:24-35`); hoy nadie
  escribe `hecha` en una cita (Grep en `src/`); la ventana de RN-09 ya existe en `src/lib/email/secuencia.ts:21-22`
  (`ENTRADA_DESDE_MS`, `ENTRADA_HASTA_MS`), el código `s1-e<n>` en `src/lib/email/secuencia.ts:66` (`codigoCorreo`) y
  `TOTAL_CORREOS_S1 = 7` en `src/content/email-s1.ts:12`.

## 3. Alcance
**SÍ**
- `segmentoDe(lead, ahora)` en `src/lib/correos/segmentos.ts`: función pura que devuelve **un** valor, `"s1"`, `"s2"`,
  `"s3"`, `"s4"`, `"ninguna"` o `null` (sin segmento: no se toca), con este orden de precedencia (el primero que calza gana):
  1. `oferta` distinta de `diagnostico` → `null` (la oferta `escritura` sigue con SE, RF-53).
  2. `consentimiento_marketing` distinto de `true` → `"ninguna"`.
  3. `correo_estado` en `baja`, `rebote`, `queja` o `convertido` → `null` (nadie revive, RN-19 · RN-14).
  4. En `s2` con `correo_estado = terminado` (terminó S2): una cita `agendada` futura → `"s2"` (reagendó); si no → `"s3"`.
  5. En `s3`: una cita `agendada` futura → `"s2"`; si no → `"s3"` (una cita vieja no la saca de S3).
  6. Alguna cita `agendada` o `hecha` → `"s2"`.
  7. `calificacion = no_es_para_ti` → `"s4"`.
  8. `calificacion = no_es_momento` → `"s3"`.
  9. `calificacion` distinta de `califica` → `null`.
  10. En `s1` con `correo_estado = terminado` → `"s3"`.
  11. Canceló: al menos una cita `cancelada` (ninguna `agendada` ni `hecha`) y venía de S1 o S2 → `"s1"` si le quedan
      correos de S1, si no → `"s3"`. «Le quedan correos» = (`correo_estado = agendo`, `correo_agendo_desde` igual a
      `s1-e<correo_paso>` y `correo_paso` entre 1 y 6) o (`correo_estado` nulo y la ventana de RN-09 sigue abierta).
  12. En `s1` con `correo_estado = activo` → `"s1"`.
  13. RN-09: `correo_estado` nulo, sin cita `agendada`, creado entre 2 horas y 7 días antes de `ahora` → `"s1"`.
  14. Si nada calza → `null`.
  «Cita `agendada` futura» = estado `agendada` con `inicio` nulo o posterior a `ahora`. «En `sX`» = `correo_secuencia = 'sX'`.
- `transicionSegmento(lead, ahora)`: función pura que devuelve los campos de `leads` que cambian, o `null` si no cambia
  nada. Nunca devuelve otra columna que `correo_secuencia`, `correo_estado` y `correo_agendo_desde`:
  - a `"ninguna"`: `correo_secuencia = 'ninguna'` y, si estaba `activo`, `correo_estado = 'baja'` (RN-14);
  - a `"s2"`: `correo_secuencia = 's2'`; si `correo_estado` no es nulo ni `agendo`, `correo_estado = 'agendo'`; si venía
    de `s1` con `correo_paso` ≥ 1, `correo_agendo_desde = 's1-e<correo_paso>'` (RN-14);
  - a `"s1"`: `correo_secuencia = 's1'` y, si estaba `agendo`, `correo_estado = 'activo'` (retoma en el mismo paso,
    `correo_paso` no cambia);
  - a `"s3"` o `"s4"`: solo `correo_secuencia`;
  - `null` cuando el segmento es `null` o cuando ningún campo cambiaría.
- Las dos funciones reciben el reloj (`ahora`) y no hacen ninguna llamada de red.

**NO**
- Guardar el segmento en Supabase, la fila de `lead_eventos`, encolar la copia al CRM y correrlo en la pasada de la cola
  (RF-62 de esta misma tanda y bloque: `01-spec-RF-62.md`).
- Mandar correos de S1 o decidir qué correo de S1 toca (RF-61, bloque 1); la frecuencia de 2 días (RN-25, bloque 3).
- Los correos de S2, la marca de asistencia y el paso de S2 a S3 a los 15 días sin respuesta (RF-63, RF-64, RN-26 ·
  Spec §2.7; tanda B del plan `docs/campana-marketing/02-plan-construccion-tandas.md:94-99`, sin issue todavía: no son
  requisitos de este issue, `issue.md:14`). Esta spec solo lee el `correo_estado = terminado` que S2 deje.
- Los correos de S3, la pausa de los 90 días, S4, el boletín y su formulario del pie del sitio, y la baja definitiva
  (RF-65, RF-66, RN-27 · Spec §2.7; tanda C del plan, líneas 104-109, sin issue; fuera de `issue.md:14`).
- Marcar una cita como `hecha` (nadie lo escribe hoy; no lo pide RN-24).
- Tocar `src/lib/correos/secuencia-escritura.ts` (SE), `src/lib/email/secuencia.ts`, `src/lib/calificacion.ts`, una
  migración o un texto de `src/content/`. Se importan las constantes que ya existen (ventana de RN-09, `codigoCorreo`,
  `TOTAL_CORREOS_S1`) sin repetir sus números.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/segmentos.ts` | crear | `segmentoDe`, `transicionSegmento` y el tipo de la fila que leen (compartido con RF-62) |
| `src/lib/correos/segmentos.test.ts` | crear | pruebas «RN-24 · C1» a «RN-24 · C14» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/151/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (en todos, `ahora = 2027-01-06T15:00:00.000Z`, `oferta = "diagnostico"`, `consentimiento_marketing =
true`, email `prueba@ejemplo.cl`, salvo que el Dado diga otra cosa):
- **C1** · Dado un lead con `calificacion = califica`, `consentimiento_marketing = false`, una cita `agendada` y
  `correo_secuencia = 's1'`, `correo_estado = activo` · Cuando se llama `segmentoDe(lead, ahora)` y
  `transicionSegmento(lead, ahora)` · Entonces devuelve `"ninguna"` y `{ correo_secuencia: "ninguna", correo_estado:
  "baja" }`; con `consentimiento_marketing = null` y `correo_estado = agendo` devuelve `"ninguna"` y
  `{ correo_secuencia: "ninguna" }` (sin `correo_estado`)
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C1 · sin consentimiento queda en ninguna y gana a todo»
- **C2** · Dado un lead con `oferta = escritura`, `calificacion = califica`, sin citas, `correo_secuencia = 'se'` ·
  Cuando se llaman las dos funciones · Entonces `segmentoDe` devuelve `null` y `transicionSegmento` devuelve `null`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C2 · la oferta escritura no se toca»
- **C3** · Dado un lead `califica`, sin citas, `correo_secuencia` y `correo_estado` nulos · Cuando se llama `segmentoDe`
  con `creado_en` = hace 3 días, hace 1 hora y hace 8 días · Entonces devuelve `"s1"`, `null` y `null`; y
  `transicionSegmento` del primero devuelve exactamente `{ correo_secuencia: "s1" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C3 · s1 quien cumple RN-09»
- **C4** · Dado un lead `califica` con `correo_secuencia = 's1'`, `correo_estado = activo`, `correo_paso = 3`,
  creado hace 20 días, sin citas · Cuando se llaman las dos funciones · Entonces devuelve `"s1"` y `null`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C4 · quien va en S1 sigue en S1 fuera de la ventana»
- **C5** · Dado un lead `califica` con `correo_secuencia = 's1'`, `correo_estado = activo`, `correo_paso = 3` y una
  cita `agendada` (`inicio` = mañana) · Cuando se llama `transicionSegmento` · Entonces devuelve exactamente
  `{ correo_secuencia: "s2", correo_estado: "agendo", correo_agendo_desde: "s1-e3" }`, y `segmentoDe` devuelve `"s2"`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C5 · quien agenda pasa a s2 y sale de S1 con agendo_desde»
- **C6** · Dado un lead `califica` con `correo_estado` y `correo_paso` nulos, creado hace 1 hora, con una cita `hecha` ·
  Cuando se llaman las dos funciones · Entonces devuelve `"s2"` y exactamente `{ correo_secuencia: "s2" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C6 · una cita hecha también es s2»
- **C7** · Dado un lead con una cita `agendada` y, en tres casos, `calificacion` = `no_es_para_ti`, `no_es_momento` y
  `califica` con `correo_secuencia = 's1'`, `correo_estado = terminado`, `correo_paso = 7` · Cuando se llama `segmentoDe`
  · Entonces los tres devuelven `"s2"` (un solo valor, nunca una lista); el tercero, con `transicionSegmento`, devuelve
  `{ correo_secuencia: "s2", correo_estado: "agendo", correo_agendo_desde: "s1-e7" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C7 · la cita gana sobre la calificación: nunca dos segmentos»
- **C8** · Dado un lead sin citas, o solo con citas `cancelada` · Cuando se llama `segmentoDe` con `calificacion =
  no_es_para_ti` y con `calificacion = no_es_momento` · Entonces devuelve `"s4"` y `"s3"`; `transicionSegmento` de cada
  uno, con `correo_secuencia` nula, devuelve `{ correo_secuencia: "s4" }` y `{ correo_secuencia: "s3" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C8 · s4 no es para ti y s3 todavía no es el momento»
- **C9** · Dado un lead `califica` con `correo_secuencia = 's1'`, `correo_estado = terminado`, `correo_paso = 7`, sin
  citas · Cuando se llaman las dos funciones · Entonces devuelve `"s3"` y exactamente `{ correo_secuencia: "s3" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C9 · terminó S1 sin agendar pasa a s3»
- **C10** · Dado un lead `califica` con `correo_secuencia = 's2'`, `correo_estado = terminado` y una cita `agendada` con
  `inicio` = hace 20 días · Cuando se llama `segmentoDe` · Entonces devuelve `"s3"`; si además tiene otra cita `agendada`
  con `inicio` = en 2 días, devuelve `"s2"` y `transicionSegmento` devuelve exactamente `{ correo_estado: "agendo" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C10 · terminó S2 pasa a s3 y reagendar lo devuelve a s2»
- **C11** · Dado un lead `no_es_momento` con `correo_secuencia = 's3'`, `correo_estado = pausado` · Cuando se llama
  `segmentoDe` con (a) una cita `agendada` con `inicio` = hace 30 días, (b) una cita `agendada` con `inicio` = en 3 días,
  (c) una cita `agendada` con `inicio` nulo · Entonces devuelve `"s3"`, `"s2"` y `"s2"`; para (b),
  `transicionSegmento` devuelve exactamente `{ correo_secuencia: "s2", correo_estado: "agendo" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C11 · desde s3 solo una cita nueva lleva a s2»
- **C12** · Dado un lead `califica`, creado hace 20 días, con `correo_estado = agendo`, `correo_paso = 3`,
  `correo_agendo_desde = 's1-e3'`, una sola cita `cancelada` y `correo_secuencia = 's2'` (y en un segundo caso `'s1'`) ·
  Cuando se llaman las dos funciones · Entonces devuelve `"s1"` y `{ correo_secuencia: "s1", correo_estado: "activo" }`
  (el segundo caso, solo `{ correo_estado: "activo" }`); `correo_paso` no aparece en el resultado
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C12 · cancela y le quedan correos: vuelve a s1 en su paso»
- **C13** · Dado un lead `califica` con `correo_secuencia = 's2'` y una sola cita `cancelada`, en tres casos: (a)
  `correo_estado = agendo`, `correo_paso = 7`, `correo_agendo_desde = 's1-e7'`; (b) `correo_estado` y `correo_paso`
  nulos, creado hace 10 días; (c) igual que (b) pero creado hace 3 días · Cuando se llama `segmentoDe` · Entonces
  devuelve `"s3"`, `"s3"` y `"s1"`; para (c), `transicionSegmento` devuelve exactamente `{ correo_secuencia: "s1" }`
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C13 · cancela sin correos de S1 pendientes pasa a s3»
- **C14** · Dado un lead `califica` con `correo_secuencia = 's1'` y `correo_estado` en `rebote`, `baja` (con
  consentimiento `true`) o `convertido`, con una cita `agendada`; y otro `califica` con `correo_estado = agendo`,
  `correo_secuencia = 's1'` y **ninguna** cita · Cuando se llaman las dos funciones con `fetch` global espiado · Entonces
  los cuatro devuelven `null` y `null`, y `fetch` no se llamó ninguna vez
  · **Verifica:** `src/lib/correos/segmentos.test.ts` › «RN-24 · C14 · nadie revive y sin evidencia no hay cambio»

## 6. Riesgos y supuestos
- **Riesgo:** de datos, ninguno en este bloque por sí solo: las dos funciones son puras y no escriben (lo que se guarda
  lo escribe RF-62). De producto, sí: decide quién recibe correos de marketing; un error manda correos a quien no
  corresponde o deja a alguien sin ellos. **Nivel esperado:** `bajo` por el script (`src/lib/correos/**` no está en
  `riesgo.reglas_proyecto`); la tanda completa sale `alto` por `supabase/migrations/**` (RF-61). El revisor-riesgo puede
  subirlo a `medio` porque cambia lo que la cola encola (skill `plataforma-automatizacion`, «Qué mira cada agente»).
- **S1** · «Venía de S1 o S2» (precedencia 11) = `correo_secuencia` `s1` o `s2`. Las migraciones copian el estado de S1
  con `correo_secuencia = 's1'` (RF-61, bloque 1). Fuente: Spec RF-61; diseño §3 línea 112.
- **S2** · Un lead de S1 con `agendo` y **sin** filas en `citas` (agendó antes de que `citas` existiera, RF-47) no
  cambia (C14): sin una cita `cancelada` no hay prueba de que canceló, y volver a escribirle a quien ya tuvo su reunión
  sería peor que no escribirle. Fuente: RN-14 (quien agenda sale), RN-19 (nadie revive).
- **S3** · Mientras está en `s2` y antes del fin de la cita, `correo_paso` y `correo_agendo_desde` conservan lo que dejó
  S1: S2 no manda nada en esa ventana (RN-26). Si la tanda B reusa `correo_paso` para contar S2, tiene que conservar esta
  lectura de «le quedan correos». Fuente: Spec RN-26; diseño §3 línea 112 («retoma en el paso donde estaba»).
- **S4** · S2 terminado se lee como `correo_secuencia = 's2'` y `correo_estado = 'terminado'`, la misma convención que
  S1 (`src/lib/email/secuencia.ts:190`) y SE (`src/lib/correos/secuencia-escritura.ts:231`). Fuente: Spec RF-64.
- **S5** · Entrar a `s2` deja `correo_estado = agendo` aunque venga de `terminado` o `pausado`, para que la regla 4
  («terminó S2») no la saque al llegar y para que «reagenda → vuelve a S2 desde cero» (diseño §3 línea 100). Fuente:
  RN-14 y diseño §3.
- **S6** · El motor de S1 (RF-61, bloque 1) toma como entrada a S1 a quien tiene `correo_secuencia = 's1'` y
  `correo_estado` nulo dentro de la ventana de RN-09 (C3, C13 c). Lo junta y prueba el bloque de integración (INT-1).
- **S7** · `RF-62` usa estas dos funciones (no las duplica) para guardar el segmento y su fila de `lead_eventos`.

## 7. Preguntas abiertas
- P1 · Quien calificó, aceptó marketing, no tiene cita y nunca entró a S1 porque su ventana de 7 días ya cerró (por
  ejemplo, un lead anterior a S1), ¿queda sin segmento (como hoy, sin correos) o pasa a `s3`? Supuesto: sin segmento
  (`null`, C3). · **Bloquea:** no · **Se resuelve con:** Spec RN-24 (no lo nombra) y diseño §3 líneas 97-103.
- P2 · Desde `s3`, ¿solo una cita con fecha futura lleva a `s2`? Supuesto: sí (C11), porque la cita de la reunión
  anterior sigue `agendada` (nadie escribe `hecha`) y, leída al pie de la letra, devolvería a S2 para siempre a quien ya
  terminó S2. · **Bloquea:** no · **Se resuelve con:** Spec RN-24 («s2 quien tiene cita agendada o hecha» y «s3 quien
  terminó S2 sin agendar») y diseño §3 línea 100 («Reagenda → vuelve a S2»).
- P3 · Quien canceló sin haber recibido ningún correo de S1 y con su ventana de 7 días ya cerrada, ¿«le quedan
  correos»? Supuesto: no, pasa a `s3` (C13 b), porque RN-09 ya no lo deja entrar. · **Bloquea:** no · **Se resuelve
  con:** Spec RN-24 («vuelve a s1 si le quedan correos, y si no, a s3») y RN-09.
- P4 · Un rebote duro con el consentimiento todavía en `true` no cambia de segmento (C14); el diseño §3 línea 116 dice
  que rebote, baja y queja dejan `consentimiento_marketing = false`, pero eso es RN-27 (tanda C). · **Bloquea:** no ·
  **Se resuelve con:** Spec RN-27 y RN-19.

## 8. Fuera de la Spec
- `correo_agendo_desde` cuando se agenda desde `s3` o `s4`: el diseño (§3 línea 109, «cualquiera → s2») pide guardar el
  último correo recibido, pero RN-24 solo lo pide al salir de S1 (RN-14) y los códigos de S3 y S4 aún no existen
  (RF-65, RF-66). Aquí no se escribe.
- El paso de `s2` a `s3` «a los 15 días» sin respuesta de asistencia (diseño §3 líneas 118-120): es de S2 (tanda B).
