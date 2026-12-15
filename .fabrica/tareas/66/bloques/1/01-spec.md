# Spec · bloque 1/4 · migración y campo oferta (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-42 · C1». -->

- **Bloque:** 1/4 · **RF:** RF-42, RF-50 · **Base:** sí

---

<!-- 01-spec-RF-42.md -->
# Spec · tarea 66 · RF-42 · migración del cerebro y campo `oferta` (tanda A, bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 · **Bloque:** 1 «migración y campo oferta» (con RF-50)
- **Vuelta de specs:** rehecha con las «Respuestas» del issue (RF-42 · P1 y P2; RF-43 · P1 aplicada en C7).

## 1. Objetivo
Deja lista la base de datos para la segunda oferta (`escritura`): las columnas nuevas de `leads`, las seis tablas del
cerebro con RLS y los triggers (historial de `etapa_venta` y de `oferta` en `lead_eventos`, y cola `salidas` hacia el
CRM), y hace que `POST /api/lead` acepte `oferta` y las respuestas de esa oferta. Es para el servidor de la app y para
las tandas siguientes, que leen y escriben esas tablas. Una persona sigue siendo una sola fila por email: la oferta más
reciente que llega manda y el historial queda en `lead_eventos`. Un cuerpo sin `oferta` se guarda igual que hoy.

## 2. Contexto (fuentes)
- RF-42 (Spec §6.3, leída por el mapa; sin ⚠): la migración, sus columnas, tablas, RLS, triggers y `oferta` en
  `POST /api/lead`; «`toLeadRow` las escribe solo si vienen».
- Spec §6 (intro: «la oferta `diagnostico` no cambia de comportamiento») y §6.1 («El cerebro es Supabase», «Un solo CRM:
  HubSpot gratis, sin propiedades nuevas»).
- Spec §2.5 · RF-30 y RF-31 (orden Supabase → HubSpot, upsert por email con `on_conflict=email` y
  `resolution=merge-duplicates`, «RF-15 a RF-17 sin cambios», `lead_eventos` por trigger) · RF-15 (upsert en HubSpot).
- Diseño `docs/embudo-escritura/01-diseno-construccion.md`: §4.1 (columnas de `leads`), §4.2 (tablas y triggers),
  §12.3 (valores internos de las 4 preguntas), §13 (último párrafo: `POST /api/lead` solo cambia en aceptar `oferta` y
  las respuestas), §15 (seguridad). El issue pide usarlo como supuesto; si choca con la Spec, manda la Spec (cabecera del diseño).
- Issue #66, «Notas»: `oferta` opcional con default `diagnostico`; la llamada directa a HubSpot de RF-15 se mantiene;
  no se crea ninguna propiedad en HubSpot; la migración se prueba con su texto.
- **Respuestas** (issue.md §Respuestas):
  - RF-42 · P1: «basta así. Una fila por email; la oferta más reciente manda y el historial queda en lead_eventos» → C12, C15 y C16.
  - RF-42 · P2: «La tanda E suma la columna enlace a interacciones con su propia migración» → C10 y §3 NO.
  - RF-43 · P1: «el rol de la oferta escritura queda solo en Supabase. No se agregan opciones a la propiedad de rol en
    HubSpot» → C7.
- Skill `plataforma-datos`: una columna nueva va primero en la migración y después en `toLeadRow`; RLS activo sin
  políticas y `grant` a `service_role` en la migración; un valor que no existe en la propiedad de HubSpot hace fallar
  el upsert entero; sin propiedades nuevas (D3).
- Patrón de la migración: `supabase/migrations/20261128200000_leads.sql` (funciones `security definer`,
  `set search_path = ''`, `revoke` a `anon`/`authenticated`, `grant` a `service_role`, trigger `leads_evento_cambio`).

## 3. Alcance
**SÍ**
- Migración nueva `supabase/migrations/20261214120000_embudo_escritura.sql`, aditiva (`if not exists`), con:
  - en `leads`, las columnas de §4.1 del diseño con los tipos de la tabla de C8, y un `check` de `etapa_venta` con sus 7 valores (C9);
  - las tablas `citas`, `salidas`, `correo_eventos`, `publicaciones`, `interacciones` y `conversiones` con las
    columnas, llaves únicas y listas cerradas de §4.2 del diseño; `interacciones` sin columna `enlace` (C10);
  - RLS activo en las seis, sin ninguna política, sin acceso para `anon`/`authenticated` y con `grant` a `service_role` (C11);
  - `lead_eventos` con las columnas `etapa_venta` y `oferta`, y el trigger de historial que también registra los
    cambios de las dos (C12);
  - un trigger de `leads` que encola una fila `salidas` (`destino = 'crm'`, `tipo = 'upsert_contacto'`) al crear un
    lead y al cambiar una columna que el CRM debe saber, idempotente por `clave` (C13);
  - solo agrega: nada se borra ni se altera de lo existente (C14);
  - `leads` sigue con una sola fila por email: ninguna llave única nueva en `leads` (C16).
- `leadSchema` (`src/lib/lead.ts`) acepta `oferta` (`diagnostico` · `escritura`, opcional, sin valor por defecto en
  zod) y `respuestasEscritura` `{ rol, operaciones, mutuarias, plazo }` con los valores internos de §12.3 del diseño,
  exportados como constantes junto a `ROLES`/`PLAZOS` para que la tanda B las reutilice (C1–C4).
- `toLeadRow` (`src/lib/supabase.ts`) escribe `oferta`, `rol`, `operaciones_mes`, `mutuarias` y `plazo` de la oferta
  solo si vienen; sin `oferta` la fila es la de hoy (C5, C6).
- Con oferta `escritura`, la llamada directa a HubSpot (RF-15) sigue saliendo, pero sin las respuestas de la oferta (C7).
- Dos registros seguidos del mismo email con ofertas distintas van al mismo upsert por email y el último lleva su
  oferta (C15).

**NO**
- La vista `embudo_metrica` y `docs/embudo-escritura/metrica.md` (→ #66 · RF-50 de esta tanda, `01-spec-RF-50.md` · Spec §6.4).
  Va en la misma migración, pero su criterio y su prueba son de RF-50.
- Armar o entregar las salidas, la regla «nace `hecha` si `hubspot_sincronizado = true` y se reintenta si `false`»,
  la columna `salidas.id_externo`, `src/lib/salidas.ts`, `POST /api/salidas/*` y el workflow `embudo-salidas`
  (→ #66 · RF-44 de esta tanda, bloque 3 · Spec §6.3). RF-44 puede completar el trigger de C13 y la tabla `salidas`
  sin quitarles lo que C10 y C13 exigen.
- El caso de RN-16 en `registroLead.test.ts` («con oferta escritura y HubSpot caído…») (→ #66 · RN-16 de esta tanda, bloque 3 · Spec §6.3).
- Los adaptadores `src/lib/proveedores/` (→ #66 · RF-43 de esta tanda, bloque 2 · Spec §6.3).
- La columna `enlace` de `interacciones`: la suma la tanda E con su propia migración (issue.md §Respuestas RF-42 · P2 ·
  Spec §6.9 RN-23; la tanda E aún no tiene issue).
- La columna `crm_negocio_id` (RF-51, Spec §6.5) y la función `interacciones_purgar()` con su `grant delete` (RN-23,
  Spec §6.9): son de las tandas C y E, que aún no tienen issue; no las pide RF-42.
- Las preguntas, sus títulos y etiquetas, la calificación RN-17 (`src/lib/ofertas/escritura.ts`), `Funnel.tsx`, el
  cuerpo que manda `/empezar` y las pantallas `/escritura/*` (RF-45, RF-46, RN-17 · Spec §6.4: tanda B, aún sin issue).
- Cambiar `src/lib/hubspot.ts`, `src/lib/registroLead.ts`, `src/lib/calificacion.ts`, `src/app/api/lead/route.ts`
  o `supabase/migrations/20261128200000_leads.sql`: no hace falta para cumplir los criterios.
- Una propiedad u opción nueva en HubSpot (`iapro_oferta`, opciones de `iapro_rol`) (Spec §6.1, D3; issue.md
  §Respuestas RF-43 · P1).
- Aplicar la migración en el proyecto de producción: lo hace el responsable en la última tanda (diseño §17,
  `docs/embudo-escritura/06-videos-y-sesiones.md`). La fábrica nunca habla con `<ref>.supabase.co`.
- Un `check` sobre `leads.oferta` (S4), índices de rendimiento, `pg_cron`, dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `supabase/migrations/20261214120000_embudo_escritura.sql` | crear | columnas de `leads`, 6 tablas con RLS, `lead_eventos.etapa_venta` y `lead_eventos.oferta`, triggers de historial y de cola `crm` (la vista es de RF-50) |
| `src/lib/migracion-escritura.test.ts` | crear | prueba de texto de la migración: C8–C14 y C16 |
| `src/lib/lead.ts` | modificar | `oferta`, `respuestasEscritura` y las constantes de valores de §12.3 en `leadSchema` |
| `src/lib/lead.test.ts` | modificar | C1–C4 |
| `src/lib/supabase.ts` | modificar | `toLeadRow` con `oferta` y las respuestas de la oferta |
| `src/lib/supabase.test.ts` | modificar | C5, C6 |
| `src/lib/registroLead.test.ts` | modificar | C7, C15 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no hay plantillas de producción).

**Del cambio** (valores de ejemplo inventados; ninguno es de una persona real):

- **C1** · Dado el cuerpo `{ email: "cliente.prueba@estudio-prueba.cl", paso: "preguntas", oferta: "escritura",
  calificacion: "califica", respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" } }`
  · Cuando se llama `leadSchema.safeParse(cuerpo)` · Entonces `success` es `true`, `data.oferta` es `"escritura"` y
  `data.respuestasEscritura` es igual a `{ rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" }`.
  · **Verifica:** `src/lib/lead.test.ts` › «C1 · leadSchema acepta oferta y respuestas de escritura»
- **C2** · Dado `oferta: "escritura"` y, por turno, cada valor de §12.3 del diseño —`rol`: `titular`, `abogado`,
  `procurador`, `otro`; `operaciones`: `1-5`, `6-15`, `16-40`, `41+`, `ninguna`; `mutuarias`: `si`, `a_veces`, `no`;
  `plazo`: `este_mes`, `1-3_meses`, `explorando`— y, aparte, los valores fuera de tabla `rol: "dueno"`,
  `operaciones: "100"`, `mutuarias: "tal_vez"` y `plazo: "3-6_meses"` · Cuando se llama `leadSchema.safeParse` con cada uno
  · Entonces cada valor de la tabla da `success: true`, y cada valor fuera de tabla da `success: false` con
  `erroresPorCampo(error)` que trae la clave `respuestasEscritura.<campo>` de ese campo.
  · **Verifica:** `src/lib/lead.test.ts` › «C2 · cada respuesta de escritura acepta solo los valores de la tabla»
- **C3** · Dado un cuerpo sin `oferta` —el `contactoValido` de la prueba y `{ email: "ana@empresa.cl", paso: "preguntas",
  respuestas: { rol: "dueno", tamano: "1", proceso: "ventas", plazo: "explorando" } }`— y, aparte, el mismo cuerpo de
  preguntas con `respuestasEscritura: { rol: "titular" }` y sin `oferta` · Cuando se llama `leadSchema.parse` · Entonces
  ninguno falla, en ninguna salida existe la clave `oferta` (`"oferta" in data === false`) ni la clave
  `respuestasEscritura` (se ignora sin `oferta: "escritura"`, igual que un campo desconocido hoy), y las pruebas de
  `describe("leadSchema (POST /api/lead)")` que ya existen siguen pasando sin cambios.
  · **Verifica:** `src/lib/lead.test.ts` › «C3 · sin oferta leadSchema no cambia»
- **C4** · Dado el cuerpo mínimo `{ email: "ana@empresa.cl", paso: "agendado" }` con `oferta: "otra"` y, aparte, con
  `oferta: "diagnostico"` · Cuando se llama `leadSchema.safeParse` · Entonces con `"otra"` da `success: false` y
  `erroresPorCampo(error)` trae la clave `oferta`; con `"diagnostico"` da `success: true` y `data.oferta === "diagnostico"`.
  · **Verifica:** `src/lib/lead.test.ts` › «C4 · oferta acepta solo diagnostico y escritura»
- **C5** · Dado el `Lead` `{ email: "cliente.prueba@estudio-prueba.cl", paso: "preguntas", oferta: "escritura",
  calificacion: "califica", respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" } }`
  · Cuando se llama `toLeadRow(lead, ahora)` · Entonces devuelve exactamente (`toEqual`) `{ email: "cliente.prueba@estudio-prueba.cl",
  paso_embudo: "preguntas", calificacion: "califica", oferta: "escritura", rol: "titular", operaciones_mes: "6-15",
  mutuarias: "si", plazo: "este_mes" }`.
  · **Verifica:** `src/lib/supabase.test.ts` › «C5 · toLeadRow con oferta escritura»
- **C6** · Dado los dos `Lead` sin `oferta` de las pruebas actuales de `toLeadRow` y, aparte, `{ email: "ana@empresa.cl",
  paso: "agendado", oferta: "diagnostico" }` · Cuando se llama `toLeadRow` · Entonces en los dos primeros la fila no
  tiene la clave `oferta` (la columna queda en su default `diagnostico` en la base) y las dos pruebas actuales de
  `describe("toLeadRow")` pasan sin cambios; en el tercero la fila es `{ email: "ana@empresa.cl", paso_embudo: "agendado", oferta: "diagnostico" }`.
  · **Verifica:** `src/lib/supabase.test.ts` › «C6 · sin oferta sigue siendo diagnostico»
- **C7** · Dado el `Lead` de C5, `fetchPorHost({ supabase: [201, 201], hubspot: [200] })` y token `"pat-123"` · Cuando se
  llama `registrarLead` · Entonces responde `{ status: 200, guardadoEnSupabase: true, guardadoEnHubSpot: true }`, el
  orden de llamadas es `["supabase", "hubspot", "supabase"]`, el cuerpo del primer upsert a Supabase trae `oferta:
  "escritura"`, `rol: "titular"`, `operaciones_mes: "6-15"`, `mutuarias: "si"` y `plazo: "este_mes"`, y las
  `properties` del cuerpo enviado a `HUBSPOT_UPSERT_URL` traen `iapro_paso_embudo: "preguntas"` e
  `iapro_calificacion: "califica"` pero ninguna de las claves `iapro_rol`, `iapro_plazo`, `iapro_tamano_empresa`,
  `iapro_proceso_principal` ni `iapro_oferta`, y ningún valor `"titular"`, `"6-15"` ni `"si"`.
  · **Respuesta:** issue.md §Respuestas RF-43 · P1 (el rol de la oferta queda solo en Supabase)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C7 · con oferta escritura las respuestas van a Supabase y no a HubSpot»

Los criterios C8–C14 y C16 se prueban leyendo el texto de la migración con `readFileSync` (como
`src/lib/supabase-despierto.test.ts` lee su JSON), en minúsculas y con los espacios y saltos de línea seguidos reducidos
a un espacio; «bloque de la tabla X» = el texto desde `create table if not exists public.X (` hasta el `);` que lo cierra;
«sentencia» = el texto entre dos `;` seguidos (sin contar los `;` dentro de un cuerpo `$$ … $$`); «llave única en `x`» =
el bloque contiene `unique (x)` o la definición de la columna `x` (desde su nombre hasta la coma siguiente) contiene `unique`.

- **C8** · Dado el archivo `supabase/migrations/20261214120000_embudo_escritura.sql` · Cuando la prueba lo lee · Entonces
  contiene `alter table public.leads` y, para cada fila de esta tabla, la cadena `add column if not exists <columna> <tipo>`:

  | Columna | Tipo |
  |---|---|
  | `oferta` | `text not null default 'diagnostico'` |
  | `etapa_venta`, `operaciones_mes`, `mutuarias`, `correo_secuencia`, `correo_estado`, `interes`, `correo_agendo_desde`, `saas_cuenta_id`, `saas_plan` | `text` |
  | `correo_paso`, `correo_clics` | `int` |
  | `correo_ultimo_envio`, `correo_ultimo_clic` | `timestamptz` |

  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C8 · leads suma oferta, etapa_venta y las columnas del diseño»
- **C9** · Dado el mismo texto · Cuando la prueba busca la sentencia que contiene `check` y `etapa_venta` · Entonces
  existe y contiene `etapa_venta in (` y cada uno de `'lead'`, `'calificado'`, `'demo_agendada'`, `'demo_hecha'`,
  `'prueba'`, `'cliente'` y `'perdido'`; el texto no contiene `etapa_venta text not null` (la columna admite vacío: los
  leads de hoy no tienen etapa).
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C9 · etapa_venta solo admite sus siete valores»
- **C10** · Dado el mismo texto · Cuando la prueba extrae el bloque de cada tabla nueva · Entonces existen los seis
  bloques, cada uno contiene `primary key`, y cada uno contiene sus columnas, sus llaves y sus listas cerradas:

  | Tabla | Columnas (cada nombre aparece en el bloque) | Además, en el bloque |
  |---|---|---|
  | `citas` | `lead_id`, `oferta`, `proveedor`, `id_externo`, `inicio`, `estado`, `enlace`, `reprogramar`, `reservada_en` | `references public.leads`; llave única en `id_externo`; `check (estado in (` con `'agendada'`, `'cancelada'`, `'hecha'` |
  | `salidas` | `destino`, `tipo`, `lead_id`, `carga`, `clave`, `estado`, `intentos`, `error`, `creado_en`, `hecha_en` | `references public.leads`; `carga jsonb`; `clave text not null`; llave única en `clave`; `default 'pendiente'`; `intentos int not null default 0`; `check (destino in (` con `'crm'`, `'correo'`, `'social'`; `check (estado in (` con `'pendiente'`, `'hecha'`, `'fallida'` |
  | `correo_eventos` | `lead_id`, `codigo`, `tipo`, `enlace`, `en` | `references public.leads`; `check (tipo in (` con `'enviado'`, `'apertura'`, `'clic'`, `'rebote'`, `'queja'`, `'baja'` |
  | `publicaciones` | `red`, `video`, `texto`, `utm_content`, `enlace`, `programada_para`, `estado`, `id_externo`, `publicada_en` | `check (red in (` con `'instagram'`, `'facebook'`, `'linkedin'`; `check (estado in (` con `'borrador'`, `'programada'`, `'publicada'`, `'fallida'`, `'asistida'` |
  | `interacciones` | `red`, `tipo`, `id_externo`, `publicacion_id`, `usuario_externo`, `nombre_mostrado`, `texto`, `respuesta`, `respondida_en`, `creado_en` | `references public.publicaciones`; llave única en `id_externo`; `check (tipo in (` con `'comentario'`, `'mensaje'`; el bloque **no** contiene la palabra `enlace`, y el texto no contiene `alter table public.interacciones add column` |
  | `conversiones` | `saas`, `evento`, `id_externo`, `email`, `plan`, `recibido_en` | `unique (saas, evento, id_externo)`; `check (evento in (` con `'cuenta_creada'`, `'plan_contratado'`, `'cuenta_cancelada'` |

  · **Respuesta:** issue.md §Respuestas RF-42 · P2 (la columna `enlace` de `interacciones` la suma la tanda E con su migración)
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C10 · las seis tablas del cerebro con sus columnas y llaves»
- **C11** · Dado el mismo texto · Cuando la prueba busca los permisos · Entonces, para cada una de las seis tablas, hay
  `alter table public.<tabla> enable row level security`, un `revoke all on` que la nombra `from anon, authenticated`
  y un `grant` que la nombra `to service_role`; el texto no contiene `create policy`, ni `to anon`, `to authenticated`
  o `to public` después de un `grant`, ni `sb_secret_`, `sb_publishable_`, `eyj` (el `eyJ` de un JWT, en minúsculas) o
  `ymoppdobhtffxoojkskt`.
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C11 · RLS activo sin políticas y solo service_role»
- **C12** · Dado el mismo texto · Cuando la prueba busca el historial · Entonces hay una sentencia que empieza con
  `alter table public.lead_eventos` y contiene `add column if not exists etapa_venta text` y
  `add column if not exists oferta text`; un `create or replace function public.leads_registrar_evento()` cuyo
  `insert into public.lead_eventos` nombra `paso_embudo`, `calificacion`, `etapa_venta` y `oferta`, y cuyo `values`
  contiene `new.etapa_venta` y `new.oferta`; y un `create trigger leads_evento_cambio` cuyo `when` contiene
  `old.paso_embudo is distinct from new.paso_embudo`, `old.calificacion is distinct from new.calificacion`,
  `old.etapa_venta is distinct from new.etapa_venta` y `old.oferta is distinct from new.oferta`.
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 (el historial de la oferta queda en `lead_eventos`)
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C12 · lead_eventos registra también etapa_venta y oferta»
- **C13** · Dado el mismo texto · Cuando la prueba busca la cola hacia el CRM · Entonces hay una función `security
  definer` con `set search_path = ''` cuyo cuerpo contiene `insert into public.salidas`, `'crm'`, `'upsert_contacto'`,
  `new.id`, `new.actualizado_en` (parte de la `clave`) y `on conflict (clave) do nothing`; hay un trigger `after insert`
  sobre `public.leads` que la ejecuta y otro `after update` sobre `public.leads` cuyo `when` contiene
  `old.<c> is distinct from new.<c>` para cada `<c>` de: `nombre`, `telefono`, `empresa`, `paso_embudo`, `calificacion`,
  `consentimiento_marketing`, `fecha_consentimiento`, `rol`, `tamano_empresa`, `proceso_principal`, `plazo`,
  `operaciones_mes`, `mutuarias`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `etapa_venta`; ese `when`
  no contiene `hubspot_sincronizado`, `hubspot_intento_en` ni `actualizado_en` (la marca de RF-30 no encola); y hay un
  `revoke execute on function` de esa función `from public, anon, authenticated`.
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C13 · cada cambio que el CRM debe saber encola una salida crm»
- **C14** · Dado el mismo texto y la migración anterior `supabase/migrations/20261128200000_leads.sql` · Cuando la
  prueba busca borrados y, aparte, se compara la migración anterior con `origin/dev` · Entonces el texto no contiene
  `drop table`, `drop column`, `alter column`, `truncate` ni `delete from` (solo se permite `drop trigger if exists`
  para rehacer un trigger), y la comparación de la migración anterior no imprime ninguna línea (salida vacía).
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C14 · la migración solo agrega» y, para la migración anterior,
  `git diff --name-only origin/dev...HEAD -- supabase/migrations/20261128200000_leads.sql ':(exclude).fabrica'`
- **C15** · Dado `fetchPorHost({ supabase: [201, 201, 201, 201], hubspot: [200, 200] })`, token `"pat-123"` y dos `Lead`
  del mismo email, primero `{ email: "cliente.prueba@estudio-prueba.cl", paso: "agendado", oferta: "diagnostico" }` y
  después `{ email: "cliente.prueba@estudio-prueba.cl", paso: "preguntas", oferta: "escritura", calificacion: "califica",
  respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" } }` · Cuando se llama
  `registrarLead` con cada uno, en ese orden, con el mismo `fetchImpl` · Entonces las dos llamadas de upsert a Supabase
  (la 1.ª y la 4.ª de `fetchImpl`) van a la misma URL
  `https://abcdefghijklmnopqrst.supabase.co/rest/v1/leads?on_conflict=email` con la cabecera
  `Prefer: resolution=merge-duplicates,return=minimal`, el cuerpo de la primera trae `oferta: "diagnostico"` y el de la
  segunda trae `email: "cliente.prueba@estudio-prueba.cl"` y `oferta: "escritura"` (el upsert por email deja una fila y
  la última oferta que llega queda en ella).
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 (una fila por email; la oferta más reciente manda)
  · **Verifica:** `src/lib/registroLead.test.ts` › «C15 · el mismo email con dos ofertas es una fila y la última oferta manda»
- **C16** · Dado el mismo texto de C8 · Cuando la prueba busca llaves únicas sobre `leads` · Entonces ninguna sentencia
  que contiene `alter table public.leads` contiene la palabra `unique`, y ninguna sentencia que contiene
  `create unique index` contiene `on public.leads` (la única llave de `leads` sigue siendo `email`, de la migración anterior).
  · **Respuesta:** issue.md §Respuestas RF-42 · P1 (una fila por email)
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «C16 · leads sigue con una fila por email»

No aplica el feedback de progreso ni un mensaje en pantalla: este RF no toca pantallas. El camino de error de la persona
(Supabase o HubSpot caídos) sigue cubierto por RF-17, RF-32 y, para la oferta, por RN-16 (bloque 3).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible en producción):** la migración altera `leads` y `lead_eventos` y crea seis tablas y
  dos triggers en el proyecto `embudo-iapro`. La fábrica no la aplica (la aplica el responsable en la última tanda); una
  vez aplicada, cada alta o cambio de un lead escribe una fila en `salidas` y cada cambio de `oferta` o de `etapa_venta`
  una fila en `lead_eventos`. Si la función del trigger de C13 fallara, fallaría el upsert del lead entero (el lead
  quedaría solo en los logs por RF-32): por eso `on conflict (clave) do nothing` y nada en el trigger que pueda chocar
  con una fila existente. `add column … not null default 'diagnostico'` llena las filas existentes con `diagnostico`
  (sin reescribir la tabla en Postgres 11 o más). Las filas viejas de `lead_eventos` quedan con `oferta` vacía.
- **Riesgo de despliegue:** si el código llega a producción antes que la migración, solo fallaría un cuerpo que traiga
  `oferta` o `respuestasEscritura` (columnas que aún no existen); los cuerpos de `/empezar` no las traen (C6), así que
  el Diagnóstico no se afecta. La tanda B, que sí las manda, debe salir con la migración ya aplicada.
- **Riesgo con HubSpot:** las respuestas de la oferta no tienen propiedad en HubSpot (D3) y `iapro_rol` no tiene la
  opción `titular` ni la tendrá (issue.md §Respuestas RF-43 · P1): si llegaran a `toHubSpotProperties` el upsert del
  contacto fallaría entero (skill `plataforma-datos`). C7 lo impide sin tocar `src/lib/hubspot.ts`.
- **Seguridad:** RLS activo y sin políticas en las seis tablas; ninguna clave pública lee ni escribe (C11). Sin secretos en la migración ni en las pruebas.
- **Nivel esperado: alto.** El script da `medio` por `src/lib/lead.ts` (`riesgo.reglas_proyecto`); el revisor-riesgo
  lo sube a `alto` por `supabase/migrations/**` (skill `plataforma-datos`: «riesgo alto: se aplican en el proyecto de
  producción»). Tocar además `src/lib/hubspot.ts` (fuera de §4; sube solo por `herramientas[]`) o
  `src/app/api/lead/route.ts` sería hallazgo de los revisores. Nunca auto-merge: lo mezcla el responsable.
- **S1** · Los tipos de `correo_*` (C8) no vienen columna por columna: el diseño §4.1 dice «text / int / timestamptz».
  Se asigna `int` a los contadores (`correo_paso`, `correo_clics`), `timestamptz` a las fechas (`correo_ultimo_envio`,
  `correo_ultimo_clic`) y `text` al resto, como las propiedades `iapro_email_*` equivalentes (Spec §2.6).
- **S2** · Las respuestas de la oferta viajan en `respuestasEscritura`, separadas de `respuestas` (las del Diagnóstico),
  para que nunca lleguen a las propiedades `iapro_*` de HubSpot (skill `plataforma-datos`, D3; issue.md §Respuestas
  RF-43 · P1). En Supabase `rol` y `plazo` reutilizan sus columnas y `operaciones` va a `operaciones_mes` (diseño §4.1).
  La tanda B (RF-46) manda ese campo desde `/escritura/empezar`.
- **S3** · Sin `oferta: "escritura"`, `respuestasEscritura` se ignora (zod ya descarta campos desconocidos hoy), para
  que un cuerpo del Diagnóstico responda igual que antes (issue: «Nada existente cambia de comportamiento»).
- **S4** · `leads.oferta` no lleva `check`: el diseño §4.1 prevé «una por cada SaaS futuro» y RF-55 crea leads con la
  oferta del SaaS que informa. La lista cerrada vive en `leadSchema` (C4).
- **S5** · Columnas que encolan la salida `crm` (C13): las que HubSpot recibe hoy (Spec §2.1.1, vía `toHubSpotProperties`)
  más las respuestas y la etapa de la oferta (diseño §4.2: «contacto, respuestas, calificación, etapa»). `email` no
  cambia (es la llave del upsert). `oferta` no encola: no tiene propiedad en HubSpot (Spec §6.1) y su cambio queda en
  `lead_eventos` (C12).
- **S6** · La `clave` de la salida lleva el id del lead y `actualizado_en`: dos cambios en la misma transacción se juntan
  en una salida y un cambio posterior crea otra (diseño §2.2: «nunca se envía dos veces lo mismo»). Cómo se arma el
  cuerpo para la API y cuándo nace `hecha` es de RF-44.
- **S7 (premisa medida, FA-48)** · El issue y la Spec dicen «prueba de texto como la de `20261128200000_leads.sql`»,
  pero hoy ninguna prueba lee esa migración (Grep de `20261128200000` y `.sql` en `src/`: sin resultados). Por eso se
  crea `src/lib/migracion-escritura.test.ts`, con el patrón de lectura de `src/lib/supabase-despierto.test.ts`.
- **S8** · Con una fila por email (issue.md §Respuestas RF-42 · P1), quien pasa por las dos ofertas deja en `rol` y
  `plazo` las respuestas del último flujo que respondió (las columnas se reutilizan, diseño §4.1); las anteriores no se
  guardan aparte. Lo acepta la respuesta («basta así»).

## 7. Preguntas abiertas
- P1 · «La oferta más reciente manda» (issue.md §Respuestas RF-42 · P1) se cumple cuando el cuerpo trae `oferta`
  (C15). Pero la Spec RF-42 dice que `toLeadRow` escribe `oferta` «solo si viene» y `/empezar` hoy no la manda (Spec §6:
  el Diagnóstico no cambia), así que una persona que pasó por `/escritura/empezar` y después hace `/empezar` con el mismo
  correo seguiría con `oferta = escritura`. Gana la Spec en este bloque (skill `spec-factory` §Respuestas, «Choques»);
  ¿debe `/empezar` mandar `oferta: "diagnostico"` cuando exista el flujo de la oferta? · **Bloquea:** no (el caso solo
  aparece cuando la tanda B construya `/escritura/empezar`; hoy ningún lead puede tener `oferta = escritura`) · **Se
  resuelve con:** la spec de la tanda B (RF-46, Spec §6.4), que toca `Funnel.tsx` y el cuerpo de cada flujo, con la
  migración ya aplicada.

## 8. Fuera de la Spec
- Nada: todo lo que el issue pide para este RF está en RF-42 y en el diseño que cita. Las preguntas, textos y
  calificación de la oferta siguen siendo de RF-46 y RN-17 (tanda B).

---

<!-- 01-spec-RF-50.md -->
# Spec · tarea 66 · RF-50 · Vista `embudo_metrica` en la migración de la oferta escritura

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 (tanda A, bloque 1 «migración y campo oferta», junto a RF-42)
- **Versión:** reescrita con las «Respuestas» del issue (DF-047). RF-50 no tenía preguntas propias; la que la toca es
  RF-42 · P1 (una fila por email, manda la oferta más reciente): queda aplicada en C7 y en S3.

## 1. Objetivo
La migración de la oferta `escritura` suma la vista `embudo_metrica`, que cuenta por mes (hora de Chile), oferta,
`utm_source` y `utm_content` los leads, calificados, demos agendadas, demos hechas, pruebas y clientes. Es para
Sergio, que en el panel de Supabase lee con la consulta fija de `docs/embudo-escritura/metrica.md` qué publicación
trae demos, sin tipear números a mano.

## 2. Contexto (fuentes)
- Spec RF-50 (§6.4, leída por el mapa: línea 299): la vista va en la migración de RF-42, por mes (`America/Santiago`),
  `oferta`, `utm_source` y `utm_content`, con leads, calificados, demos agendadas, demos hechas, pruebas y clientes;
  consulta fija documentada en `docs/embudo-escritura/metrica.md`. Criterio de la Spec: «la migración define la vista
  con esas columnas (prueba de texto)». Sin ⚠ en el mapa.
- Spec RF-42 (§6.3, línea 281): nombre de la migración `supabase/migrations/20261214120000_embudo_escritura.sql`, las
  tablas `citas` y `conversiones`, la columna `etapa_venta` y el trigger de `lead_eventos` que «registra también
  `etapa_venta`»; todo con RLS activo y sin políticas.
- Spec §2.5 (línea 121) · RF-31: un lead por email (upsert). Skill `plataforma-datos`: «ninguna clave pública lee ni
  escribe» y los `grant` a `service_role` van en la migración.
- Spec RF-55 (§6.7, línea 334): una conversión sin lead crea el lead por email con `oferta = saas`, así que cada fila de
  `conversiones` tiene su lead.
- Issue #66 §Respuestas, **RF-42 · P1**: «Una fila por email; la oferta más reciente manda y el historial queda en
  lead_eventos». Para la vista: la `oferta` de cada conteo es la de la fila de `leads` (C7, S3).
- `docs/embudo-escritura/metrica.md` (ya existe en la rama): nombres de las 10 columnas, qué cuenta cada una y la consulta
  del acta. `docs/embudo-escritura/01-diseno-construccion.md` §3 (fila «Métrica») y §4.2 (la vista, al final).
  `docs/embudo-escritura/02-plan-construccion-tandas.md` §4 «Tanda A» (RF-50 va en la misma migración; la migración se
  aplica en producción en la última tanda).
- Spec hermana de la misma tanda: `01-spec-RF-42.md` (crea la migración, `citas`, `conversiones` y
  `lead_eventos.etapa_venta`; su §3 NO deja la vista a esta spec). Su prueba de texto normaliza el SQL en minúsculas y
  con espacios seguidos reducidos a uno: esta spec usa la misma lectura.
- Patrón de migración: `supabase/migrations/20261128200000_leads.sql` (`if not exists`, `revoke … from anon,
  authenticated`, `grant … to service_role`). Patrón de prueba que lee un archivo del repo:
  `src/lib/supabase-despierto.test.ts` (`readFileSync` desde la raíz, el mismo que usa RF-42).

## 3. Alcance
**SÍ**
- La migración `20261214120000_embudo_escritura.sql` define la vista `public.embudo_metrica` con `create or replace
  view`, después de crear `citas` y `conversiones` y de sumar `etapa_venta` a `lead_eventos` (las crea RF-42 en el mismo
  archivo).
- La vista entrega 10 columnas: `mes`, `oferta`, `utm_source`, `utm_content`, `leads`, `calificados`,
  `demos_agendadas`, `demos_hechas`, `pruebas`, `clientes` (nombres de `metrica.md`).
- `mes` se calcula con `date_trunc('month', …)` sobre la hora en `America/Santiago`.
- Cada conteo sale de su fuente según `metrica.md`: `leads` y `calificados` de `public.leads` (`calificacion =
  'califica'`); `demos_agendadas` de `public.citas` (estado `'agendada'` o `'hecha'`, por `reservada_en`);
  `demos_hechas` de `public.lead_eventos` (`etapa_venta = 'demo_hecha'`); `pruebas` y `clientes` de
  `public.conversiones` (`'cuenta_creada'` y `'plan_contratado'`, por `recibido_en`).
- La `oferta`, el `utm_source` y el `utm_content` de cada conteo son los de la fila de `leads` del lead (la oferta más
  reciente, Respuesta RF-42 · P1), nunca la `oferta` guardada en `citas`.
- La vista no la lee ninguna clave pública: `security_invoker` activo, `revoke all … from anon, authenticated` y
  `grant select … to service_role`.
- La consulta del acta de `metrica.md` solo nombra columnas que la vista entrega.
- Prueba de texto co-ubicada en `src/lib/` que lee la migración y `metrica.md`.

**NO**
- Las columnas de `leads`, las tablas `citas`, `salidas`, `correo_eventos`, `publicaciones`, `interacciones` y
  `conversiones`, los triggers (incluido lo que `lead_eventos` registre de la oferta) y `oferta` en `POST /api/lead`
  (→ #66 · RF-42 · Spec §6.3; mismo archivo de migración, mismo bloque 1; comprobado en el SÍ de `01-spec-RF-42.md`).
- Una métrica por cambio de oferta (contar a quien pasó de `diagnostico` a `escritura` en el mes en que pasó): la Spec
  no la pide y `metrica.md` cuenta «leads creados en el mes» (ver S7).
- Cambiar `docs/embudo-escritura/metrica.md`: ya trae la consulta fija que pide RF-50 y es la fuente de los nombres.
- Aplicar la migración en Supabase o correr la consulta en el panel: lo hace el responsable en la última tanda (plan
  §4 «Tanda A», «Lo que tú haces»; skill `plataforma-datos`: la fábrica nunca habla con producción).
- Una ruta, una pantalla o un informe que lea la vista; un índice nuevo para la vista; una dependencia nueva (p. ej. un
  Postgres en memoria para probar el SQL).
- Cambiar el estado de RF-50 en la Spec (`docs/_md/`, riesgo alto; el issue no lo pide).
- Tocar `supabase/migrations/20261128200000_leads.sql` (una migración aplicada no se edita).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `supabase/migrations/20261214120000_embudo_escritura.sql` | crear (compartido con RF-42) | al final, la vista `public.embudo_metrica` con sus `revoke` y `grant` |
| `src/lib/migracion-escritura.test.ts` | crear (compartido con RF-42) | casos «RF-50 · C1» a «RF-50 · C7»: prueba de texto de la migración y de `metrica.md` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** La prueba lee la migración con `readFileSync`, en minúsculas y con los espacios y saltos de línea
seguidos reducidos a un espacio (la misma lectura de RF-42). «La sentencia de la vista» = ese texto desde
`create or replace view public.embudo_metrica` hasta el primer `;` siguiente.
- **C1** · Dado el archivo `supabase/migrations/20261214120000_embudo_escritura.sql` · Cuando la prueba lo lee · Entonces
  contiene una sola vez `create or replace view public.embudo_metrica`, y esa posición es mayor que la de
  `create table if not exists public.citas`, la de `create table if not exists public.conversiones` y la de
  `alter table public.lead_eventos add column if not exists etapa_venta` (si una falta, la prueba falla)
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C1 · la vista se crea después de citas, conversiones y lead_eventos.etapa_venta»
- **C2** · Dado la sentencia de la vista · Cuando la prueba la revisa · Entonces trae los alias `as mes`, `as leads`,
  `as calificados`, `as demos_agendadas`, `as demos_hechas`, `as pruebas` y `as clientes`, y las palabras `oferta`,
  `utm_source` y `utm_content`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C2 · la vista entrega las 10 columnas de metrica.md»
- **C3** · Dado la sentencia de la vista · Cuando la prueba la revisa · Entonces contiene `date_trunc('month'` y
  `'america/santiago'`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C3 · el mes se cuenta en hora de Chile»
- **C4** · Dado la sentencia de la vista · Cuando la prueba la revisa · Entonces nombra `public.leads`,
  `public.lead_eventos`, `public.citas` y `public.conversiones`, las columnas `reservada_en` y `recibido_en`, y los
  literales `'califica'`, `'agendada'`, `'hecha'`, `'demo_hecha'`, `'cuenta_creada'` y `'plan_contratado'`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C4 · cada conteo sale de su tabla y su valor»
- **C5** · Dado la migración · Cuando la prueba la revisa · Entonces (a) la sentencia de la vista contiene
  `security_invoker` igualado a `true` u `on`; (b) después de la vista hay una sentencia `revoke all on` que nombra
  `public.embudo_metrica` y `from anon, authenticated`; (c) después de la vista hay una sentencia `grant select on` que
  nombra `public.embudo_metrica` y `to service_role`; (d) ninguna sentencia `grant` que nombre `public.embudo_metrica`
  incluye `anon`, `authenticated` ni `public` después de `to`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C5 · ninguna clave pública lee la vista»
- **C6** · Dado `docs/embudo-escritura/metrica.md` sin cambios · Cuando la prueba toma su bloque ```sql``` y separa por
  comas la lista entre `select` y `from` · Entonces obtiene exactamente `mes, oferta, utm_source, utm_content, leads,
  calificados, demos_agendadas, demos_hechas, pruebas, clientes`, el bloque dice `from public.embudo_metrica` y cada
  nombre aparece como palabra en la sentencia de la vista
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C6 · la consulta del acta solo usa columnas de la vista»
- **C7** · Dado la sentencia de la vista · Cuando la prueba toma el alias de `public.citas` (la palabra que sigue a
  `public.citas`, saltando `as`, si no es `on`, `where`, `join`, `left`, `inner`, `group`, `using` ni `)`) y busca cada
  `<x>.oferta` · Entonces ningún `<x>` es `citas`, `conversiones` ni ese alias: la oferta de cada conteo sale de la fila
  de `leads` (la oferta más reciente de la persona)
  · **Respuesta:** issue.md §Respuestas RF-42 · P1
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C7 · la oferta de cada conteo es la de leads»

Sin camino de error ni progreso de UI: RF-50 no tiene pantalla ni Route Handler. Que la consulta responda sin error en
el panel de Supabase (criterio de la Spec) solo se comprueba en producción: va como paso del responsable (§6).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la migración se aplica en el proyecto de producción y no se deshace sola. La vista solo lee (no
  escribe ni cambia filas), pero un error de SQL hace fallar la migración completa, con RF-42 adentro. La fábrica no la
  aplica (plan §4 «Tanda A»); el responsable la aplica en la última tanda y ahí corre la consulta de `metrica.md` en el
  SQL Editor (paso suyo: «SQL Editor» → pegar la consulta → «Run»; espera 0 o más filas, sin error). Sin escrituras al
  orquestador.
- **Riesgo de seguridad:** una vista de Postgres sin `security_invoker` corre con los permisos de su dueño y se salta
  el RLS de `leads`; por eso C5. La vista solo debe entregar las 10 columnas de conteo: ningún `email`, `nombre` ni
  `telefono` como columna de salida (lo mira el revisor de seguridad; la prueba de texto no lo puede asegurar).
- **Nivel esperado: alto.** `supabase/migrations/**` es riesgo alto por la skill `plataforma-datos` («se aplican en el
  proyecto de producción»). Ojo: `riesgo.reglas_proyecto` de `factory.config.json` no trae ese patrón y
  `scripts/fabrica/riesgo.mjs` tampoco, así que el script lo deja bajo o medio: lo sube el juicio del revisor de riesgo.
  En la tanda, `src/lib/lead.ts` (RF-42) y `src/app/api/**` (RF-44) ya lo ponen al menos en medio.
- **S1** · No existe hoy una «prueba de texto» de `20261128200000_leads.sql` (Grep de `.sql` y `migrations` en `src/`
  sin resultados): el patrón que se sigue es leer el archivo con `readFileSync` como `src/lib/supabase-despierto.test.ts`.
  Fuente: medición de esta spec (FA-48) y `01-spec-RF-42.md` S7.
- **S2** · `calificados` cuenta, de los leads creados en el mes, los que tienen `calificacion = 'califica'` (misma
  población que `leads`, para que `calificados / leads` de `metrica.md` «Cómo se lee» tenga sentido). Fuente:
  `metrica.md` tabla «La vista» y §«Cómo se lee».
- **S3** · `oferta`, `utm_source` y `utm_content` de cada conteo salen de la fila de `leads` del lead: `citas` y
  `lead_eventos` por `lead_id`, `conversiones` por `email` (RF-55 garantiza que el lead existe). Como hay una fila por
  email y manda la oferta más reciente, una persona que pasó de `diagnostico` a `escritura` cuenta toda en `escritura`,
  también sus demos anteriores. Fuente: issue.md §Respuestas RF-42 · P1, Spec RF-55 y diseño §4.2.
- **S4** · `demos_hechas` cuenta leads distintos con una fila de `lead_eventos` con `etapa_venta = 'demo_hecha'` en el
  mes; depende de que RF-42 sume la columna `etapa_venta` a `lead_eventos` (Spec RF-42; `01-spec-RF-42.md` C12).
- **S5** · `src/lib/migracion-escritura.test.ts` lo comparten RF-42 y RF-50 (mismo bloque; `01-spec-RF-42.md` §4 lo
  nombra igual): los casos «RF-50 · Cn» van en ese archivo, con la misma lectura normalizada del SQL.
- **S6** · `mes` puede ser `timestamp` o `date`: la consulta de `metrica.md` lo compara con
  `date_trunc('month', now() at time zone 'America/Santiago' - interval '1 month')`, que Postgres acepta para los dos.
- **S7** · `leads` cuenta por `leads.creado_en` («leads creados en el mes», `metrica.md`). Con una fila por email
  (Respuesta RF-42 · P1), quien dejó su correo en `/empezar` en un mes y entró a `/escritura/empezar` en otro aparece
  como lead de `escritura` en el mes en que se creó la fila, no en el que cambió de oferta. Se construye así, igual que
  la letra de `metrica.md`; el cambio de oferta queda en `lead_eventos` si RF-42 lo registra.

## 7. Preguntas abiertas
Ninguna: `metrica.md` define cada conteo, el diseño §4 las tablas y la Respuesta RF-42 · P1 de dónde sale la oferta.

## 8. Fuera de la Spec
- Nada: el issue pide RF-50 tal como lo trae la Spec.
