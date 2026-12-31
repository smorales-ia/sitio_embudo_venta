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
