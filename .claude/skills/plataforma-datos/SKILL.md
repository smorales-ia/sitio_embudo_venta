---
name: plataforma-datos
description: La plataforma de datos de este proyecto — Supabase es la fuente principal de leads (tabla leads, upsert por email con src/lib/supabase.ts, primero en cada POST /api/lead) y HubSpot (portal 52065410) la copia de trabajo del CRM; upsert de contactos por email desde POST /api/lead y las rutas firmadas de la cita con src/lib/hubspot.ts; las propiedades iapro_* del lead y de la cita y sus valores; reintentos y respaldo en los logs; un solo token (HUBSPOT_TOKEN) en el servidor; sin portal de pruebas, así que nunca red real en tests; qué revisa seguridad y qué sube el riesgo. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Plataforma de datos · Supabase (fuente principal) y HubSpot (CRM)

Skill de proyecto de nombre fijo. Si choca con la spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo:
Spec §2.1 y §2.5, `docs/decisiones-equipo.md` («Propiedades de HubSpot» y «Supabase como fuente principal»),
`src/lib/registroLead.ts`, `src/lib/supabase.ts` y `src/lib/hubspot.ts`.

## Supabase es la fuente principal (decisión de Sergio, 28-nov-2026 · Spec §2.5)
- Cada `POST /api/lead` pasa por `registrarLead` (`src/lib/registroLead.ts`): **primero** el upsert en la tabla `leads`
  de Supabase, **después** `processLead` de HubSpot y, si Supabase guardó, la marca `hubspot_sincronizado` /
  `hubspot_intento_en`. Si uno falla, el otro igual se intenta y el lead queda en los logs; nunca bloquea a la persona.
- Tabla y triggers en `supabase/migrations/` (riesgo alto: se aplican en el proyecto de producción). Columnas en
  snake_case, iguales a las propiedades de HubSpot sin el prefijo `iapro_`. `lead_eventos` guarda cada cambio de paso o
  calificación (trigger). Una columna nueva va **primero** en una migración y después en `toLeadRow`.
- Acceso por la API REST (PostgREST) con `fetch`, sin SDK: upsert con `on_conflict=email` y
  `Prefer: resolution=merge-duplicates`; el email va en el cuerpo, nunca en la URL. 1 reintento en 429, 5xx y red.
- Secretos: `SUPABASE_SECRET_KEY` (clave `sb_secret_…`, solo en el header `apikey`) y `SUPABASE_URL`, solo en Railway
  production. RLS activo y sin políticas: ninguna clave pública lee ni escribe. Nunca `NEXT_PUBLIC_SUPABASE_*`.
- Plan gratis: se pausa tras 7 días sin uso; el flujo `supabase-despierto` del n8n iapro · PRODUCCIÓN llama a
  `GET /api/salud` cada día a las 8:00 de Chile y avisa por correo si no responde `ok` (#119); hasta que Sergio lo
  publique lo hace el servicio cron `supabase-despierto` de Railway (`docs/brain/infra-y-cuentas.md` §3). No va en `.github/workflows`: esa carpeta es de la fábrica y no admite workflows del proyecto.
- Proyecto de producción: `embudo-iapro`, ref `ymoppdobhtffxoojkskt` (São Paulo), organización `iapro-embudo` de la
  cuenta @iapro.cl. Se creó sin dar acceso automático a las tablas nuevas: los `grant` a `service_role` van en la migración.
- Tests: `fetch` simulado siempre (`src/lib/supabase.test.ts`, `src/lib/registroLead.test.ts`). La fábrica nunca habla
  con el proyecto de producción (`<ref>.supabase.co`).

## Supabase es el cerebro del embudo (Spec 0.4.0 §6; qué está construido y qué no lo dice la columna «Estado» de la Spec)
- Decisión del 14-dic-2026 (RF8 de la orden de Sergio): toda decisión del embudo se calcula en la app leyendo
  Supabase; HubSpot, Calendly, Brevo, Meta y n8n son reemplazables, detrás de un adaptador (`src/lib/proveedores/`, que
  ya existe: lo creó la tanda A; RF-43, RNF-08) y una variable (`CRM_PROVEEDOR`…). Lo que sale hacia ellos pasa por la tabla `salidas` (cola de salida,
  RF-44) que n8n transporta y confirma. La llamada directa a HubSpot de RF-15 sigue igual; la cola la complementa y
  reintenta lo que quedó en `hubspot_sincronizado = false` (TBD-14 cerrado).
- Columnas y tablas de la oferta `escritura` (RF-42): `leads.oferta` (default `diagnostico`), `etapa_venta`,
  `operaciones_mes`, `mutuarias`, `correo_*`, `saas_*`; tablas `citas`, `salidas`, `correo_eventos`, `publicaciones`,
  `interacciones`, `conversiones`; vista `embudo_metrica`. Todo en una migración, RLS activo y sin políticas.
- El estado de la secuencia de la oferta (SE, RF-53) vive **solo** en Supabase; el de la S1 (§2.6) sigue en HubSpot
  hasta TBD-20. Una tarea no mezcla los dos modelos.

## HubSpot es la copia de trabajo del CRM
- **Sin propiedades nuevas** (decisión D3 del 14-dic-2026): la oferta `escritura` no crea `iapro_oferta`; se sabe por
  Supabase y por el negocio en el único pipeline del plan gratis, renombrado «Escritura en un clic» (etapas Lead · Demo
  agendada · Demo hecha · Prueba · Cliente · Perdido). El adaptador busca pipeline y etapas por etiqueta (RF-43,
  RF-51); el pipeline ya existe: el responsable renombró el único del plan gratis el 22-dic-2026, con esas seis etapas.
- Cada lead es un **contacto** de HubSpot (portal `52065410`, cuenta de iapro), escrito después de Supabase. Si
  HubSpot falla, el lead queda en Supabase con `hubspot_sincronizado = false` y completo en los logs de Railway.
- Las puertas a HubSpot son solo de servidor y pasan por `src/lib/hubspot.ts` (contactos) y por el adaptador
  `src/lib/proveedores/hubspot-crm.ts`, que envuelve a `hubspot.ts` para el contacto y llama a la API para el negocio
  (Spec RF-43, RNF-08). El navegador nunca habla con HubSpot.
  - `POST /api/lead` (`src/app/api/lead/route.ts`), que llama a `registrarLead` y este a `processLead`: el lead y sus
    respuestas (Spec §2.1).
  - Desde la Spec 0.2.0 §2.4: `POST /api/calendly` escribe la cita (`iapro_cita_*`) y `POST /api/recordatorios/enviado`
    marca `iapro_recordatorio_*`; `GET /api/recordatorios/pendientes` solo lee. Las tres exigen firma HMAC.

## Cómo se escribe
- **Upsert por email** en el endpoint batch de contactos (`buildUpsertBody`): el email es la llave; se llama hasta 4
  veces por lead (contacto, preguntas, agenda con el celular de RF-24, agendado · Spec RF-15) y solo se envían las
  propiedades que vienen.
- `lifecyclestage = lead` solo en el paso de contacto (Spec RN-04): nunca pisar una etapa más avanzada.
- Reintentos solo en 429, 5xx y errores de red (2, con espera creciente y `Retry-After`); el 207 es fallo; otro 4xx no
  se reintenta. Sin token o tras el fallo definitivo: log JSON `lead_sin_hubspot` o `lead_hubspot_fallido` con el
  payload y respuesta 202. `processLead` nunca lanza.
- Los valores de selección son los de `src/lib/lead.ts` (`ROLES`, `TAMANOS`, `PROCESOS`, `PLAZOS`, `CALIFICACIONES`,
  `PASOS`) y deben calzar **exactos** con las opciones de la propiedad en HubSpot: un valor que no existe allá hace
  fallar el upsert entero. Hay una prueba que lo vigila («cada pregunta usa exactamente los valores…»).

## Las propiedades (etiquetas «Embudo iapro: …»)
- **Del lead (12, grupo «Información del contacto»):** `iapro_rol` · `iapro_tamano_empresa` · `iapro_proceso_principal` ·
  `iapro_plazo` · `iapro_calificacion` · `iapro_paso_embudo` · `iapro_consentimiento_marketing` ·
  `iapro_fecha_consentimiento` · `iapro_utm_source` · `iapro_utm_medium` · `iapro_utm_campaign` · `iapro_utm_content`.
- **De la cita (7, Spec 0.2.0 §2.4; ya creadas en el portal):** `iapro_cita_inicio` · `iapro_cita_estado` (agendada ·
  cancelada) · `iapro_cita_reservada` · `iapro_cita_enlace` · `iapro_cita_reprogramar` · `iapro_recordatorio_24h` ·
  `iapro_recordatorio_1h`.
- **Del email marketing (9, Spec §2.6; creadas el 28-nov-2026):** `iapro_email_secuencia` · `iapro_email_paso` ·
  `iapro_email_estado` · `iapro_email_ultimo_envio` · `iapro_email_ultima_apertura` · `iapro_email_ultimo_clic` ·
  `iapro_email_clics` · `iapro_email_agendo_desde` · `iapro_interes`. Las escribe solo `src/lib/email/rutas.ts`.
- **Cupo del plan gratis:** HubSpot permite 10 propiedades personalizadas y van 9. Queda 1, reservada para
  `iapro_asistio` (S2, TBD-11). Una tarea que necesite otra propiedad queda BLOQUEADA: exige un plan pago (decisión de
  Sergio) o reutilizar una existente.
- Valores y tipos en la Spec §2.1.1. Campos estándar: `firstname`, `email`, `phone`, `company`, `lifecyclestage`.
- Una propiedad nueva o una opción nueva se crea **antes** en HubSpot (con el conector, con el OK de Sergio) y después
  en el código; nunca al revés. Una tarea de la fábrica no crea propiedades: lo deja como paso del responsable.

## Token y ambientes
- Un solo secreto para HubSpot: `HUBSPOT_TOKEN` (clave de servicio «Embudo iapro» del portal, con lectura y escritura de
  contactos **y de negocios**: `crm.objects.contacts.read|write` y `crm.objects.deals.read|write`), solo en las
  variables de Railway y solo en el servidor. Los alcances de negocios los necesitan RF-51 y RF-52 (crear y mover el
  negocio del lead); sin ellos la pasada de etapas responde 502 y ninguna prueba lo avisa, porque el token no se toca
  en los tests (issue #117, 22-dic-2026). Los demás secretos de la Spec RNF-02 son
  `SUPABASE_SECRET_KEY` (arriba) y los de Calendly, n8n y Brevo (skill `plataforma-automatizacion`). Nunca `NEXT_PUBLIC_HUBSPOT_*`, nunca en el repo, un test o un informe.
- **No hay portal de pruebas** (`base_pruebas` de la config es un marcador): dev y producción escriben en el mismo
  portal si tienen token. Por eso el ambiente dev de Railway va **sin** `HUBSPOT_TOKEN` (sus leads quedan en los logs)
  salvo que Sergio decida otra cosa. Sin token, `crearProveedorCrm` devuelve `null` y la salida `crm` espera
  `pendiente` en la cola: no gasta intentos ni termina `fallida` por una configuración ausente (issue #79).

- **Ambiente `dev` y la réplica (Spec §7):** `dev` tiene su propio proyecto de Supabase, `embudo-iapro-pruebas`
  (TBD-22), y el CRM se reemplaza por el adaptador `espejo` (`CRM_PROVEEDOR=espejo`, RF-93), que guarda en
  `hubspot_espejo` de esa misma base lo que iría al portal. Nada de prueba entra al proyecto `embudo-iapro` ni al
  portal `52065410` (RN-28), y los secretos de `dev` son valores propios, distintos de los de `production` (RNF-11).

## Nunca en tests ni en la fábrica
- Nunca una llamada real a HubSpot: los tests inyectan `fetchImpl` y `sleep` simulados (ver `src/lib/hubspot.test.ts`).
- La fábrica no usa el conector de HubSpot ni el host de su API (la guardia lo bloquea): leer o cambiar el portal es
  trabajo de Sergio o de una sesión suya con el conector.

## Qué mira cada agente aquí
- **revisor-codigo:** escritura solo por `src/lib/hubspot.ts` y su adaptador `proveedores/hubspot-crm.ts`, desde las
  rutas de arriba; propiedades y valores iguales a la Spec §2.1.1; el usuario nunca queda bloqueado por HubSpot.
- **revisor-seguridad:** token o clave de Supabase fuera del servidor, en el código o en un log; un componente
  `"use client"` que importe `src/lib/hubspot.ts`, `src/lib/supabase.ts` o `src/lib/registroLead.ts`; una política RLS
  que abra `leads` a una clave pública; datos personales en una URL o en un log que no sea el respaldo del lead. Token expuesto = bloqueante.
- **revisor-riesgo (juicio):** cambiar qué se escribe en HubSpot (otra propiedad, otro valor, otra llave) es al menos
  `medio` aunque el archivo sea «bajo». Ya suben solos por `factory.config.json`: `src/lib/**/*hubspot*` y
  `src/app/api/**` por `herramientas[]`; `supabase/migrations/**` (alto) y `src/lib/supabase.ts`,
  `src/lib/registroLead.ts` y `src/lib/salidas.ts` (medio) por `riesgo.reglas_proyecto` (issue #80).
- **probador · constructor:** `fetch` simulado siempre; afirmar la URL, el método, el Bearer y las propiedades enviadas.
