# Spec · bloque 3/4 · frecuencia y copia al CRM (tarea 151)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RN-25 · C1». -->

- **Bloque:** 3/4 · **RF:** RN-25 · **Base:** no

---

<!-- 01-spec-RN-25.md -->
# Spec · tarea 151 · bloque 3 · RN-25 · un correo de marketing cada 2 días por persona

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #151 (tanda A de la campaña, bloque 3 de 4)
- Reescrita con las «Respuestas» del issue (`issue.md` §Respuestas, RN-25 · P1 y P2; también RF-61 · P4 y P5 y
  RF-62 · P2, que tocan este bloque).

## 1. Objetivo

Que ninguna persona reciba dos correos de marketing con menos de 2 días entre medio, venga de la secuencia que venga
(S1 del Diagnóstico y SE de `escritura` hoy; S2 a S4 y el boletín cuando existan). Es para quien recibe los correos (que
no le lleguen dos seguidos al pasar de una secuencia o de una oferta a otra) y para Sergio (menos bajas). Los
recordatorios de la cita son de servicio: no cuentan y nunca se atrasan.

## 2. Contexto (fuentes)

- **Spec §2.7 · RN-25** (por el mapa, fila «pendiente»): frecuencia máxima de un correo de marketing cada 2 días por
  persona, sumando **todos** los segmentos y las dos ofertas; los recordatorios de la cita (§2.4) no cuentan y nunca se
  posponen por esta regla (RN-08); RN-10 y RN-11 siguen valiendo. Criterio de la Spec:
  `src/lib/correos/secuencia-diagnostico.test.ts` («nunca dos correos de marketing con menos de 2 días», «un
  recordatorio no desplaza un correo»).
- **Spec §2.4 · RN-08**: los recordatorios son mensajes de servicio.
- **Spec §2.6 · RN-10**: mínimos de 2, 2, 3, 3, 4 y 7 días para los correos 2 a 7 de S1. **RN-11**: lunes a viernes de
  9:00 a 18:00, hora de Chile.
- **Spec §6.6 · RF-53**: SE ya pide «mínimo 2 días entre correos», pero el código solo lo mira en algunas ramas
  (premisa, abajo).
- **Spec §2.7 · RF-61**: S1 pasa a `leads.correo_*` con el modelo de RF-53 y sale por la cola. Lo construye el bloque 1
  de esta tanda (`.fabrica/tareas/151/01-spec-RF-61.md`, C8 a C15), en `src/lib/correos/secuencia-diagnostico.ts`.
- **Respuestas** (`issue.md` §Respuestas):
  - **RN-25 · P1** y **RF-61 · P4**: la salida `crm` que copia las `iapro_email_*` es texto de RF-61 y se queda entera
    en el bloque 1; este bloque no la repite y INT-1 prueba que existe.
  - **RN-25 · P2**: C2, C3, C5 y C6 usan el fixture que fija el bloque 1 (`01-spec-RF-61.md` §5 «Datos de las pruebas»
    y C9).
  - **RF-61 · P5**: la tanda B es el issue #152 y la C, el #153.
  - **RF-62 · P2**: quien está en `s3` o `s4` del Diagnóstico y después pide `escritura` entra a SE (lo construye el
    bloque 2); «RN-25 ya impide que reciba dos correos con menos de 2 días». Eso es la entrada a SE de este bloque (C4).
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md` §0 D2 (RN-25 solo se calcula con todo el estado en
  Supabase), §10 (el correo 7 de S1 y el primero de S3 pueden caer el mismo día; un recordatorio no es marketing) y §4
  (`boletin_ultimo_envio`, de RF-66).
- **Pedido:** `issue.md:14` (requisitos RF-61, RF-62, RN-24, RN-25) y `issue.md:16` (la migración copia
  `iapro_email_ultimo_envio` a `leads.correo_*`; los recordatorios no cuentan para RN-25; todo con `fetch` y reloj
  simulados). Recepción: bloque 3, solo RN-25.
- **Skills de proyecto:** `plataforma-automatizacion` (la app decide, la cola entrega; clave idempotente),
  `plataforma-datos` (una fila de `leads` por email), `stack-app` (lógica pura en `src/lib/` con su prueba al lado,
  `fetch` y reloj simulados).
- **Premisa medida (FA-48):**
  - Una persona es una fila de `leads` por email (`supabase/migrations/20261128200000_leads.sql:8`, `email text not
    null unique`), así que `leads.correo_ultimo_envio` es de la persona, no de la secuencia ni de la oferta.
  - SE escribe `correo_ultimo_envio` en cada envío (`src/lib/correos/secuencia-escritura.ts:232`, `marcaDelEnvio`).
  - SE mira los 2 días (`MINIMO_ENTRE_CORREOS_MS`, `:50` y `:190`) solo en la rama de `se-e4` (`:201`) y en la de
    `se-e2`/`se-e3` (`:222`); **la entrada `se-e1` (`:205–213`) no mira `correo_ultimo_envio`**. Ese es el hueco de
    RN-25 del lado de `escritura`. `MINIMO_ENTRE_CORREOS_MS` no se usa fuera de ese archivo (Grep en `src/`).
  - Los avisos de la demo (`src/lib/avisos.ts:122`, salida `correo` tipo `aviso_cita`) y los recordatorios de §2.4
    (`src/lib/recordatorios.ts`, estado en HubSpot `iapro_recordatorio_*`; ninguna migración nombra `recordatorio`) no
    escriben `correo_ultimo_envio` ni `correo_eventos`.
  - `src/lib/correos/` hoy solo tiene `secuencia-escritura.ts` y su prueba; ningún archivo de `src/` nombra
    `puedeRecibirMarketing` ni `correos/frecuencia` (Grep, 0 resultados).

## 3. Alcance

**SÍ**
- Una regla única de frecuencia en `src/lib/correos/frecuencia.ts`: la constante de 2 días (48 horas corridas) y una
  función pura `puedeRecibirMarketing(envios, ahora)` que recibe una lista de fechas de envíos de marketing de la persona
  (cualquiera nula o ilegible se ignora) y dice si ya pasaron 2 días desde la más reciente.
- La pasada de S1 (`src/lib/correos/secuencia-diagnostico.ts`, del bloque 1) no encola ningún correo `s1-e<n>`, en
  ninguna rama (incluida la entrada `s1-e1`), si `puedeRecibirMarketing([correo_ultimo_envio], ahora)` es `false`.
- La secuencia SE (`src/lib/correos/secuencia-escritura.ts`) aplica la misma función en todas sus ramas, incluida la
  entrada `se-e1` (también la de quien llega desde `s3` o `s4` del Diagnóstico, RF-62 · P2); donde hoy usa
  `MINIMO_ENTRE_CORREOS_MS`, pasa a usar la regla de `frecuencia.ts` (una sola regla, sin duplicar la lógica,
  `issue.md:16`).
- RN-25 solo suma una espera: los mínimos de RN-10 (S1) y de RF-53 (SE) y el horario hábil de RN-11 siguen decidiendo
  igual que antes.
- Los recordatorios de la cita y los avisos `aviso_cita` no leen ni escriben nada de la regla, y la regla no lee nada de
  ellos.

**NO**
- El motor de S1 sobre Supabase, la migración `supabase/migrations/20261230120000_campana_segmentos.sql`, la salida
  `crm` que copia las `iapro_email_*` e `iapro_interes`, y el retiro de RF-34 y RF-35 (→ RF-61, bloque 1 de #151 ·
  Spec §2.7; `01-spec-RF-61.md` §3 SÍ). Aunque la recepción nombra este bloque «frecuencia y copia al CRM», la copia es
  de RF-61. · **Respuesta:** issue.md §Respuestas RN-25 · P1 y RF-61 · P4.
- El cálculo del segmento, las transiciones y quién entra a SE desde `s3` o `s4` (→ RF-62 y RN-24, bloque 2 de #151 ·
  Spec §2.7; `01-spec-RF-62.md` y `01-spec-RN-24.md`).
- Construir los correos de S2 (→ #152 · Spec §2.7 RF-64; su cuerpo, «Requisitos: RF-63, RF-64, RN-26»,
  `docs/campana-marketing/02-plan-construccion-tandas.md:157`) y los de S3, S4 y el boletín, o leer
  `boletin_ultimo_envio` (→ #153 · Spec §2.7 RF-65 y RF-66; su cuerpo, «Requisitos: RF-65, RF-66, RN-27», mismo
  archivo, línea 175). Ninguno de los dos tiene `01-spec.md` todavía (ninguno tiene carpeta de tarea); números
  confirmados en issue.md §Respuestas RF-61 · P5. Cuando se construyan, sus envíos cumplen RN-25 pasando sus fechas a
  `puedeRecibirMarketing` (S5).
- Tocar `src/lib/recordatorios.ts`, `src/lib/avisos.ts`, sus pruebas, `src/lib/email/**` o los workflows de
  `n8n/workflows/**` (RN-08; el motor viejo es de RF-61).
- Cambiar `ESPERA_DIAS_SE`, la espera de 7 días de `se-e5`, la ventana de entrada de 2 horas a 7 días, los mínimos de
  RN-10 o el horario hábil.
- Tocar `src/lib/salidas.ts` (la clave, los estados o los límites de la cola), agregar una columna a la migración o una
  columna nueva a la lectura de `leads` de SE: la regla usa `correo_ultimo_envio`, que las dos pasadas ya leen.
- Un log nuevo, una ruta nueva o un texto nuevo.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/frecuencia.ts` | crear | Constante de 2 días y `puedeRecibirMarketing(envios, ahora)`, pura |
| `src/lib/correos/frecuencia.test.ts` | crear | Pruebas de C1 |
| `src/lib/correos/secuencia-diagnostico.ts` | modificar | (lo crea el bloque 1) la pasada de S1 consulta `puedeRecibirMarketing` antes de encolar cualquier `s1-e<n>` |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | (lo crea el bloque 1) pruebas de C2, C3, C5 y C6 |
| `src/lib/correos/motor.ts` | modificar | (lo crea el bloque 1) solo si es ahí donde se elige el siguiente correo de las dos secuencias: la consulta a `puedeRecibirMarketing` va ahí, una sola vez |
| `src/lib/correos/secuencia-escritura.ts` | modificar | `siguienteCorreoSe` usa `puedeRecibirMarketing` en todas las ramas (incluida la entrada) en vez de `MINIMO_ENTRE_CORREOS_MS` |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | Pruebas de C4; las existentes siguen en verde sin cambiar sus expectativas |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas de S1** (los del bloque 1, `01-spec-RF-61.md` §5 «Datos de las pruebas» · **Respuesta:**
issue.md §Respuestas RN-25 · P2):
- `AHORA`: martes 29-dic-2026, `2026-12-29T13:00:00.000Z` (10:00 en Chile).
- Ana: «Ana Prueba», `ana@empresa-prueba.cl`, id `00000000-0000-4000-8000-000000000001`, con los datos con que RF-61 · C9
  recibe `s1-e1` (`oferta = diagnostico`, `calificacion = califica`, `consentimiento_marketing = true`, proceso y tamaño
  válidos, sin citas, `correo_estado` y `correo_secuencia` nulos, `creado_en` 3 horas antes de `AHORA`).
- Beto, el gemelo: igual a Ana salvo `email = beto@empresa-prueba.cl` e id `00000000-0000-4000-8000-000000000002`.
- En todos, la salida `importar_estado_s1` está `hecha` (RF-61 · C8), y Supabase y el reloj son simulados.

**Del cambio** (solo lo propio de RN-25):

- **C1** · Dado `ahora` = `2026-12-29T13:00:00.000Z` · Cuando se llama `puedeRecibirMarketing(envios, ahora)` con cada
  lista · Entonces devuelve:
  `[]` → `true`; `[null]` → `true`; `["no-es-fecha"]` → `true`;
  `[hace 1 día 23 horas 59 minutos]` → `false`; `[hace exactamente 2 días]` → `true`;
  `[hace 5 días, hace 1 día]` y `[hace 1 día, hace 5 días]` → `false` (manda la más reciente, sin importar el orden);
  `[hace 3 días, null]` → `true`. Y la constante exportada vale `172_800_000` (2 × 24 × 3.600.000 ms).
  · **Verifica:** `src/lib/correos/frecuencia.test.ts` › «RN-25 · C1 · 2 días corridos desde el último correo de marketing»
- **C2** · Dado Ana con `correo_ultimo_envio` = hace 1 día y 23 horas y Beto con `correo_ultimo_envio` = hace 2 días,
  los dos en la misma lectura simulada de `leads`, con `ahora` = `AHORA` · Cuando corre la pasada de S1 con `fetch` y
  reloj simulados · Entonces se hace exactamente un `POST` a `/rest/v1/salidas`, con `destino = "correo"`,
  `tipo = "secuencia"`, `lead_id` = el de Beto y `carga.etiqueta = "s1-e1"`; para Ana no hay ningún `POST` a
  `/rest/v1/salidas`, ningún `PATCH` a `/rest/v1/leads?id=eq.<id de Ana>` y ningún `POST` a `/rest/v1/correo_eventos`
  con su `lead_id`.
  · **Respuesta:** issue.md §Respuestas RN-25 · P2
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C2 · nunca dos correos de marketing con menos de 2 días»
- **C3** · Dado Ana con `correo_secuencia = "s1"`, `correo_estado = "activo"`, `correo_paso = 1`,
  `correo_ultimo_envio` = hace 2 días y 1 hora, y una cita `cancelada` embebida cuyo `inicio` es mañana (sus
  recordatorios de §2.4 viven en HubSpot y salen por n8n), con `ahora` = `AHORA` · Cuando corre la pasada de S1 ·
  Entonces se encola para Ana la salida `correo` tipo `secuencia` con `carga.etiqueta = "s1-e2"`, y ninguna URL pedida
  al `fetch` simulado contiene `api.hubapi.com`, `aviso_cita` ni `recordatorio` (la regla no mira recordatorios ni
  avisos).
  · **Respuesta:** issue.md §Respuestas RN-25 · P2
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C3 · un recordatorio no desplaza un correo»
- **C4** · Dado un lead `escritura` igual al fixture de entrada de RF-53 de `secuencia-escritura.test.ts` (`lead(...)`:
  califica, consentimiento `true`, sin `correo_estado`, sin `correo_secuencia`, `creado_en` hace 3 horas) pero con
  `correo_ultimo_envio` = hace 1 día, y su gemelo (otro `id`) con `correo_ultimo_envio` = hace 2 días, con `ahora` =
  martes 15-dic-2026 10:00 de Chile (`MARTES_10` de ese archivo) · Cuando corre `pasadaSecuenciaEscritura` · Entonces
  las claves encoladas son exactamente `["secuencia:<id del gemelo>:se-e1"]` y el primer lead no tiene ningún `PATCH`
  en `/rest/v1/leads?id=eq.<su id>`.
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-25 · C4 · la entrada a SE también espera 2 días desde el último correo»
- **C5** · Dado Ana con `correo_secuencia = "s1"`, `correo_estado = "activo"`, `correo_paso = 3` y
  `correo_ultimo_envio` = hace 2 días y 1 hora (RN-25 la deja pasar; RN-10 pide 3 días para `s1-e4`), y Beto igual pero
  con `correo_ultimo_envio` = hace 3 días, con `ahora` = `AHORA` · Cuando corre la pasada de S1 · Entonces solo Beto
  recibe una salida, con `carga.etiqueta = "s1-e4"`; Ana no tiene ninguna salida encolada ni ningún `PATCH` a
  `/rest/v1/leads?id=eq.<id de Ana>`.
  · **Respuesta:** issue.md §Respuestas RN-25 · P2
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C5 · los mínimos de RN-10 siguen valiendo»
- **C6** · Dado Beto de C5 (`correo_paso = 3`, `correo_ultimo_envio` = 3 días antes de la hora de la pasada) · Cuando
  corre la pasada de S1 el sábado 26-dic-2026 a las 10:00 de Chile (`2026-12-26T13:00:00.000Z`) · Entonces no hay
  ningún `POST` a `/rest/v1/salidas` ni ningún `PATCH` a `/rest/v1/leads`.
  · **Respuesta:** issue.md §Respuestas RN-25 · P2
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C6 · el horario hábil de RN-11 sigue valiendo»
- **C7** · Dado el cambio terminado · Cuando se busca quién usa la regla, desde la raíz del repo · Entonces:
  (a) `grep -rl "puedeRecibirMarketing" src/lib/correos --include=*.ts` lista `src/lib/correos/frecuencia.ts`,
  `src/lib/correos/secuencia-escritura.ts` y al menos uno de `src/lib/correos/secuencia-diagnostico.ts` o
  `src/lib/correos/motor.ts` (además de los tests);
  (b) `grep -n "MINIMO_ENTRE_CORREOS_MS" src/lib/correos/secuencia-escritura.ts` no imprime nada;
  (c) `grep -nE "correos/frecuencia|puedeRecibirMarketing" src/lib/recordatorios.ts src/lib/avisos.ts` no imprime nada
  (los recordatorios y los avisos nunca se posponen por esta regla, RN-08).
  · **Verifica:** los tres `grep` de arriba, y `pnpm vitest run src/lib/recordatorios.test.ts src/lib/avisos.test.ts src/lib/correos/secuencia-escritura.test.ts`
  con todas sus pruebas en verde (las que ya existían, sin cambiar sus expectativas). Antes,
  `test -d node_modules || pnpm install --frozen-lockfile`.

## 6. Riesgos y supuestos

- **Riesgo de datos:** esta pieza no escribe nada nuevo en la base ni en el orquestador: solo decide **no** encolar.
  Pero S1 está en producción con 7 correos (`issue.md:16`) y un correo enviado no se deshace: un error que devuelva
  siempre `false` deja a todos sin correo, y uno que devuelva siempre `true` deja pasar dos correos seguidos. C1 fija
  los dos bordes y C2, C4 y C5 los dos lados en cada secuencia. Nada se escribe en HubSpot ni en n8n.
- **Riesgo de orden de despliegue:** la regla no lee ninguna columna nueva, así que no depende de que la migración del
  bloque 1 esté aplicada (issue.md §Respuestas INT-1 · P1: el código puede llegar antes que la migración sin romper
  nada). Por eso no se suma `boletin_ultimo_envio` a la lectura de SE: pedir una columna que todavía no existe haría
  fallar la lectura de PostgREST y pararía SE, que está en producción.
- **Riesgo de concurrencia:** `POST /api/salidas/pendientes` corre la pasada de SE y la de S1 una tras otra; cada una
  lee `leads` al empezar y filtra por su oferta, así que una misma fila no llega a las dos en la misma pasada. Si una
  pasada se cruzara con la siguiente, el mismo correo repite su clave (`secuencia:<id>:<código>`) y la cola no lo
  duplica (RF-44).
- **Nivel esperado:** el script da `bajo` para estos archivos (`src/lib/correos/**` no está en
  `riesgo.reglas_proyecto`); por juicio, **medio** (skill `plataforma-automatizacion`: cambia cuándo la cola recibe un
  correo de producción). La tanda entera sale **alta** por la migración del bloque 1 (`supabase/migrations/**`). Lo
  subiría tocar `src/lib/salidas.ts` (medio), `n8n/workflows/**` o `n8n/codigo/**` (alto).
- **S1** · «Por persona» = una fila de `leads` por email, así que `correo_ultimo_envio` suma las dos ofertas y todas las
  secuencias de esa persona (`20261128200000_leads.sql:8`).
- **S2** · Toda secuencia de marketing deja `correo_ultimo_envio` al encolar: SE ya lo hace (`secuencia-escritura.ts:232`);
  S1 lo hace con el modelo de RF-53 (`01-spec-RF-61.md` C9: `correo_ultimo_envio = AHORA`), y la importación del bloque 1
  copia `iapro_email_ultimo_envio` (`01-spec-RF-61.md` C3 y C5), así que nadie que ya recibió un correo de S1 con el motor
  viejo queda con el reloj en cero.
- **S3** · «2 días» = 48 horas corridas desde el último envío encolado, con el borde exacto permitido (`>=`), igual que
  el caso `C8` de SE que ya está en verde (`secuencia-escritura.test.ts:278–293`) y los «días corridos» de RN-10.
- **S4** · Una fecha que no se puede leer se ignora, como hoy en SE (`secuencia-escritura.ts:190`); Postgres guarda
  `timestamptz`, así que en la práctica no ocurre.
- **S5** · Las secuencias nuevas de #152 y #153 (S2, S3 y S4) siguen el modelo de RF-53, así que escriben
  `correo_ultimo_envio` y cuentan solas. El boletín guardará su envío en `boletin_ultimo_envio` (diseño §4), no en
  `correo_ultimo_envio`; por eso la función recibe una lista de fechas y #153 suma esa columna a la lista. RN-25 ya obliga
  a esos envíos por ser regla de la Spec §2.7.
- **S6** · Los avisos `aviso_cita` de la demo (RF-48) son de servicio, como los recordatorios (`src/lib/avisos.ts:4–5`,
  RN-08): no cuentan para RN-25.
- **S7** · El nombre de la función de la pasada de S1 lo fija el constructor del bloque 1 (`01-spec-RF-61.md` §4 no lo
  nombra); C2, C3, C5 y C6 usan la misma función que los casos C9 a C15 de RF-61.

## 7. Preguntas abiertas

- Ninguna: RN-25 · P1 y P2 están respondidas en el issue y aplicadas arriba (§3 NO, «Datos de las pruebas de S1»,
  C2, C3, C5 y C6).

## 8. Fuera de la Spec

- Ninguno: el issue no pide para RN-25 nada que la Spec no cubra.
