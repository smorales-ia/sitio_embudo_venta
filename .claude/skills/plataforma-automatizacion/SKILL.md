---
name: plataforma-automatizacion
description: La automatización de este proyecto — la app decide, Supabase recuerda y n8n solo transporta (Spec §2.4 recordatorios de la cita, §2.6 secuencia S1 y, desde la 0.4.0, §6.3 la cola de salida `salidas` con su clave idempotente, §6.5 las etapas del CRM y §6.9 las publicaciones y la respuesta automática), con rutas firmadas con HMAC (`X-Iapro-Firma`) y webhooks firmados de Calendly, Brevo y Meta; las salidas `crm` las manda la propia app con su token y n8n solo entrega `correo` y `social`; cada herramienta se usa por su adaptador de `src/lib/proveedores/`; comentarios y mensajes se responden con n8n + API Graph de Meta (RF-59; ManyChat se descartó el 14-dic-2026); Calendly y HubSpot hacen lo suyo con sus funciones nativas; qué nunca hace una tarea de la fábrica con estas plataformas; qué revisa seguridad y qué sube el riesgo. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Plataforma de automatización · n8n (transporta) y Meta (comentarios, mensajes y publicaciones)

Skill de proyecto de nombre fijo. Si choca con la spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo:
Spec §2.4, §2.6, §6.3, §6.5 y §6.9 (por el mapa, skill `leer-spec`), `docs/embudo-escritura/01-diseno-construccion.md`
(§5, §6, §11, §15), `docs/decisiones-celular-recordatorios-email.md` §2 y `docs/brain/infra-y-cuentas.md` §4 y §5.

**Reparto con la skill `plataforma-datos`:** allá manda todo lo que es *almacén* (la tabla `leads`, el upsert por email,
las propiedades `iapro_*` de HubSpot, las claves de Supabase). Acá manda *quién mueve qué entre herramientas*: la cola
de salida, los workflows, los webhooks y las firmas. Lo que la cola escribe en HubSpot sigue las reglas de
`plataforma-datos`; cómo llega hasta allá, las de esta skill.

## La regla de oro: la app decide, Supabase recuerda, n8n transporta

- Ninguna regla de negocio vive en n8n. La calificación está en `src/lib/calificacion.ts` y, cuando se construya la
  oferta `escritura`, en `src/lib/ofertas/`; el estado del lead, en Supabase, con HubSpot como copia de
  trabajo.
- Un flujo que necesite «decidir» algo se lo **pregunta a una ruta firmada de la app**. Nunca lo resuelve él.
- Lo vigila la prueba guardiana `src/lib/n8n-sin-negocio.test.ts` (RN-15), que corre en el gate y revisa, archivo por
  archivo, que:
  - ningún JSON de `n8n/workflows/pruebas/` tenga `Switch` ni `Filter`, ni más de un `IF`, y que el único `IF` admitido
    sea el de «hay filas o no» (C2 a C4);
  - ningún workflow ni archivo de `n8n/codigo/` nombre un campo con que la app decide (`calificacion`, `etapa_venta`,
    `oferta`, `paso_embudo`, `correo_*`, `interes`, `lifecyclestage`, `consentimiento_marketing`… · C5);
  - fuera de `src/lib/proveedores/` nadie importe un adaptador concreto ni lea `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`,
    `SOCIAL_PROVEEDOR` ni `AGENDA_PROVEEDOR` (C7);
  - `src/lib/salidas.ts` y las rutas de `src/app/api/salidas/` no importen HubSpot ni un adaptador, y no nombren
    `api.hubapi.com`, `api.brevo.com` ni `graph.facebook.com` (C8);
  - `api.hubapi.com` solo aparezca en `src/lib/hubspot.ts` y en `src/lib/proveedores/`, y los hosts de correo y redes
    en ningún archivo de `src/` (C9);
  - ni un workflow ni el código de n8n nombren `api.hubapi.com` ni `HUBSPOT_TOKEN` (C10): **n8n no habla con el CRM**.
- Si una tarea necesita romper alguna de esas reglas, queda BLOQUEADA: es un cambio de arquitectura, no de código.

## La cola de salida `salidas` (Spec RF-44 · construida)

Todo lo que sale del embudo hacia una herramienta pasa por la tabla `salidas` de Supabase
(`supabase/migrations/20261214120000_embudo_escritura.sql`, ya aplicada en producción). La lógica está en
`src/lib/salidas.ts` y sus rutas en `src/app/api/salidas/`.

- **Una fila por salida:** `destino` (`crm` · `correo` · `social`), `tipo`, `lead_id`, `carga` (jsonb), `clave`,
  `estado` (`pendiente` · `hecha` · `fallida`), `intentos`, `error`, `id_externo`, `creado_en`, `hecha_en`.
- **`clave` es única y hace la salida idempotente:** `encolarSalida` inserta con
  `on_conflict=clave` y `Prefer: resolution=ignore-duplicates`, así que repetir la misma clave **no** crea otra fila ni
  manda nada dos veces. Una salida nueva elige una clave que se pueda recalcular (`<destino>:<id>:<momento>`).
- **Los triggers de `leads` encolan solos** la copia al CRM: `leads_crm_alta` (al insertar) y `leads_crm_cambio` (al
  cambiar nombre, teléfono, empresa, paso, calificación, consentimiento, las respuestas, los UTM o `etapa_venta`)
  insertan una salida `crm` de tipo `upsert_contacto` con clave `crm:<id del lead>:<actualizado_en en microsegundos>`.
  Una tarea **no** encola el upsert al CRM a mano: ya lo hace la base.
- **Límites:** hasta 50 salidas por pasada (`MAX_SALIDAS_POR_PASADA`) y 5 intentos por salida (`MAX_INTENTOS`); al
  quinto queda `fallida` y nadie la vuelve a entregar.
- **Nadie se queda sin avanzar** (RN-16): si Supabase, el CRM, la agenda, el correo o la red fallan, la persona sigue y
  el dato queda `pendiente` (o completo en los logs de Railway si Supabase no respondió).

### Cómo viaja cada destino

| Destino | Quién lo entrega | Cómo |
|---|---|---|
| `crm` | **La propia app**, en la misma pasada de `POST /api/salidas/pendientes` | Con el `ProveedorCrm` inyectado (`src/lib/proveedores/hubspot-crm.ts`): el token del CRM nunca sale del servidor. Una salida de un lead que HubSpot ya recibió por RF-15 **nace `hecha`** (`naceHecha`: `hubspot_sincronizado = true` y `hubspot_intento_en` ≥ `creado_en`); la de uno en `false` se reintenta, y así cierra TBD-14. Con `CRM_PROVEEDOR=ninguno` —o con `hubspot` sin `HUBSPOT_TOKEN`, que además deja el log `crm_sin_token`— la salida espera `pendiente`. Los tipos `negocio` y `mover_negocio` (RF-51) los construyó la tanda escritura C y están en `main` desde el 21-dic-2026 |
| `correo` | **n8n** (`embudo-salidas`) | La app devuelve el correo **ya armado** (destinatario, nombre, asunto, HTML, texto, cabeceras de baja, etiqueta); n8n lo manda con la API transaccional de Brevo (`BREVO_API_KEY`, solo en n8n) y confirma |
| `social` | **n8n** (`embudo-salidas`) | La app devuelve `red` (`instagram` o `facebook`), `objetivo` (id del comentario o del usuario, solo dígitos y `_`) y `texto`; n8n llama a la API Graph con `META_PAGE_TOKEN` (solo en n8n): `tipo = dm` → `/me/messages`; `tipo = respuesta_comentario` → `/<objetivo>/replies` en Instagram o `/<objetivo>/comments` en Facebook |

- `POST /api/salidas/pendientes` (firmado, cada 10 min) devuelve solo `correo` y `social` armadas; una carga incompleta
  suma un intento y no se entrega, y el log dice qué **campos** faltaron, nunca sus valores. Al armar nunca se copia
  otra clave de la carga (por ejemplo el celular).
- `POST /api/salidas/hecha` recibe `{ id, idExterno? }` (marca `hecha`) o `{ id, error }` (suma un intento). Es
  idempotente: una salida que ya no está `pendiente` responde 200 sin cambiar nada; un id que no existe, 404.

## Los workflows de hoy

Cada workflow vive en `n8n/workflows/pruebas/<nombre>.json`, sin credenciales, con su prueba de copia idéntica, y el
código de sus nodos en `n8n/codigo/<nombre>.mjs` (bloque puro entre marcas `<bloque-puro …>`).

| Workflow | Cada | Qué hace | Prueba de copia |
|---|---|---|---|
| `embudo-recordatorios` | 10 min | Pregunta a `GET /api/recordatorios/pendientes`, envía con Brevo el texto que la app armó (§2.4.1) y confirma en `POST /api/recordatorios/enviado` (RF-26 a RF-28) | `src/lib/recordatorios-n8n.test.ts` |
| `embudo-email-envios` | 10 min | Pide a `POST /api/email/pendientes` los correos de la secuencia S1 ya armados, los envía con Brevo con etiqueta `s1-e<n>` y confirma en `POST /api/email/enviado` (RF-34, RF-35, RF-39) | `src/lib/email/n8n.test.ts` |
| `embudo-salidas` | 10 min | Pide `POST /api/salidas/pendientes`, entrega `correo` con Brevo y `social` con la API Graph, y confirma en `POST /api/salidas/hecha` (RF-44). Si Brevo o Meta fallan, confirma con `error` y la pasada siguiente lo reintenta | `src/lib/salidas-n8n.test.ts` |
| `embudo-crm-etapas` | 1 hora | Lleva a `POST /api/crm/etapas` los negocios del pipeline modificados desde la pasada anterior y termina en error si la app no responde bien (RF-52; bloque puro `n8n/codigo/crm-etapas.mjs`) | `src/lib/crm-etapas-n8n.test.ts` |
| `supabase-despierto` | diario, 8:00 de Chile | Llama a `GET /api/salud` para que el plan gratis de Supabase no se pause y, por la salida de error del nodo HTTP, avisa por correo a `EMAIL_REMITENTE` (#119; skill `plataforma-datos`) | `src/lib/supabase-despierto.test.ts` |

Pendiente de su tanda, con su issue: `embudo-publicaciones` (cada hora, sube el video como Reel de
Instagram y como video de la página de Facebook con contenedor → publicar, y confirma con `id_externo` · RF-58).

## Firmas y webhooks

- **Hacia la app, desde n8n:** encabezado `X-Iapro-Firma: t=<unix>,v1=<hex>`, HMAC-SHA256 de `<t>.<cuerpo crudo>` con
  `N8N_HMAC_SECRET`; tolerancia de 180 s y comparación en tiempo constante (`src/lib/firma.ts`). Sin firma válida, 401;
  sin secreto, 503 con su log (`salidas_sin_config`, `recordatorios_sin_config`), sin exponer el detalle.
- **Calendly → app:** `POST /api/calendly` recibe `invitee.created` e `invitee.canceled` y verifica
  `Calendly-Webhook-Signature` con `CALENDLY_WEBHOOK_SECRET` (RF-25). `CALENDLY_TOKEN` se usa una sola vez, para
  suscribir el webhook (`src/lib/calendly-suscribir.test.ts`).
- **Brevo → app:** `POST /api/email/brevo` con `Authorization: Bearer <BREVO_WEBHOOK_TOKEN>` (RF-36).
- **Meta → app (RF-59, pendiente):** `GET /api/social/meta` responde `hub.challenge` solo si `hub.verify_token` es
  `META_VERIFY_TOKEN`; `POST /api/social/meta` verifica `X-Hub-Signature-256` con `META_APP_SECRET` sobre el cuerpo
  crudo. Más de 60 eventos por minuto se acusan con 200 y se descartan.
- **Regla común:** todo webhook que entra a la app se verifica con su firma o su secreto **sobre el cuerpo crudo, antes
  de leerlo**, y después se valida con zod. Nunca se confía en el cuerpo. El secreto vive solo en las variables del
  servidor.

## Los adaptadores: la app arma, la herramienta no se llama desde la app

- Toda herramienta externa se usa por su adaptador de `src/lib/proveedores/` (Spec RNF-08), elegido por variable con
  `elegirProveedor` (`CRM_PROVEEDOR=hubspot`, `CORREO_PROVEEDOR=brevo`, `SOCIAL_PROVEEDOR=meta`,
  `AGENDA_PROVEEDOR=calendly`; `ninguno` apaga ese tipo). Las variables no son secretas.
- `ProveedorCorreo` y `ProveedorSocial` **solo arman la salida** para la cola: el envío real lo hace n8n con su
  credencial. Ningún archivo de la app llama a la API de Brevo ni a la de Meta.
- `ProveedorCrm` sí habla con la herramienta, desde el servidor, y es el único que puede: `upsertContacto`,
  `crearNegocio`, `moverNegocio`, `negociosModificadosDesde`.
- `ProveedorAgenda` arma el enlace de reserva y lee el aviso ya verificado (`urlReserva`, `leerEvento`).
- Un adaptador nuevo pasa la batería de contrato `src/lib/proveedores/contrato.test-kit.ts` con `fetch` simulado.
  Cambiar de herramienta no toca `src/lib/embudo*`, `salidas.ts`, `correos/` ni `social.ts`.

## Comentarios y mensajes: n8n + API de Meta, nunca ManyChat

- **ManyChat ya no es plataforma del proyecto** (decisión D4 del 14-dic-2026, tras el spike del 5-dic-2026; TBD-05 queda
  cerrado y ManyChat salió de `factory.config.json`). Una tarea que lo proponga, lo nombre en el código o lo vuelva a
  agregar a la configuración queda BLOQUEADA. Documentos viejos que todavía dicen ManyChat
  (`docs/contenido/perfil-instagram.md`) son historia: manda RF-59.
- El camino de hoy (RF-59, pendiente de su tanda): Meta avisa a `POST /api/social/meta` → **la app decide** mirando
  `publicaciones` e `interacciones` → encola la respuesta pública corta y el DM con el enlace como salidas `social` →
  `embudo-salidas` las entrega con la API Graph. Comentarios de la cuenta propia, de publicaciones ajenas o con un
  `id_externo` ya visto no hacen nada, con 200.
- De comentarios y mensajes se guarda solo lo que permite RN-23 (id de la plataforma, nombre mostrado, texto, enlace y
  respuesta dada). Nunca se piden datos personales por mensaje y nunca se escribe a quien no escribió primero. Meta
  tiene que figurar en `content/legal/privacidad.md` (RF-60) **antes** de activar el webhook.
- LinkedIn no tiene API de respuesta abierta ni app aprobada (TBD-18): su fila de `publicaciones` queda `asistida` y se
  encola un correo a `EMAIL_AVISOS_DUENO` con el texto y el enlace listos para pegar. Un comentario de LinkedIn no se
  responde solo: se avisa con la respuesta sugerida.

## Lo que Calendly y HubSpot hacen con lo suyo

- **Calendly** (plan gratis) solo hospeda el evento «Diagnóstico Gratuito iapro» (30 min, videollamada) incrustado con
  su script oficial, y avisa cada reserva, reprogramación y cancelación por webhook firmado. **Sus recordatorios nativos
  piden plan pago**, así que los recordatorios los decide la app (§2.4) y los manda n8n. El enlace vive en
  `src/config/publico.ts`, nunca en n8n.
- **HubSpot** aporta su pipeline de negocios del plan gratis («Escritura en un clic», etapas Lead · Demo agendada · Demo
  hecha · Prueba · Cliente · Perdido): el responsable lo crea a mano y el adaptador busca pipeline y etapas **por su
  etiqueta** (RF-43, RF-51). HubSpot no automatiza nada por su cuenta: no hay workflows de HubSpot, ni secuencias, ni
  listas activas. Cuando el responsable mueve un negocio a mano, eso vuelve al cerebro por `POST /api/crm/etapas`
  (RF-52) y se aplica solo si es un avance (RN-18).

## Reglas

- Toda URL que se mande por DM, comentario o correo lleva sus UTM (`utm_source`, `utm_content` propio de cada
  publicación o correo), porque la métrica se separa por `utm_content`. **Nunca** lleva un dato personal: los enlaces de
  los correos van con token `<id>.<firma>` (RN-13).
- Los correos y los recordatorios salen armados desde la app, con sus textos literales de `src/content/`. n8n no
  compone ni completa un texto.
- Un flujo nuevo en n8n, una suscripción nueva en Meta o el webhook de Calendly se activan en la última tanda, en el PC
  de Sergio (`docs/embudo-escritura/06-videos-y-sesiones.md`); la fábrica solo deja el JSON y el paso con su botón
  exacto.
- La instancia es el **n8n iapro · PRODUCCIÓN** (`n8n-production-8d8d4569…`, proyecto `embudo-iapro` · `production`).
  No hay n8n de pruebas de iapro todavía. Hay otros n8n de otros clientes cuya dirección empieza igual: una sesión
  **siempre** nombra cuál usa y si es producción o pruebas, con el formato de `docs/brain/infra-y-cuentas.md` §4
  («n8n **iapro** · **PRODUCCIÓN**»), nunca «el n8n» a secas.
- `plataformas.automatizacion` de `factory.config.json` dice n8n y los hosts de la API Graph (`graph.facebook.com`,
  `graph.instagram.com`): la guardia bloquea que una sesión de la fábrica les escriba directo.

## Secretos (Spec RNF-02 y RNF-07)

| Secreto | Dónde vive |
|---|---|
| `N8N_HMAC_SECRET` | Servidor **y** n8n (firma las dos puntas) |
| `CALENDLY_WEBHOOK_SECRET` | Servidor |
| `CALENDLY_TOKEN` | Servidor (solo para suscribir el webhook una vez) |
| `BREVO_WEBHOOK_TOKEN` | Servidor y el webhook de Brevo |
| `BREVO_API_KEY` | **Solo n8n** |
| `META_APP_SECRET`, `META_VERIFY_TOKEN` | Servidor |
| `META_PAGE_TOKEN` | **Solo n8n** (responder, enviar mensajes y publicar) |
| `CONVERSION_HMAC_SECRET` | Servidor del embudo y gestor de secretos del SaaS |

Nunca en el repo, en el cliente, en un test, en un log ni en un informe, y nunca con prefijo `NEXT_PUBLIC_`.
`EMAIL_AVISOS_DUENO`, `EMAIL_REMITENTE`, `EMAIL_REMITENTE_MARKETING` y las cuatro variables `*_PROVEEDOR` son del
servidor pero no son secretas.

## Nunca en tests ni en la fábrica

- Nunca se llama una API real de n8n, Calendly, Brevo, Meta ni LinkedIn desde un test: `fetch` simulado siempre, con
  reloj y logger inyectados.
- Una sesión de la fábrica no configura n8n, Calendly, Brevo ni Meta, no publica ni despublica un workflow, no suscribe
  un webhook y no manda un DM, un comentario ni una publicación de prueba: todo eso queda como paso del responsable con
  su botón exacto.
- Una sesión de la fábrica no toca el n8n de otro cliente, ni siquiera para mirar.
- Un JSON de workflow nunca lleva credenciales ni ids de credencial: los nodos leen `$env`.

## Qué mira cada agente aquí

- **revisor-seguridad:** un secreto de webhook o una clave de API en el código, un test, un log o un JSON de workflow;
  un webhook entrante sin verificar sobre el cuerpo crudo (o verificado **después** de leerlo); `META_PAGE_TOKEN` o
  `BREVO_API_KEY` en la app; `HUBSPOT_TOKEN` o `api.hubapi.com` en n8n; datos personales en la URL de un DM, de un
  comentario o de un correo; un log de salida que imprima el valor de un campo de la carga en vez de su nombre; una
  firma comparada con `===` en vez de en tiempo constante. Un secreto expuesto es bloqueante.
- **revisor-codigo:** n8n no decide (la guardia `n8n-sin-negocio.test.ts` en verde y sin excepciones nuevas); cada
  salida es idempotente por `clave` y cada confirmación es idempotente por estado; los enlaces llevan UTM; la app no
  llama a la API de Brevo ni de Meta; el JSON del workflow y el bloque puro de `n8n/codigo/` son copia idéntica.
- **revisor-ux:** los textos que viajan por correo, DM o comentario son los literales de `src/content/`, en español de
  Chile con tuteo, y las horas van en hora de Chile.
- **revisor-riesgo (juicio):** un cambio que el gate no puede verificar en n8n, Meta, Brevo o Calendly → `alto`; tocar
  `infra/n8n/prd/**` → `alto`; un Route Handler nuevo que reciba webhooks → al menos `medio` (ya sube por
  `src/app/api/**`); cambiar la clave, el estado o los límites de `salidas`, o lo que un trigger de `leads` encola →
  al menos `medio`, porque se puede mandar dos veces o dejar de mandar. Ya suben solos por
  `riesgo.reglas_proyecto` de `factory.config.json`: `n8n/workflows/**` y `n8n/codigo/**` (alto) y `src/lib/salidas.ts`
  (medio) — el juicio solo puede subirlos (issue #80).
