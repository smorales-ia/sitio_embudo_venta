# Spec · tarea 151 · bloque 3 · RN-25 · un correo de marketing cada 2 días por persona

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** #151 (tanda A de la campaña, bloque 3 de 4)

## 1. Objetivo

Que ninguna persona reciba dos correos de marketing con menos de 2 días entre medio, venga de la secuencia que venga
(S1 del Diagnóstico, SE de `escritura` y, cuando existan, S2 a S4 y el boletín). Es para quien recibe los correos (que
no le lleguen dos seguidos cuando pasa de una secuencia a otra) y para Sergio (menos bajas). Los recordatorios de la
cita son de servicio y no se tocan ni se atrasan.

## 2. Contexto (fuentes)

- **Spec §2.7 · RN-25** (línea 214, por el mapa): frecuencia máxima de un correo de marketing cada 2 días por persona,
  sumando **todos** los segmentos y las dos ofertas; los recordatorios de la cita (§2.4) no cuentan y nunca se posponen
  (RN-08); RN-10 y RN-11 siguen valiendo. Criterio de la Spec: `src/lib/correos/secuencia-diagnostico.test.ts`
  («nunca dos correos de marketing con menos de 2 días», «un recordatorio no desplaza un correo»).
- **Spec §2.4 · RN-08** (línea 163): los recordatorios son mensajes de servicio.
- **Spec §2.6 · RN-10** (línea 188): mínimos de 2, 2, 3, 3, 4 y 7 días para los correos 2 a 7 de S1. **RN-11** (línea
  189): lunes a viernes de 9:00 a 18:00, hora de Chile.
- **Spec §6.6 · RF-53** (línea 346): SE ya exige «mínimo 2 días entre correos», pero el código solo lo mira en algunas
  ramas (premisa, abajo).
- **Spec §2.7 · RF-61** (línea 204): S1 pasa a `leads.correo_*` con el modelo de RF-53 y sale por la cola. Lo construye
  el bloque 1 de esta tanda, en `src/lib/correos/secuencia-diagnostico.ts`.
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md` §0 D2 (línea 23: RN-25 solo se puede calcular con todo
  el estado en Supabase), §10 (líneas 386–388: el correo 7 de S1 y el primero de S3 pueden caer el mismo día; un
  recordatorio no es marketing) y §4 (línea 136: `boletin_ultimo_envio`, de RF-66).
- **Pedido:** `issue.md:14` (requisitos RF-61, RF-62, RN-24, RN-25) y `issue.md:16` (la migración copia
  `iapro_email_ultimo_envio` a `leads.correo_*`; los recordatorios no cuentan para RN-25; todo con `fetch` y reloj
  simulados). Recepción: bloque 3 «frecuencia y copia al CRM», solo con RN-25.
- **Skills de proyecto:** `plataforma-automatizacion` (la app decide, la cola entrega; clave idempotente),
  `plataforma-datos` (una fila de `leads` por email), `stack-app` (lógica pura en `src/lib/` con su prueba al lado,
  `fetch` y reloj simulados).
- **Premisa medida (FA-48):**
  - Una persona es una fila de `leads` por email (`supabase/migrations/20261128200000_leads.sql:8`, `email text not
    null unique`; `20261214120000_embudo_escritura.sql:4`), así que `leads.correo_ultimo_envio` es de la persona, no de
    la secuencia ni de la oferta.
  - SE escribe `correo_ultimo_envio` en cada envío (`src/lib/correos/secuencia-escritura.ts:232`, `marcaDelEnvio`).
  - SE mira los 2 días (`MINIMO_ENTRE_CORREOS_MS`, `:50` y `:190`) solo en `se-e4`; **la entrada `se-e1` (`:205–213`)
    no mira `correo_ultimo_envio`**. Ese es el hueco de RN-25 del lado de `escritura`.
  - Los avisos de la demo (`src/lib/avisos.ts:121–122`, salida `correo` tipo `aviso_cita`) y los recordatorios de §2.4
    (`src/lib/recordatorios.ts`, estado en HubSpot `iapro_recordatorio_*`) no escriben `correo_ultimo_envio` ni
    `correo_eventos`: hoy no cuentan para ninguna secuencia.
  - `src/lib/correos/frecuencia.ts` no existe; ningún archivo de `src/` nombra `puedeRecibirMarketing` (Grep, 0
    resultados).

## 3. Alcance

**SÍ**
- Una regla única de frecuencia en `src/lib/correos/frecuencia.ts`: la constante de 2 días (48 horas corridas) y una
  función pura `puedeRecibirMarketing(envios, ahora)` que recibe una lista de fechas de envíos de marketing de la persona
  (cualquiera nula o ilegible se ignora) y dice si ya pasaron 2 días desde la más reciente.
- La pasada de S1 (`src/lib/correos/secuencia-diagnostico.ts`, del bloque 1) no encola ningún correo `s1-e<n>`, en
  ninguna rama (incluida la entrada `s1-e1`), si `puedeRecibirMarketing([correo_ultimo_envio], ahora)` es `false`.
- La secuencia SE (`src/lib/correos/secuencia-escritura.ts`) aplica la misma función en todas sus ramas, incluida la
  entrada `se-e1`; donde hoy usa `MINIMO_ENTRE_CORREOS_MS`, pasa a usar la regla de `frecuencia.ts` (una sola regla, sin
  duplicar la lógica, `issue.md:16`).
- RN-25 solo suma una espera: los mínimos de RN-10 (S1) y de RF-53 (SE) y el horario hábil de RN-11 siguen decidiendo
  igual que antes.
- Los recordatorios de la cita y los avisos `aviso_cita` no leen ni escriben nada de la regla, y la regla no lee nada de
  ellos.

**NO**
- El motor de S1 sobre Supabase, la migración `supabase/migrations/20261230120000_campana_segmentos.sql`, la salida
  `crm` que copia las 9 `iapro_email_*` e `iapro_interes`, y el retiro de RF-34 y RF-35 (→ RF-61, bloque 1 de #151 ·
  Spec §2.7). Aunque el nombre del bloque 3 en la recepción dice «y copia al CRM», esa copia es texto de RF-61 (P1).
- El cálculo del segmento y las transiciones entre segmentos (→ RF-62 y RN-24, bloque 2 de #151 · Spec §2.7).
- Construir los correos de S2, S3, S4 o el boletín, o leer `boletin_ultimo_envio` de Supabase (Spec RF-64 a RF-66): no
  son requisitos de #151 (`issue.md:14`); la recepción los deja a las tandas B y C, que aún no tienen número de issue.
  Cuando se construyan, pasan sus fechas a `puedeRecibirMarketing` (S5).
- Tocar `src/lib/recordatorios.ts`, `src/lib/avisos.ts`, sus pruebas, `src/lib/email/**` o los workflows de
  `n8n/workflows/**` (RN-08; el motor viejo es de RF-61).
- Cambiar `ESPERA_DIAS_SE`, la espera de 7 días de `se-e5`, la ventana de entrada de 2 horas a 7 días, los mínimos de
  RN-10 o `enHorarioHabil`.
- Tocar `src/lib/salidas.ts` (la clave, los estados o los límites de la cola) o agregar una columna o una consulta nueva
  a Supabase: la regla usa `correo_ultimo_envio`, que las dos pasadas ya leen.
- Un log nuevo, una ruta nueva o un texto nuevo.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/frecuencia.ts` | crear | Constante de 2 días y `puedeRecibirMarketing(envios, ahora)`, pura |
| `src/lib/correos/frecuencia.test.ts` | crear | Pruebas de C1 |
| `src/lib/correos/secuencia-diagnostico.ts` | modificar | (lo crea el bloque 1) la pasada de S1 consulta `puedeRecibirMarketing` antes de encolar cualquier `s1-e<n>` |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | (lo crea el bloque 1) pruebas de C2, C3, C5 y C6 |
| `src/lib/correos/motor.ts` | modificar | Solo si el bloque 1 lo creó y es ahí donde se elige el siguiente correo: la consulta a `puedeRecibirMarketing` va ahí, una sola vez para las dos secuencias |
| `src/lib/correos/secuencia-escritura.ts` | modificar | `siguienteCorreoSe` usa `puedeRecibirMarketing` en todas las ramas (incluida la entrada) en vez de `MINIMO_ENTRE_CORREOS_MS` |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | Pruebas de C4; las existentes siguen en verde sin cambiar sus expectativas |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de RN-25):

- **C1** · Dado `ahora` = martes 15-dic-2026 10:00 hora de Chile (`2026-12-15T13:00:00.000Z`) · Cuando se llama
  `puedeRecibirMarketing(envios, ahora)` con cada lista · Entonces devuelve:
  `[]` → `true`; `[null]` → `true`; `["no-es-fecha"]` → `true`;
  `[hace 1 día 23 horas 59 minutos]` → `false`; `[hace exactamente 2 días]` → `true`;
  `[hace 5 días, hace 1 día]` y `[hace 1 día, hace 5 días]` → `false` (manda la más reciente, sin importar el orden);
  `[hace 3 días, null]` → `true`. Y la constante exportada vale `172_800_000` (2 × 24 × 3.600.000 ms).
  · **Verifica:** `src/lib/correos/frecuencia.test.ts` › «RN-25 · C1 · 2 días corridos desde el último correo de marketing»
- **C2** · Dado un lead con el fixture con que el test de entrada de RF-61 de ese archivo recibe `s1-e1` (oferta
  `diagnostico`, `calificacion = califica`, `consentimiento_marketing = true`, sin cita, sin `correo_estado`, creado
  hace 3 horas) pero con `correo_ultimo_envio` = hace 1 día y 23 horas, y su gemelo idéntico (otro `id`) con
  `correo_ultimo_envio` = hace 2 días, en la misma lectura simulada de `leads`, con `ahora` = martes 10:00 de Chile ·
  Cuando corre la pasada de S1 con `fetch` y reloj simulados · Entonces se hace exactamente un `POST` a
  `/rest/v1/salidas`, con `destino = "correo"`, `tipo = "secuencia"`, `lead_id` = el del gemelo y
  `carga.etiqueta = "s1-e1"`; para el primer lead no hay ningún `POST` a `/rest/v1/salidas`, ningún `PATCH` a
  `/rest/v1/leads?id=eq.<su id>` que cambie `correo_paso` y ningún `POST` a `/rest/v1/correo_eventos`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C2 · nunca dos correos de marketing con menos de 2 días»
- **C3** · Dado un lead `diagnostico` con `correo_secuencia = "s1"`, `correo_estado = "activo"`, `correo_paso = 1`,
  `correo_ultimo_envio` = hace 2 días y 1 hora y una cita `cancelada` embebida, con `ahora` = martes 10:00 de Chile, y
  el `fetch` simulado que respondería a cualquier `GET` de `/rest/v1/salidas` una salida `correo` tipo `aviso_cita`
  creada hace 1 hora · Cuando corre la pasada de S1 · Entonces se encola la salida `correo` tipo `secuencia` con
  `carga.etiqueta = "s1-e2"` para ese lead, y ninguna llamada del `fetch` simulado va a una URL que contenga
  `/rest/v1/salidas?` con método `GET` ni `api.hubapi.com` (la regla no mira recordatorios ni avisos).
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C3 · un recordatorio no desplaza un correo»
- **C4** · Dado un lead `escritura` igual al fixture de entrada de RF-53 de `secuencia-escritura.test.ts` (califica,
  consentimiento `true`, sin `correo_estado`, sin `correo_secuencia`, creado hace 3 horas) pero con
  `correo_ultimo_envio` = hace 1 día, y su gemelo con `correo_ultimo_envio` = hace 2 días, con `ahora` = martes 10:00
  de Chile · Cuando corre `pasadaSecuenciaEscritura` · Entonces las claves encoladas son exactamente
  `["secuencia:<id del gemelo>:se-e1"]` y el primer lead no tiene ningún `PATCH` en `/rest/v1/leads?id=eq.<su id>`.
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-25 · C4 · la entrada a SE también espera 2 días desde el último correo»
- **C5** · Dado un lead `diagnostico` con `correo_secuencia = "s1"`, `correo_estado = "activo"`, `correo_paso = 3` y
  `correo_ultimo_envio` = hace 2 días y 1 hora (RN-25 lo deja pasar, RN-10 pide 3 días para `s1-e4`), y su gemelo con
  `correo_ultimo_envio` = hace 3 días, con `ahora` = martes 10:00 de Chile · Cuando corre la pasada de S1 · Entonces
  solo el gemelo recibe una salida con `carga.etiqueta = "s1-e4"`; el primero no tiene ninguna salida encolada.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C5 · los mínimos de RN-10 siguen valiendo»
- **C6** · Dado el mismo gemelo de C5 (`correo_paso = 3`, `correo_ultimo_envio` = hace 3 días) · Cuando corre la pasada
  de S1 con `ahora` = sábado 19-dic-2026 10:00 de Chile (`2026-12-19T13:00:00.000Z`) · Entonces no hay ningún `POST` a
  `/rest/v1/salidas` ni ningún `PATCH` a `/rest/v1/leads`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-25 · C6 · el horario hábil de RN-11 sigue valiendo»
- **C7** · Dado el cambio terminado · Cuando se busca quién usa la regla, desde la raíz del repo · Entonces:
  (a) `grep -rl "puedeRecibirMarketing" src/lib/correos --include=*.ts` lista `src/lib/correos/frecuencia.ts`,
  `src/lib/correos/secuencia-escritura.ts` y al menos uno de `src/lib/correos/secuencia-diagnostico.ts` o
  `src/lib/correos/motor.ts` (además de los tests);
  (b) `grep -n "MINIMO_ENTRE_CORREOS_MS" src/lib/correos/secuencia-escritura.ts` no imprime nada;
  (c) `grep -nE "correos/frecuencia|puedeRecibirMarketing" src/lib/recordatorios.ts src/lib/avisos.ts` no imprime nada
  (los recordatorios y los avisos nunca se posponen por esta regla, RN-08).
  · **Verifica:** los tres `grep` de arriba, y `pnpm vitest run src/lib/recordatorios.test.ts src/lib/correos/secuencia-escritura.test.ts`
  con todas sus pruebas en verde (las que ya existían, sin cambiar sus expectativas).

## 6. Riesgos y supuestos

- **Riesgo de datos:** esta pieza no escribe nada nuevo en la base: solo decide **no** encolar. Pero S1 está en
  producción con 7 correos (`issue.md:16`) y un correo enviado no se deshace: un error que devuelva siempre `false` deja
  a todos sin correo, y uno que devuelva siempre `true` deja pasar dos correos seguidos. C1 fija los dos bordes y C2, C4
  y C5 los dos lados en cada secuencia. Nada se escribe en HubSpot ni en n8n.
- **Riesgo de concurrencia:** `POST /api/salidas/pendientes` corre la pasada de SE y la de S1 una tras otra; cada una lee
  `leads` al empezar y filtra por su oferta, así que una misma fila no llega a las dos en la misma pasada. Si una pasada
  se cruzara con la siguiente, el mismo correo repite su clave (`secuencia:<id>:<código>`) y la cola no lo duplica
  (RF-44).
- **Nivel esperado:** el script da `bajo` para estos archivos (`src/lib/correos/**` no está en
  `riesgo.reglas_proyecto`); por juicio, **medio** (skill `plataforma-automatizacion`: cambia cuándo la cola recibe un
  correo de producción). La tanda entera sale **alta** por la migración del bloque 1 (`supabase/migrations/**`). Lo
  subiría tocar `src/lib/salidas.ts` (medio), `n8n/workflows/**` o `n8n/codigo/**` (alto).
- **S1** · «Por persona» = una fila de `leads` por email, así que `correo_ultimo_envio` suma las dos ofertas y todas las
  secuencias de esa persona (`20261128200000_leads.sql:8`; `20261214120000_embudo_escritura.sql:4`).
- **S2** · Toda secuencia de marketing deja `correo_ultimo_envio` al encolar: SE ya lo hace (`secuencia-escritura.ts:232`);
  S1 lo hará con el modelo de RF-53 (Spec RF-61) y la migración del bloque 1 copia `iapro_email_ultimo_envio`
  (`issue.md:16`), así que nadie que ya recibió un correo de S1 con el motor viejo queda con el reloj en cero.
- **S3** · «2 días» = 48 horas corridas desde el último envío encolado, con el borde exacto permitido (`>=`), igual que
  el caso `C8` de SE que ya está en verde (`secuencia-escritura.test.ts:278–293`) y los «días corridos» de RN-10.
- **S4** · Una fecha que no se puede leer se ignora, como hoy en SE (`secuencia-escritura.ts:190`); Postgres guarda
  `timestamptz`, así que en la práctica no ocurre.
- **S5** · El boletín de S4 guardará su envío en `boletin_ultimo_envio` (diseño §4, línea 136) y no en
  `correo_ultimo_envio`; por eso la función recibe una lista de fechas y la tanda C suma esa columna a la lista.
- **S6** · Los avisos `aviso_cita` de la demo (RF-48) son de servicio, como los recordatorios (`src/lib/avisos.ts:4–5`,
  RN-08): no cuentan para RN-25.

## 7. Preguntas abiertas

- P1 · La recepción nombra el bloque 3 «frecuencia y copia al CRM», pero la salida `crm` que copia las `iapro_email_*`
  es texto de RF-61 («cada cambio de estado encola una salida `crm` que las escribe»), que es entera del bloque 1; esta
  spec la deja ahí y la spec INT-1 debería probar que esa copia existe · **Bloquea:** no · **Se resuelve con:** Spec
  §2.7 RF-61 (línea 204) y la tabla «Bloques de la tanda» de la recepción.
- P2 · El nombre de la función de la pasada de S1 y su fixture de entrada los fija el bloque 1 (RF-61), que todavía no
  tiene spec; C2, C3, C5 y C6 se escriben con ese fixture cuando exista · **Bloquea:** no · **Se resuelve con:**
  `01-spec-RF-61.md` de esta tanda.

## 8. Fuera de la Spec

- Ninguno: el issue no pide para RN-25 nada que la Spec no cubra.
