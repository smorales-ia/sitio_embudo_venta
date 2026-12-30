# Spec · tarea 151 · RF-61 · Un solo motor de correo: S1 con su estado en Supabase

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #151 (tanda, bloque 1 de 4, base)
- **Versión:** spec rehecha con las «Respuestas» del issue (`issue.md:18-35`, DF-047). Las seis preguntas de RF-61
  quedaron contestadas y aplicadas; ninguna sigue abierta.

## 1. Objetivo
Hoy el estado de la secuencia S1 del Diagnóstico (7 correos, en producción) vive en propiedades de HubSpot. Con este
cambio pasa a `leads.correo_*` y `correo_eventos` de Supabase, y S1 sale por la cola de salida con el mismo motor que la
secuencia SE. Todo el correo queda en un solo lugar, que es la condición para los segmentos y la frecuencia de esta tanda.
Quien va a mitad de S1 sigue en su paso, y HubSpot queda como copia al día para que Sergio la mire.

## 2. Contexto (fuentes)
- **Spec RF-61** (§2.7). Su estado es `pendiente`: el mapa de esta copia la marca «retirada» porque el generador leía esa
  palabra dentro del texto, y eso ya se arregló en el PR #158 (**Respuesta:** issue.md §Respuestas RF-61 · P6). Junto a
  ella se leen:
  - la introducción de §2.7;
  - el aviso de §2.6 («RF-34 y RF-35 … retiradas al cerrar esa tanda, y RF-36 a RF-38 … siguen valiendo»);
  - TBD-20, que se cierra y pasa a RF-61;
  - §2.1.1: las opciones de las 9 propiedades y la nota «las escribe la cola y ninguna decisión las lee».
- Reglas de S1 que el motor nuevo conserva:
  - **RN-09**: quién entra; el celular nunca entra.
  - **RN-10**: mínimos de 2, 2, 3, 3, 4 y 7 días.
  - **RN-11**: de lunes a viernes, de 9:00 a 18:00, hora de Chile.
  - **RN-12**: el clic, el interés y su decaimiento; las aperturas solo se guardan.
  - **RN-13**: token `<id del lead>.<firma>` por uso. Es el id de HubSpot hasta RF-61 y el uuid de Supabase desde
    RF-61, como en RF-53. El PR #158 ya ajustó ese texto de la Spec (**Respuesta:** RF-61 · P3).
  - **RN-14**: agendar → `agendo`, con `correo_agendo_desde`; retirar el consentimiento → `baja`.
  - **RF-35**: el correo 1 deja 0 clics e `interes = frio`, y el correo 7 deja `terminado`.
- **RF-36, RF-37 y RF-38** (§2.6) siguen valiendo. Solo cambia dónde miden y escriben los eventos y la baja de S1.
- Modelo que se reutiliza:
  - **RF-53** (§6.6, `src/lib/correos/secuencia-escritura.ts`);
  - **RN-19**: una sola secuencia a la vez;
  - **RN-20**: la medición vive en Supabase;
  - **RF-44** (§6.3): la cola `salidas`, idempotente por `clave`, con 5 intentos; el destino `crm` lo entrega la app;
  - **RN-15** y **RN-16**.
- Reglas del proyecto:
  - **RO-02**: cada migración nueva entra como `pendiente` al registro `docs/brain/migraciones-aplicadas.md`.
  - **RO-04**.
  - **RO-06**: primero se encola y después se marca; las pruebas cubren un fallo en cada escritura intermedia y su
    reintento.
- **Respuestas del responsable** (`issue.md` §Respuestas), que mandan sobre la versión anterior de esta spec:
  - **RF-61 · P1**: la copia del estado la hace la app una sola vez. Lee HubSpot con el adaptador del CRM y escribe con
    la función de la migración. Sergio no exporta ningún CSV (decisión D8).
  - **RF-61 · P2**: `iapro_email_ultima_apertura` no se congela. La migración agrega `correo_ultima_apertura` y la cola
    la copia a HubSpot. Es solo referencia: ninguna decisión la lee (RN-12).
  - **RF-61 · P4** y **RN-25 · P1**: la copia al CRM es texto de RF-61 y se queda entera en este bloque.
  - **RF-61 · P5**: las tandas B y C son los issues #152 y #153.
  - **RN-25 · P2**: RN-25 escribe sus pruebas con el fixture que fija este bloque (C9).
  - **INT-1 · P1**: basta con que la migración se aplique antes de mezclar a `main`, y queda anotada en el registro
    (RO-02). El código puede llegar antes sin romper nada.
- Diseño (supuesto del issue; manda la Spec): `docs/campana-marketing/01-diseno-construccion.md`, en estas partes:
  - §0: D1, D2, D4, D6 y D8;
  - §1: «Regla de la tanda A»;
  - §2;
  - §4: columnas nuevas y «Copia al CRM»;
  - §9 y §10.
- Plan: `docs/campana-marketing/02-plan-construccion-tandas.md` §4 «Tanda A» y §6, fila A.
- Issue #151, «Notas» (`issue.md:16`):
  - no cambia ni un texto ni un tiempo de S1;
  - la migración copia el estado por email antes de que el motor nuevo decida;
  - lo común se extrae a `src/lib/correos/motor.ts`;
  - no hay ruta, workflow ni propiedad nuevos;
  - RF-34 y RF-35 se retiran con sus pruebas.
- Skills de proyecto:
  - `plataforma-datos`: Supabase va primero; el email nunca va en la URL; un valor de selección que no es opción hace
    fallar el upsert entero.
  - `plataforma-automatizacion`: la app decide y n8n transporta; la guardia `n8n-sin-negocio.test.ts` vigila;
    `salidas.ts` no importa HubSpot ni un adaptador concreto.

## 3. Alcance
**SÍ**
- Migración `supabase/migrations/20261230120000_campana_segmentos.sql`. Solo agrega:
  - 6 columnas de `leads`: `correo_ultima_apertura` (**Respuesta:** RF-61 · P2) y las 5 del diseño §4 (`asistio`,
    `asistio_en`, `asistio_aviso_en`, `correo_pausado_en` y `boletin_ultimo_envio`);
  - el trigger `leads_crm_cambio` rehecho, con sus 18 condiciones de hoy y 9 de correo;
  - la función `public.importar_estado_s1(p_filas jsonb)`, que copia el estado de S1 a `leads` por email;
  - la fila única de `salidas` que pide esa copia (tipo `importar_estado_s1`).
- La fila `pendiente` de esa migración en `docs/brain/migraciones-aplicadas.md` (RO-02).
- **Copia del estado de S1, una vez y antes de que el motor decida** (**Respuesta:** RF-61 · P1). La pasada `crm` de la
  cola entrega una sola vez la salida `importar_estado_s1`:
  - lee de HubSpot, con el adaptador, el estado de S1 de cada contacto: las 8 propiedades de estado más la última
    apertura;
  - se lo pasa a la función de la migración, que lo escribe por email en `leads`.
- **Motor de S1 sobre Supabase**: `pasadaSecuenciaDiagnostico(deps)` en `src/lib/correos/secuencia-diagnostico.ts`.
  - `deps` es el de `pasadaSecuenciaEscritura` (`supabase`, `sitio`, `secreto`, `ahora`, `fetchImpl`, `sleep`, `logger`)
    más `importacionS1Hecha: boolean`. Sin la copia del estado de S1, no decide nada.
  - Lee los leads con una sola petición a `leads`, con `citas(...)` incrustado, igual que SE.
  - Mantiene la entrada, los pasos, los mínimos, el horario hábil, las transiciones y el interés de hoy. Los tokens se
    firman con el uuid del lead (RN-13).
  - Arma los correos con los textos de `src/content/email-s1.ts`, sin cambios.
  - Cada correo sale como `correo` de tipo `secuencia`, con etiqueta y código `s1-e<n>`.
- `manejarPendientesSalidas` (`src/lib/salidas.ts`), después de la pasada `crm`:
  - lee el estado de la salida `crm:importar_estado_s1`;
  - llama a `pasadaSecuenciaDiagnostico` con `importacionS1Hecha = true` solo si esa salida está `hecha`.
- Lo común de S1 y SE pasa a `src/lib/correos/motor.ts`:
  - el horario hábil;
  - el decaimiento del interés y el interés tras un clic;
  - el clic que no cuenta;
  - el tipo de evento de Brevo.

  Las dos secuencias lo usan, y `src/lib/email/secuencia.ts` se borra.
- **Copia al CRM**: el adaptador de HubSpot escribe las 9 propiedades `iapro_email_*` e `iapro_interes` desde
  `leads.correo_*` (**Respuesta:** RF-61 · P2 y P4).
  - Solo escribe valores que son opción en HubSpot.
  - La pasada `crm` le pasa esas columnas.
- **RF-36 sobre Supabase**: un evento de Brevo con etiqueta `s1-e<n>` se mide como los de SE (`correo_eventos`, clics,
  interés, y salida por rebote, queja o baja). Además, una apertura deja `correo_ultima_apertura`. Ningún evento lee ni
  escribe en HubSpot.
- **RF-37 sobre Supabase**:
  - con un token del uuid del lead (correos nuevos), la baja se escribe en Supabase con el código `s1-e<n>`;
  - con un token del id numérico de HubSpot (correos ya enviados), se busca el email del contacto y la baja se escribe
    en el lead de Supabase.
- **Retiro de RF-34 y RF-35**: se borran sus dos Route Handlers, sus funciones de `rutas.ts` y sus pruebas, y sus filas
  salen de `README.md`.
- **Fixture para RN-25** (**Respuesta:** RN-25 · P2): `secuencia-diagnostico.test.ts` define en su nivel superior
  `filaLeadS1(ahora, cambios?)`. Devuelve la fila de C9 tal como la entrega PostgREST, con `citas: []`, y el bloque 3 la
  reutiliza.

**NO**
- No se toca ni un texto, asunto, variante ni tiempo de S1: `src/content/email-s1.ts` queda igual, incluido el
  comentario de su línea 5 (issue «Notas»; diseño D6).
- No se crea ninguna ruta, ningún workflow de n8n y ninguna propiedad ni opción de HubSpot (Spec §2.7; D4, D8).
- No se tocan:
  - `n8n/workflows/pruebas/embudo-email-envios.json`;
  - `n8n/codigo/email-envios.mjs`;
  - su prueba de copia `src/lib/email/n8n.test.ts` (RF-39).

  Despublicar ese workflow es un paso de Sergio en la última tanda (diseño §9.2; plan §4 «Lo que no se rompe»).
- Los segmentos `s2`, `s3`, `s4` y `ninguna`, y el paso de `s1` a `s3` al terminar, son RF-62 y RN-24 (bloque 2 de esta
  tanda, `01-spec-RF-62.md` y `01-spec-RN-24.md`). Aquí el correo 7 deja `terminado`, como hoy.
- La pasada de segmentos y su comportamiento cuando faltan las columnas nuevas son de RF-62 (**Respuesta:** INT-1 · P1).
- La regla de un correo cada 2 días, sumando segmentos y ofertas, es RN-25 (bloque 3 de esta tanda, `01-spec-RN-25.md`).
  Aquí rigen solo los mínimos propios de S1 (RN-10).
- RF-63 a RF-66, RN-26 y RN-27 no son requisitos de #151 (`issue.md:14`); el plan los asigna a las tandas B (#152) y
  C (#153) (**Respuesta:** RF-61 · P5). Las 5 columnas del diseño §4 se crean aquí, pero en este bloque nada las lee ni
  las escribe.
- RF-38 (`/agendar`) no cambia: el token numérico se sigue resolviendo en HubSpot, y el del uuid, en Supabase.
- No se tocan:
  - `src/app/api/email/brevo/route.ts` y `src/app/api/email/baja/route.ts`;
  - `src/app/agendar/page.tsx`;
  - `src/lib/email/token.ts`, `src/lib/hubspot.ts` y `src/lib/registroLead.ts`;
  - las migraciones existentes;
  - los recordatorios de la cita (§2.4).
- No se tocan la Spec (`docs/_md/`) ni su mapa: RN-13 ya está corregida (**Respuesta:** RF-61 · P3) y el estado de las
  filas lo cambia una sesión local al cerrar la tanda (**Respuesta:** INT-1 · P2). Tampoco se tocan
  `docs/email/secuencia-s1.md` ni `docs/brain/infra-y-cuentas.md`.
- No hay dependencias nuevas.
- SE no se refactoriza. Solo pasa a importar lo común desde `motor.ts` y a aceptar el código `s1-e<n>` en la medición y
  en la baja; una apertura de `se-e<n>` sigue sin escribir en `leads`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `supabase/migrations/20261230120000_campana_segmentos.sql` | crear | 6 columnas, trigger `leads_crm_cambio` rehecho, función `importar_estado_s1`, fila de `salidas` de la importación, grants |
| `src/lib/migracion-campana-segmentos.test.ts` | crear | prueba de texto de la migración y del registro (C1 a C4) |
| `docs/brain/migraciones-aplicadas.md` | modificar | fila de la migración nueva: `pendiente`, con «—» (RO-02) |
| `src/lib/correos/motor.ts` | crear | reglas comunes de S1 y SE, con los nombres de las columnas de Supabase |
| `src/lib/correos/motor.test.ts` | crear | RN-11 y RN-12 sobre las reglas comunes (lo que hoy prueba `secuencia.test.ts`) |
| `src/lib/correos/secuencia-diagnostico.ts` | crear | `pasadaSecuenciaDiagnostico` y la decisión pura de S1 |
| `src/lib/correos/secuencia-diagnostico.test.ts` | crear | fixture `filaLeadS1` y C8 (a) a C15 |
| `src/lib/correos/secuencia-escritura.ts` | modificar | importa desde `motor.ts`; la medición y la baja aceptan el código `s1-e<n>`; una apertura de `s1-e<n>` deja `correo_ultima_apertura` |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | solo si un caso existente necesita otro import; su comportamiento no cambia |
| `src/lib/salidas.ts` | modificar | tipo `importar_estado_s1` en la pasada `crm`; columnas de correo en la lectura del lead; lectura del estado de la importación y llamada a `pasadaSecuenciaDiagnostico` |
| `src/lib/salidas.test.ts` | modificar | C6, C7, C8 (b) y C19 |
| `src/lib/salidas-rutas.test.ts` | modificar | solo si una prueba existente cuenta las llamadas a `fetch` y la lectura nueva del estado de la importación la mueve |
| `src/lib/integracion-cerebro.test.ts` | modificar | solo dos ajustes que exigen C6, C7, C1 y C19: en «C13 · una salida de negocio con el CRM sin pipeline espera pendiente», la lista `tipo=in.(…)` debe contener `upsert_contacto`, `negocio` y `mover_negocio` (la misma forma de `src/lib/salidas.test.ts`), y en «C9 · cada columna que la cola usa existe en las migraciones», el barrido lee también `supabase/migrations/20261230120000_campana_segmentos.sql`; ningún otro caso cambia |
| `src/lib/supabase.ts` | modificar | solo si `LeadRow` debe admitir números (`correo_paso`, `correo_clics`) |
| `src/lib/proveedores/crm.ts` | modificar | método opcional `estadoCorreoS1()` en `ProveedorCrm` |
| `src/lib/proveedores/hubspot-crm.ts` | modificar | `estadoCorreoS1()` y la copia de las 9 propiedades de correo en `upsertContacto` |
| `src/lib/proveedores/hubspot-crm.test.ts` | modificar | C5, C17 y C18 |
| `src/lib/email/rutas.ts` | modificar | quita RF-34 y RF-35; pasa RF-36 y RF-37 de S1 a Supabase; sin `iapro_email_*` ni `iapro_interes` |
| `src/lib/email/rutas.test.ts` | modificar | quita los `describe` de RF-34 y RF-35 y los casos de `manejarPendientesEmail`; rehace RF-36 y RF-37 de S1 (C20 a C23); RF-38 queda igual |
| `src/lib/email/secuencia.ts` | borrar | sus reglas pasan a `motor.ts` y a `secuencia-diagnostico.ts` |
| `src/lib/email/secuencia.test.ts` | borrar | sus casos pasan a `motor.test.ts` y a `secuencia-diagnostico.test.ts` |
| `src/app/api/email/pendientes/route.ts` | borrar | RF-34 retirada |
| `src/app/api/email/enviado/route.ts` | borrar | RF-35 retirada |
| `README.md` | modificar | quita las filas de `POST /api/email/pendientes` y `POST /api/email/enviado` (líneas 17 y 18) y la mención de la línea 65 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 151` y no se repiten abajo):
- **CE1**: el diff solo trae archivos de §4 y de la carpeta de la tarea.
- **CE2**: ninguna línea agregada trae un secreto.
- **CE3**: `brain:check` termina sin errores.
- **CE4**: no aplica, porque no se toca ninguna plantilla copia de producción.

**Datos de las pruebas**
- `AHORA`: martes 29-dic-2026, 13:00Z (las 10:00 en Chile).
- Lead de ejemplo: «Ana Prueba», `ana@empresa-prueba.cl`, empresa «Empresa Prueba», id
  `00000000-0000-4000-8000-000000000001`.
- Sitio: `https://sitio-prueba.cl`. Secreto: `secreto-de-prueba`.
- Supabase y HubSpot se simulan con `fetch`, y el reloj se inyecta.
- **Fixture `filaLeadS1(ahora, cambios?)`**, definido en el nivel superior de
  `src/lib/correos/secuencia-diagnostico.test.ts`. Devuelve la fila de Ana tal como la entrega PostgREST:
  - `oferta = diagnostico`, `calificacion = califica`, `consentimiento_marketing = true`;
  - `proceso_principal` y `tamano_empresa` válidos (`src/lib/lead.ts`);
  - `telefono = +56900000000`;
  - `citas: []`;
  - `correo_secuencia`, `correo_estado`, `correo_paso`, `correo_ultimo_envio`, `correo_ultimo_clic` e `interes` nulos;
  - `creado_en = ahora − 3 horas`.

  `cambios` pisa cualquiera de esos campos.

**Migración**
- **C1** · Dado el archivo `supabase/migrations/20261230120000_campana_segmentos.sql` · Cuando la prueba lee su texto ·
  Entonces trae `alter table public.leads` con `add column if not exists` de estas columnas:
  - `correo_ultima_apertura timestamptz`;
  - `asistio boolean`;
  - `asistio_en timestamptz`;
  - `asistio_aviso_en timestamptz`;
  - `correo_pausado_en timestamptz`;
  - `boletin_ultimo_envio timestamptz`.

  No contiene `drop table`, `drop column`, `delete from`, `truncate`, `create policy` ni `NEXT_PUBLIC`.
  · **Respuesta:** issue.md §Respuestas RF-61 · P2
  · **Verifica:** `src/lib/migracion-campana-segmentos.test.ts` › «C1 · seis columnas nuevas y nada se borra»
- **C2** · Dado el mismo archivo · Cuando la prueba lee su texto · Entonces trae:
  - `drop trigger if exists leads_crm_cambio on public.leads`;
  - un `create trigger leads_crm_cambio`, `after update on public.leads`, que ejecuta `public.leads_encolar_crm()`.

  Su `when` conserva las 18 condiciones `old.<col> is distinct from new.<col>` de
  `20261214120000_embudo_escritura.sql`:
  - nombre, telefono, empresa, paso_embudo y calificacion;
  - consentimiento_marketing y fecha_consentimiento;
  - rol, tamano_empresa, proceso_principal, plazo, operaciones_mes y mutuarias;
  - los 4 `utm_*` y etapa_venta.

  Y suma las 9 de correo: correo_secuencia, correo_paso, correo_estado, correo_ultimo_envio, correo_ultima_apertura,
  correo_ultimo_clic, correo_clics, correo_agendo_desde e interes.
  · **Respuesta:** issue.md §Respuestas RF-61 · P2
  · **Verifica:** `src/lib/migracion-campana-segmentos.test.ts` › «C2 · el trigger de copia suma las 9 columnas de correo»
- **C3** · Dado el mismo archivo · Cuando la prueba lee su texto · Entonces define
  `create or replace function public.importar_estado_s1(p_filas jsonb)`, con `set search_path = ''`. La función:
  - actualiza `public.leads` uniendo por `lower(email)`;
  - toca solo las filas con `correo_secuencia is null and correo_estado is null`;
  - escribe `correo_secuencia = 's1'` y las columnas `correo_paso`, `correo_estado`, `correo_ultimo_envio`,
    `correo_ultima_apertura`, `correo_ultimo_clic`, `correo_clics`, `correo_agendo_desde` e `interes`;
  - con `correo_estado` `baja` o `queja`, deja además `consentimiento_marketing = false`.

  El archivo trae también:
  - `revoke execute on function public.importar_estado_s1(jsonb) from public, anon, authenticated`;
  - `grant execute on function public.importar_estado_s1(jsonb) to service_role`.

  · **Respuesta:** issue.md §Respuestas RF-61 · P1 y P2
  · **Verifica:** `src/lib/migracion-campana-segmentos.test.ts` › «C3 · la copia es por email y nunca pisa un estado»
- **C4** · Dado el mismo archivo y `docs/brain/migraciones-aplicadas.md` · Cuando la prueba los lee · Entonces:
  - la migración inserta en `public.salidas` la fila `destino = 'crm'`, `tipo = 'importar_estado_s1'`,
    `clave = 'crm:importar_estado_s1'`, con `on conflict (clave) do nothing`;
  - el registro trae la fila `` `supabase/migrations/20261230120000_campana_segmentos.sql` | pendiente | — ``.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `src/lib/migracion-campana-segmentos.test.ts` › «C4 · encola una sola importación y queda en el registro»

**Copia del estado de S1 (una vez, antes de que el motor decida)**
- **C5** · Dado HubSpot simulado con dos páginas de búsqueda:
  - página 1: `ana@empresa-prueba.cl`, con secuencia `s1`, paso `"3"`, estado `activo`, último envío `1766750400000`
    (milisegundos), última apertura `1766836800000`, clics `"1"` e interés `tibio`; trae además
    `paging.next.after = "1"`;
  - página 2: `beto@empresa-prueba.cl`, con estado `pendiente-raro`, que no es opción; sin `paging`.

  · Cuando se llama `estadoCorreoS1()` del adaptador de HubSpot · Entonces:
  - hace dos `POST https://api.hubapi.com/crm/v3/objects/contacts/search` con `Authorization: Bearer <token>`, el filtro
    `iapro_email_estado` `HAS_PROPERTY`, y en `properties` el email y las 9 propiedades `iapro_email_*` e
    `iapro_interes`;
  - el segundo `POST` lleva `after: "1"`;
  - devuelve un solo elemento, el de Ana: `email` en minúsculas, `paso: 3`, `estado: "activo"`, `ultimoEnvio` y
    `ultimaApertura` en ISO 8601, `clics: 1` e `interes: "tibio"`;
  - Beto no aparece.

  · **Respuesta:** issue.md §Respuestas RF-61 · P1 y P2
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C5 · lee el estado de S1 página por página y descarta valores que no son opción»
- **C6** · Dado:
  - una salida `crm` `importar_estado_s1` `pendiente` con 0 intentos;
  - un `ProveedorCrm` simulado cuyo `estadoCorreoS1()` devuelve el estado de Ana.

  · Cuando corre `manejarPendientesSalidas` con firma válida · Entonces, en este orden:
  1. `estadoCorreoS1()` se llama una sola vez.
  2. Un `POST <supabase>/rest/v1/rpc/importar_estado_s1` lleva el email solo en el cuerpo (`p_filas`), en ninguna URL.
  3. Un `PATCH` deja la salida `hecha`.

  El log trae `s1_importado` con cantidades y sin ningún email.
  · **Respuesta:** issue.md §Respuestas RF-61 · P1
  · **Verifica:** `src/lib/salidas.test.ts` › «C6 · la importación copia por email y cierra la salida»
- **C7** · Dado esa misma salida `pendiente` con 2 intentos · Cuando corre la pasada · Entonces:
  - con `crm = null`, o con un `ProveedorCrm` sin `estadoCorreoS1`: la salida sigue `pendiente` con 2 intentos, y no se
    llama la función;
  - con un `estadoCorreoS1()` que lanza: la salida queda con 3 intentos, y no se llama la función;
  - con la función respondiendo 503 dos veces: la salida queda con 3 intentos y no queda `hecha`;
  - con 4 intentos y un fallo: la salida queda `fallida`;
  - con la salida ya `hecha`: una pasada nueva no vuelve a llamar a `estadoCorreoS1()`.

  · **Verifica:** `src/lib/salidas.test.ts` › «C7 · sin CRM espera y un fallo suma un intento»
- **C8** · S1 no decide sin la copia hecha:
  - **(a)** Dado `filaLeadS1(AHORA)` · Cuando corre `pasadaSecuenciaDiagnostico` con `importacionS1Hecha = false`
    · Entonces el `fetch` simulado no recibe ninguna llamada y queda el log `s1_esperando_importacion`.
  - **(b)** Dado `manejarPendientesSalidas` con sitio y secreto, el lead de (a) disponible en la lectura de `leads` y la
    salida `crm:importar_estado_s1` en cada uno de estos casos: `pendiente`, `fallida`, sin fila, y con su lectura
    respondiendo 500 · Cuando corre la pasada · Entonces:
    - se hace un `GET` a `/rest/v1/salidas` filtrado por la clave `crm:importar_estado_s1`, después de la pasada `crm`;
    - en ninguno de los cuatro casos hay un `POST` a `/rest/v1/salidas` con clave `secuencia:%:s1-e%`;
    - con la salida `hecha`, sí hay uno, con clave `secuencia:<id>:s1-e1`.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C8 · S1 no decide sin la importación hecha» y
  `src/lib/salidas.test.ts` › «C8 · la cola le pasa a S1 el estado de la importación»

**Motor de S1 sobre Supabase** (en todos, `importacionS1Hecha = true`)
- **C9** · Dado `filaLeadS1(AHORA)`, y otra vez con `correo_secuencia = "s1"` (el segmento de RF-62 ya calculado) y
  `correo_estado` nulo · Cuando corre `pasadaSecuenciaDiagnostico` · Entonces, en los dos casos:
  - se hace un solo `GET` a `/rest/v1/leads`, con `citas(` en su `select`;
  - se encola una salida `destino = correo`, `tipo = secuencia`, con `clave = secuencia:<id>:s1-e1`;
  - su carga trae `destinatario = ana@empresa-prueba.cl` y `etiqueta = s1-e1`, y su `asunto`, `html` y `texto` son
    iguales a los que arma `armarCorreoS1(1, …)` con los datos de Ana;
  - la carga no contiene `+56900000000`;
  - después, un `PATCH` a `leads?id=eq.<id>` deja `correo_secuencia = s1`, `correo_paso = 1`,
    `correo_estado = activo`, `correo_ultimo_envio = AHORA`, `correo_clics = 0` e `interes = frio`;
  - por último, un `POST` a `correo_eventos` guarda `codigo = s1-e1`, `tipo = enviado`.

  · **Respuesta:** issue.md §Respuestas RN-25 · P2 (fixture del bloque 1)
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C9 · S1 con el estado en Supabase: entra y recibe s1-e1»
- **C10** · Dado `filaLeadS1(AHORA, cambios)`, con un solo cambio por caso:
  - `oferta = escritura`;
  - `calificacion = no_es_momento`;
  - `consentimiento_marketing = false`;
  - `citas: [{ estado: "agendada" }]`;
  - `citas: [{ estado: "hecha" }]`;
  - `creado_en = AHORA − 1 hora`;
  - `creado_en = AHORA − 8 días`;
  - `correo_estado = terminado`;
  - `correo_secuencia = se`.

  · Cuando corre la pasada · Entonces, en ninguno de los 9 casos, se encola una salida ni se escribe en `leads`.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C10 · RN-09 y RN-19: quién no entra»
- **C11** · Dado un lead con `correo_secuencia = s1`, `correo_estado = activo` y `correo_paso = n − 1`. Su
  `correo_ultimo_envio` va según el mínimo de RN-10 para el correo `n`: 2, 2, 3, 3, 4 y 7 días, para n = 2 a 7.
  · Cuando corre la pasada con `AHORA` 1 minuto antes de cumplir el mínimo, y otra vez justo al cumplirlo
  · Entonces:
  - la primera no encola nada;
  - la segunda encola `s1-e<n>` y deja `correo_paso = n`;
  - con `n = 7`, deja `correo_estado = terminado`;
  - con `correo_paso = 7`, no se encola nada.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C11 · RN-10: los mismos mínimos y el 7 termina»
- **C12** · Dado `filaLeadS1` · Cuando corre la pasada el sábado 26-dic-2026 a las 10:00 de Chile, y el martes
  29-dic-2026 a las 18:00 de Chile · Entonces ninguna de las dos hace un `GET`, un `POST` ni un `PATCH` a Supabase.
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C12 · RN-11: fuera del horario hábil no hace nada»
- **C13** · Dado un lead `s1` `activo` con `correo_paso = 1` y `correo_ultimo_envio` de 2 días antes
  · Cuando se encola `s1-e2` · Entonces:
  - el `html` contiene
    `https://sitio-prueba.cl/agendar?t=<firmarToken(id, "agendar", secreto)>&utm_source=email&utm_medium=s1&utm_campaign=secuencia-s1&utm_content=s1-e2`;
  - el `html` contiene también `https://sitio-prueba.cl/email/baja?t=<firmarToken(id, "baja", secreto)>`;
  - `cabeceras` es `List-Unsubscribe: <https://sitio-prueba.cl/api/email/baja?t=<token de baja>>` y
    `List-Unsubscribe-Post: List-Unsubscribe=One-Click`;
  - ninguna URL de la carga contiene `ana@empresa-prueba.cl` ni `Ana`.

  Aquí `id` es el uuid del lead.
  · **Respuesta:** issue.md §Respuestas RF-61 · P3
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C13 · RN-13: enlaces con token del lead y sus UTM»
- **C14** · Dado un lead `s1` `activo` con `correo_paso = 4`, en tres casos:
  - (a) con una cita `agendada`;
  - (b) con `consentimiento_marketing = false`;
  - (c) con `interes = caliente`, `correo_ultimo_clic` de 8 días antes y sin cita.

  · Cuando corre la pasada · Entonces:
  - (a) un `PATCH` con el filtro `correo_secuencia=eq.s1&correo_estado=eq.activo` deja `correo_estado = agendo` y
    `correo_agendo_desde = s1-e4`, y no se encola ningún correo;
  - (b) un `PATCH` deja `correo_estado = baja`, y no se encola ningún correo;
  - (c) un `PATCH` deja `interes = tibio`.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C14 · RN-14 y RN-12: agendar, retirar el consentimiento y el interés que baja»
- **C15** · Dado `filaLeadS1(AHORA)` · Cuando corre la pasada · Entonces:
  - (a) con el `POST` a `salidas` respondiendo 500: no hay `PATCH` a `leads` ni `POST` a `correo_eventos`, y queda el
    log `secuencia_no_encolada`, sin el email;
  - (b) con el encolado bien, el `PATCH` a `leads` respondiendo 500 y una segunda pasada con el mismo estado: la segunda
    pide la misma `clave = secuencia:<id>:s1-e1`, con `Prefer: resolution=ignore-duplicates`.

  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «C15 · RO-06: un fallo a mitad de camino no duplica el correo»
- **C16** · Dado el repositorio con el cambio
  · Cuando se corre `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'`
  · Entonces la salida está vacía.
  · **Verifica:** el comando, con salida vacía: los textos y los tiempos de S1 no cambian (issue «Notas»).

**Copia al CRM**
- **C17** · Dado una fila de `leads` con:
  - email;
  - `correo_secuencia = s1`, `correo_paso = 3` y `correo_estado = activo`;
  - `correo_ultimo_envio`, `correo_ultima_apertura` y `correo_ultimo_clic`;
  - `correo_clics = 2`, `correo_agendo_desde = null` e `interes = tibio`.

  · Cuando el adaptador de HubSpot hace `upsertContacto` · Entonces el cuerpo del batch upsert:
  - trae `iapro_email_secuencia: "s1"`, `iapro_email_paso: "3"`, `iapro_email_estado: "activo"`,
    `iapro_email_ultimo_envio`, `iapro_email_ultima_apertura`, `iapro_email_ultimo_clic` (las tres en ISO 8601),
    `iapro_email_clics: "2"` e `iapro_interes: "tibio"`;
  - no trae `iapro_email_agendo_desde`;
  - conserva las propiedades que hoy manda.

  · **Respuesta:** issue.md §Respuestas RF-61 · P2 y P4
  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C17 · encola la copia al CRM: escribe las propiedades de correo»
- **C18** · Dado tres filas:
  - una con `correo_secuencia = se` y `correo_estado = convertido`;
  - otra con `correo_secuencia = ninguna` y `correo_estado = baja`;
  - otra sin ninguna columna de correo.

  · Cuando el adaptador hace `upsertContacto` de cada una · Entonces:
  - la primera no envía ninguna propiedad `iapro_email_*` ni `iapro_interes`;
  - la segunda envía `iapro_email_secuencia: "ninguna"` e `iapro_email_estado: "baja"`;
  - la tercera no envía ninguna propiedad `iapro_email_*`;
  - ningún valor enviado está fuera de las opciones de Spec §2.1.1.

  · **Verifica:** `src/lib/proveedores/hubspot-crm.test.ts` › «C18 · solo valores que son opción en HubSpot»
- **C19** · Dado una salida `crm` `upsert_contacto` `pendiente` de un lead que no nace hecha · Cuando corre la pasada
  `crm` · Entonces:
  - el `GET` de la pasada pide, dentro de `leads(...)`, las 9 columnas: correo_secuencia, correo_paso, correo_estado,
    correo_ultimo_envio, correo_ultima_apertura, correo_ultimo_clic, correo_clics, correo_agendo_desde e interes;
  - el `upsertContacto` del `ProveedorCrm` simulado recibe esos valores.

  · **Respuesta:** issue.md §Respuestas RF-61 · P2
  · **Verifica:** `src/lib/salidas.test.ts` › «C19 · la pasada crm lleva el estado de correo al adaptador»

**RF-36 y RF-37 con S1 en Supabase**
- **C20** · Dado un evento de Brevo `click` de `ana@empresa-prueba.cl` con `tags: ["s1-e2"]`, enlace
  `https://sitio-prueba.cl/agendar?t=x` y `ts_event` 10 minutos después de su `correo_ultimo_envio`
  · Cuando llega a `manejarEventoBrevo` con el Bearer válido · Entonces:
  - un `POST <supabase>/rest/v1/rpc/lead_correo_por_email` lleva el email en el cuerpo;
  - un `POST` a `correo_eventos` guarda `codigo = s1-e2`, `tipo = clic`;
  - un `PATCH` a `leads` suma 1 a `correo_clics` y deja `correo_ultimo_clic` e `interes = caliente`;
  - la respuesta es 200, y ningún `fetch` va a `api.hubapi.com`.

  Con el mismo clic 1 minuto después del envío, no se escribe nada y la respuesta es 200.
  · **Verifica:** `src/lib/email/rutas.test.ts` › «C20 · un clic con etiqueta s1-e2 queda en Supabase»
- **C21** · Dado cinco eventos de Ana:
  - (a) `spam`, con `tags: ["s1-e3"]`;
  - (b) `hard_bounce`, con `tags: ["s1-e3"]`;
  - (c) `unsubscribed`, con `tags: ["s1-e3"]`;
  - (d) un `click` sin etiqueta `s1-e*` ni `se-e*`;
  - (e) `opened`, con `tags: ["s1-e3"]` y `ts_event` fijo.

  · Cuando llegan a `manejarEventoBrevo` · Entonces:
  - (a) guarda `correo_eventos` con tipo `queja`, y un `PATCH` sin condición de estado deja `correo_estado = queja` y
    `consentimiento_marketing = false`;
  - (b) el `PATCH` lleva `correo_estado=eq.activo` en el filtro y deja `rebote`;
  - (c) deja `baja` y `consentimiento_marketing = false`;
  - (d) responde 200 sin ningún `fetch`;
  - (e) guarda `correo_eventos` con `codigo = s1-e3` y tipo `apertura`, y un `PATCH` a `leads` deja solo
    `correo_ultima_apertura` con la fecha del evento en ISO 8601, sin tocar `correo_clics` ni `interes`.

  Ningún caso hace un `fetch` a `api.hubapi.com`.
  · **Respuesta:** issue.md §Respuestas RF-61 · P2 (caso e)
  · **Verifica:** `src/lib/email/rutas.test.ts` › «C21 · rebote, queja, baja y apertura de S1 quedan en Supabase»
- **C22** · Dado un lead S1 con `correo_paso = 3` y un token `firmarToken(<uuid del lead>, "baja", secreto)`
  · Cuando se llama `manejarBaja` · Entonces:
  - un `PATCH` a `leads?id=eq.<uuid>` deja `correo_estado = baja` y `consentimiento_marketing = false`;
  - un `POST` a `correo_eventos` guarda `codigo = s1-e3`, `tipo = baja`;
  - la respuesta es 200, sin llamadas a HubSpot.

  · **Verifica:** `src/lib/email/rutas.test.ts` › «C22 · RF-37: baja con el token de un correo nuevo»
- **C23** · Dado un token `firmarToken("101", "baja", secreto)` de un correo ya enviado por el motor viejo
  · Cuando se llama `manejarBaja` · Entonces:
  - (a) con HubSpot devolviendo el contacto 101 con email `ana@empresa-prueba.cl` y Supabase con su lead:
    - un `GET .../crm/v3/objects/contacts/101?` pide solo `email`;
    - luego `rpc/lead_correo_por_email` lleva el email en el cuerpo;
    - un `PATCH` al lead deja `baja` y `consentimiento_marketing = false`;
    - responde 200, sin ningún upsert a HubSpot;
  - (b) igual que (a), pero sin lead en Supabase: un upsert a HubSpot con exactamente
    `{ email, iapro_consentimiento_marketing: "false" }`, y responde 200;
  - (c) con HubSpot respondiendo 503: responde 502.

  · **Verifica:** `src/lib/email/rutas.test.ts` › «C23 · RF-37: baja con el token de un correo viejo»

**Retiro de RF-34 y RF-35**
- **C24** · Dado el repositorio con el cambio
  · Cuando se corre `test -e src/app/api/email/pendientes/route.ts || test -e src/app/api/email/enviado/route.ts || test -e src/lib/email/secuencia.ts || echo retiradas`
  · Entonces imprime `retiradas`.
  · **Verifica:** el comando y su salida.
- **C25** · Dado el repositorio con el cambio
  · Cuando se corre `grep -rnE "manejarPendientesEmail|manejarEnviadoEmail|/api/email/(pendientes|enviado)|@/lib/email/secuencia" src/lib src/app README.md`
  · Entonces la salida está vacía.
  · **Verifica:** el comando, con salida vacía.
- **C26** · Dado el repositorio con el cambio
  · Cuando se corre `grep -rlE "iapro_email_|iapro_interes" src --include=*.ts --include=*.tsx | sort`
  · Entonces imprime exactamente dos líneas: `src/lib/proveedores/hubspot-crm.test.ts` y
  `src/lib/proveedores/hubspot-crm.ts`.
  · **Verifica:** el comando y su salida (criterio de la Spec RF-61: «solo aparece en el adaptador del CRM»).
- **C27** · Dado el repositorio con el cambio
  · Cuando se corre `pnpm vitest run src/lib/email/rutas.test.ts src/lib/email/n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/correos/secuencia-escritura.test.ts src/lib/recordatorios.test.ts src/lib/salidas-rutas.test.ts`
  · Entonces todos pasan:
  - el `describe` «RF-38 · lead de /agendar» de `rutas.test.ts` queda igual;
  - la prueba de copia de `embudo-email-envios` (RF-39) y la guardia RN-15 siguen en verde;
  - SE (RF-53, RN-19 y RN-20) no cambia de comportamiento;
  - los recordatorios (§2.4) no cambian.

  · **Verifica:** el comando, con 0 fallos. Antes, `test -d node_modules || pnpm install --frozen-lockfile`.

## 6. Riesgos y supuestos
**Riesgo de datos** (irreversible en producción):
- La migración escribe en `leads` de producción cuando se aplica, antes de mezclar a `main` (**Respuesta:** INT-1 · P1;
  RO-02). La función solo copia a filas sin estado de correo, y nunca borra.
- El trigger rehecho suma una salida `crm` por cada cambio de correo, apertura incluida, y cada salida escribe en el
  único portal de HubSpot, que es el real. Un valor fuera de las opciones haría fallar el upsert entero: lo cubre C18.
- La pasada de S1 manda correos reales a personas reales. Un error en los mínimos o en la copia reenviaría un correo ya
  recibido: lo cubren C8 y C11.

**Riesgo de orden de despliegue:**
- Con la migración aplicada y el código viejo corriendo, la salida `importar_estado_s1` espera: la pasada vieja solo
  entrega `upsert_contacto`, `negocio` y `mover_negocio`.
- Con el código nuevo y la migración sin aplicar:
  - S1 espera, porque no hay fila de importación (C8 b);
  - pero la lectura de la pasada `crm` pediría `correo_ultima_apertura`, que todavía no existe. PostgREST respondería
    error y la pasada `crm` se saltaría entera, con su log; correo y redes seguirían (`src/lib/salidas.ts:385`).

  Por eso, en este bloque, el orden de INT-1 · P1 (la migración antes de mezclar a `main`) es obligatorio. En `dev` no
  pasa: Supabase solo tiene sus variables en production (skill `plataforma-datos`).
- Al desplegar el código nuevo, la primera pasada copia el último estado de HubSpot, y recién entonces S1 decide.
- `embudo-email-envios` sigue publicado hasta que Sergio lo despublique. Llama a rutas que ya no existen y recibe 404,
  así que no envía nada (plan §4). Hasta ese paso, puede terminar en error cada 10 minutos.
- En `dev` no hay `HUBSPOT_TOKEN`: la importación espera `pendiente` y S1 no envía nada en `dev` (C7 y C8).

**Riesgo de seguridad:**
- El email viaja solo en cuerpos (la RPC, la búsqueda y el batch), nunca en una URL.
- Los logs nuevos (`s1_importado`, `s1_esperando_importacion`) llevan cantidades e ids, nunca emails.
- `salidas.ts` sigue sin importar `hubspot.ts` ni un adaptador concreto (guardias C7 y C8 de `n8n-sin-negocio.test.ts`):
  llama a `estadoCorreoS1()` por la interfaz `ProveedorCrm`.

**Nivel esperado: alto.**
- Lo sube `supabase/migrations/20261230120000_campana_segmentos.sql` (`riesgo.reglas_proyecto`).
- Además son de nivel medio:
  - `src/lib/salidas.ts` y `src/lib/supabase.ts`;
  - `src/app/api/**`, con dos archivos borrados;
  - `src/lib/**/*hubspot*`, que además cambia qué se escribe en HubSpot (skill `plataforma-datos`);
  - un total de líneas que pasa el límite.
- El plan pide riesgo alto en toda la tanda (plan §1: «Riesgo alto siempre»).

**Supuestos**
- **S1 · Una migración SQL no puede leer HubSpot** (premisa medida, FA-48). Hoy el estado de S1 vive solo en el portal:
  - `src/lib/email/rutas.ts:226-251` lo busca con `buscarContactos`;
  - `src/lib/email/secuencia.ts:174-197` lo escribe con `upsertContact`.

  Por eso la migración define la copia por email y encola la salida que la pide, y la app lee HubSpot con su adaptador.
  Confirmado por **Respuesta:** RF-61 · P1.
- **S2 · Tokens.** Los correos nuevos de S1 firman el uuid del lead (RN-13 corregida, **Respuesta:** RF-61 · P3). Los
  tokens numéricos de correos ya enviados siguen valiendo en `/agendar` (RF-38, sin cambios) y en la baja (C23). Fuente:
  `src/lib/email/rutas.ts:99` (`esContactoHubspot`).
- **S3 · Quién escribe `correo_ultima_apertura`.** La respuesta P2 pide que «la cola la escriba» y que la propiedad siga
  al día en el CRM. Se lee así:
  - la medición de RF-36 escribe la columna con la fecha de cada apertura de `s1-e<n>` (C21 e), igual que hoy
    `src/lib/email/secuencia.ts:235` escribe la propiedad;
  - la salida `crm` la copia a `iapro_email_ultima_apertura` (C2, C17).
- **S4 · La pasada de S1 no lee la cola.** `pasadaSecuenciaDiagnostico` recibe `importacionS1Hecha` en vez de consultar
  `salidas`, porque RN-25 C3 (`01-spec-RN-25.md:119-122`) exige que la pasada de S1 no haga ningún `GET` a
  `/rest/v1/salidas`. La consulta la hace `manejarPendientesSalidas` (C8 b).
- **S5 · Entrada con o sin segmento.** La entrada a S1 acepta `correo_secuencia` nulo (este bloque, sin segmentos) o
  `s1` (ya calculado por RF-62), siempre con `correo_estado` nulo (C9). Así calzan este bloque y `01-spec-RN-24.md` S6.
- **S6 · Leads de SE.** La copia no escribe propiedades de correo cuando `correo_secuencia = se`, por dos razones:
  - las opciones de `iapro_email_secuencia` (`s1 · s2 · s3 · s4 · ninguna`) no incluyen `se`, y las de
    `iapro_email_estado` no incluyen `convertido` (Spec §2.1.1);
  - el estado de SE vive solo en Supabase (RF-53).
- **S7 · `asistio` no dispara la copia.** El diseño §4 la nombra, pero no tiene propiedad en HubSpot (Spec §2.1.1:
  «la asistencia … se guarda en Supabase (RF-63)»).
- **S8 · Eventos sin etiqueta.** Un evento de Brevo sin etiqueta `s1-e*` ni `se-e*` se acusa con 200 y no se escribe
  (RF-36: «lo demás se acusa con 200 sin escribir»). Los correos del motor viejo ya iban con la etiqueta `s1-e<n>`
  (RF-39).
- **S9 · La cita que saca de S1** es una `agendada` o `hecha` en `citas` (RN-24 y RF-53), en vez de `iapro_cita_estado`.
  Las dos ofertas escriben en `citas` desde RF-47 (`src/lib/calendly-webhook.ts:238`).
- **S10 · Contactos sin fila en `leads`.** Los que tienen estado de S1 en HubSpot pero no fila en `leads` (por ejemplo,
  los creados el 27-nov, antes de Supabase) no se crean. La función los cuenta en `sin_lead`, el log `s1_importado`
  muestra la cifra y Sergio la ve en la última tanda.

## 7. Preguntas abiertas
Ninguna. Las preguntas P1 a P6 de la versión anterior las contestó Sergio (`issue.md:20-25`) y están aplicadas arriba:
- P1 en C3, C5, C6 y S1;
- P2 en C1 a C3, C5, C17, C19, C21 (e) y S3;
- P3 en C13 y S2;
- P4 en §3 SÍ «Copia al CRM»;
- P5 en §3 NO;
- P6 en §2.

## 8. Fuera de la Spec
- Despublicar `embudo-email-envios` en el n8n **iapro** · **PRODUCCIÓN** y aplicar la migración en Supabase son pasos de
  Sergio en la última tanda (diseño §9.1 y §9.2), no de este bloque.
- Cambiar la columna «Estado» de RF-61, RF-34 y RF-35 en la Spec lo hace una sesión local al cerrar la tanda
  (**Respuesta:** INT-1 · P2), no este bloque.
- Poner al día `docs/email/secuencia-s1.md` y `docs/brain/infra-y-cuentas.md` (la fila de `embudo-email-envios`) con el
  motor nuevo: el issue no lo pide y no son fuente normativa.
