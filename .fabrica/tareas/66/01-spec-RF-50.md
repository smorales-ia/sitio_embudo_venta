# Spec · tarea 66 · RF-50 · Vista `embudo_metrica` en la migración de la oferta escritura

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #66 (tanda A, bloque 1 «migración y campo oferta», junto a RF-42)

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
- Spec §2.5 (línea 123): solo el servidor escribe, RLS activo y sin políticas. Skill `plataforma-datos`: «ninguna clave
  pública lee ni escribe» y los `grant` a `service_role` van en la migración.
- Spec RF-55 (§6.7, línea 334): una conversión sin lead crea el lead por email con `oferta = saas`, así que cada fila de
  `conversiones` tiene su lead.
- `docs/embudo-escritura/metrica.md` (ya existe en la rama): nombres de las 10 columnas, qué cuenta cada una y la consulta
  del acta. `docs/embudo-escritura/01-diseno-construccion.md` §3 (fila «Métrica») y §4 (modelo de datos, vista al final
  de §4.2). `docs/embudo-escritura/02-plan-construccion-tandas.md` §4 «Tanda A» (RF-50 va en la misma migración; la
  migración se aplica en producción en la última tanda).
- Patrón de migración: `supabase/migrations/20261128200000_leads.sql` (`if not exists`, `revoke … from anon,
  authenticated`, `grant … to service_role`). Patrón de prueba que lee un archivo del repo:
  `src/lib/recordatorios-n8n.test.ts` (`readFileSync` desde la raíz).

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
- La vista no la lee ninguna clave pública: `security_invoker` activo, `revoke all … from anon, authenticated` y
  `grant select … to service_role`.
- La consulta del acta de `metrica.md` solo nombra columnas que la vista entrega.
- Prueba de texto co-ubicada en `src/lib/` que lee la migración y `metrica.md`.

**NO**
- Las columnas de `leads`, las tablas `citas`, `salidas`, `correo_eventos`, `publicaciones`, `interacciones` y
  `conversiones`, los triggers y `oferta` en `POST /api/lead` (→ #66 RF-42 · Spec §6.3; mismo archivo de migración,
  mismo bloque 1).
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
| `src/lib/migracion-escritura.test.ts` | crear (compartido con RF-42) | casos «RF-50 · C1» a «RF-50 · C6»: prueba de texto de la migración y de `metrica.md` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** «La sentencia de la vista» = el texto de la migración desde `create or replace view
public.embudo_metrica` hasta el primer `;` siguiente, comparado sin distinguir mayúsculas.
- **C1** · Dado el archivo `supabase/migrations/20261214120000_embudo_escritura.sql` · Cuando la prueba lo lee · Entonces
  contiene una sola vez `create or replace view public.embudo_metrica`, y esa posición es mayor que la de `create table`
  (con o sin `if not exists`) `public.citas`, la de `create table` (con o sin `if not exists`) `public.conversiones` y la
  de la sentencia `alter table … public.lead_eventos` que suma `etapa_venta` (si una falta, la prueba falla)
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C1 · la vista se crea después de citas, conversiones y lead_eventos.etapa_venta»
- **C2** · Dado la sentencia de la vista · Cuando la prueba la revisa · Entonces trae los alias `as mes`, `as leads`,
  `as calificados`, `as demos_agendadas`, `as demos_hechas`, `as pruebas` y `as clientes`, y las palabras `oferta`,
  `utm_source` y `utm_content`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C2 · la vista entrega las 10 columnas de metrica.md»
- **C3** · Dado la sentencia de la vista · Cuando la prueba la revisa · Entonces contiene `date_trunc('month'` y
  `'America/Santiago'`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C3 · el mes se cuenta en hora de Chile»
- **C4** · Dado la sentencia de la vista · Cuando la prueba la revisa · Entonces nombra `public.leads`,
  `public.lead_eventos`, `public.citas` y `public.conversiones`, y los literales `'califica'`, `'agendada'`, `'hecha'`,
  `'demo_hecha'`, `'cuenta_creada'` y `'plan_contratado'`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C4 · cada conteo sale de su tabla y su valor»
- **C5** · Dado la migración · Cuando la prueba la revisa · Entonces (a) la sentencia de la vista contiene
  `security_invoker` igualado a `true` u `on`; (b) después de la vista hay una sentencia `revoke all on` que nombra
  `public.embudo_metrica` y `from anon, authenticated`; (c) después de la vista hay una sentencia `grant select on` que
  nombra `public.embudo_metrica` y `to service_role`; (d) ninguna sentencia `grant` que nombre `public.embudo_metrica`
  incluye `anon` ni `authenticated`
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C5 · ninguna clave pública lee la vista»
- **C6** · Dado `docs/embudo-escritura/metrica.md` sin cambios · Cuando la prueba toma su bloque ```sql``` y separa por
  comas la lista entre `select` y `from` · Entonces obtiene exactamente `mes, oferta, utm_source, utm_content, leads,
  calificados, demos_agendadas, demos_hechas, pruebas, clientes`, el bloque dice `from public.embudo_metrica` y cada
  nombre aparece como palabra en la sentencia de la vista
  · **Verifica:** `src/lib/migracion-escritura.test.ts` › «RF-50 · C6 · la consulta del acta solo usa columnas de la vista»

Sin camino de error ni progreso de UI: RF-50 no tiene pantalla ni Route Handler. Que la consulta responda sin error en
el panel de Supabase (criterio de la Spec) solo se comprueba en producción: va como paso del responsable (§6).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la migración se aplica en el proyecto de producción y no se deshace sola. La vista solo lee (no
  escribe ni cambia filas), pero un error de SQL hace fallar la migración completa, con RF-42 adentro. La fábrica no la
  aplica (plan §4 «Tanda A»); el responsable la aplica en la última tanda y ahí corre la consulta de `metrica.md` en el
  SQL Editor (paso suyo: «SQL Editor» → pegar la consulta → «Run»; espera 0 o más filas, sin error).
- **Riesgo de seguridad:** una vista de Postgres sin `security_invoker` corre con los permisos de su dueño y se salta
  el RLS de `leads`; por eso C5. La vista solo debe entregar las 10 columnas de conteo: ningún `email`, `nombre` ni
  `telefono` como columna de salida (lo mira el revisor de seguridad; la prueba de texto no lo puede asegurar).
- **Nivel esperado: alto.** `supabase/migrations/**` es riesgo alto por la skill `plataforma-datos` («se aplican en el
  proyecto de producción»). Ojo: `riesgo.reglas_proyecto` de `factory.config.json` no trae ese patrón y
  `scripts/fabrica/riesgo.mjs` tampoco, así que el script lo deja bajo o medio: lo sube el juicio del revisor de riesgo.
  En la tanda, `src/app/api/**` (RF-44) ya lo pone al menos en medio.
- **S1** · No existe hoy una «prueba de texto» de `20261128200000_leads.sql` (Grep de `.sql` y `migrations` en `src/`
  sin resultados): el patrón que se sigue es leer el archivo con `readFileSync` como `src/lib/recordatorios-n8n.test.ts`.
  Fuente: medición de esta spec (FA-48).
- **S2** · `calificados` cuenta, de los leads creados en el mes, los que tienen `calificacion = 'califica'` (misma
  población que `leads`, para que `calificados / leads` de `metrica.md` «Cómo se lee» tenga sentido). Fuente:
  `metrica.md` tabla «La vista» y §«Cómo se lee».
- **S3** · `oferta`, `utm_source` y `utm_content` de cada conteo salen de la fila de `leads` del lead: `citas` y
  `lead_eventos` por `lead_id`, `conversiones` por `email` (RF-55 garantiza que el lead existe). Fuente: Spec RF-55 y
  diseño §4.2.
- **S4** · `demos_hechas` cuenta leads distintos con una fila de `lead_eventos` con `etapa_venta = 'demo_hecha'` en el
  mes; depende de que RF-42 sume la columna `etapa_venta` a `lead_eventos` (Spec RF-42: «el trigger de `lead_eventos`
  registra también `etapa_venta`»).
- **S5** · `src/lib/migracion-escritura.test.ts` lo comparten RF-42 y RF-50 (mismo bloque). Cuando se escribió esta spec
  la de RF-42 aún no existía: si nombra otro archivo para la prueba de texto, el bloque usa uno solo y los casos
  «RF-50 · Cn» van ahí.
- **S6** · `mes` puede ser `timestamp` o `date`: la consulta de `metrica.md` lo compara con
  `date_trunc('month', now() at time zone 'America/Santiago' - interval '1 month')`, que Postgres acepta para los dos.

## 7. Preguntas abiertas
Ninguna: `metrica.md` define cada conteo y el diseño §4 las tablas; los supuestos S2 a S4 salen de ahí.

## 8. Fuera de la Spec
- Nada: el issue pide RF-50 tal como lo trae la Spec.
