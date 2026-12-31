# Embudo de venta «Escritura en un clic» · Diseño de la construcción

> **Qué es:** el diseño completo de la segunda oferta del embudo iapro: vender el SaaS jurídico **Escritura en un
> clic** (`juridico.iapro.cl`) casi solo. Resuelve las decisiones de producto para que la fábrica construya sin
> preguntar. **Fuente de los textos literales** de `src/content/escritura.ts`, `src/content/email-escritura.ts` y
> `src/content/social.ts` (§12). Lo normativo está en la Spec 0.4.0 §6; si algo choca, manda la Spec.
> **Equipo (14-dic-2026):** neurociencia y marketing B2B, estrategia SaaS, legal-tech y Ley 21.719, CRM y datos,
> automatización, arquitecto del embudo y de la fábrica, diseño de UI. Fuentes: Spec 0.3.0, `docs/decisiones-*.md`,
> `docs/email/secuencia-s1.md`, los dos Excel de `SASS/docs/investigacion` (11-dic-2026: estrategia de venta, plan de
> acción, roadmap del embudo, competencia, planes), la Spec 0.2.0 del SaaS y el spike n8n + Meta del 5-dic-2026.

---

## 0. Decisiones de partida

| # | Decisión | Por qué |
|---|---|---|
| D1 | **Segunda oferta en la misma app**, no una app nueva: `oferta = escritura` junto a `diagnostico`. Rutas `/escritura`, `/escritura/empezar`, `/escritura/gracias`, `/escritura/videos` | Reutiliza UTM, consentimiento, Pixel, Supabase, HubSpot, Calendly, webhook, recordatorios y la fábrica ya instalada. Nada existente cambia de comportamiento (regla 1 de Sergio) |
| D2 | **Supabase es el cerebro** (RF8): toda decisión se calcula en la app leyendo Supabase; HubSpot, Calendly, Brevo, Meta, LinkedIn y n8n viven detrás de un **adaptador** y una variable. Lo que sale hacia ellos pasa por una **cola de salida** en Supabase (`salidas`) que n8n solo transporta | Sergio mantendrá la base de datos siempre; lo demás debe poder cambiarse. Hoy el estado del embudo vive repartido (cita y correos en HubSpot): con esta oferta deja de pasar y la S1 se migra después (TBD-20) |
| D3 | **Un solo CRM: HubSpot gratis**, con el único pipeline de negocios del plan gratis renombrado «Escritura en un clic». **No se crea `iapro_oferta`** en HubSpot: la oferta se sabe por el negocio en ese pipeline y, sobre todo, por Supabase | El plan gratis permite 10 propiedades y van 9 (la décima está reservada para `iapro_asistio`). El pipeline no consume propiedades. Airtable queda descartado: duplicaría el CRM |
| D4 | **Comentario o mensaje → respuesta automática con n8n + API de Meta**, no ManyChat (cierra TBD-05 con RF-59). ManyChat sale de `factory.config.json` | El spike del 5-dic-2026 funcionó (respuesta pública + DM con enlace); sin costo mensual; la decisión de qué responder queda en la app (cerebro) y n8n solo transporta; Sergio autorizó de antemano crear la app de Meta y los tokens |
| D5 | **Dos puertas de decisión en la landing:** «Agendar una demo de 30 minutos» (primaria) y «Probar gratis 14 días, sin tarjeta» (secundaria, al SaaS) | El nicho compra con el abogado titular (quiere ver su matriz en la demo) y el procurador prueba solo. Las dos puertas bajan la fricción y el embudo las mide por separado |
| D6 | **El embudo no cobra, no crea cuentas ni da la bienvenida:** eso ya está construido en el SaaS (Spec SASS §1.4, §1.6, §1.8, §1.9: `/crear-cuenta`, prueba de 14 días sin tarjeta, `/precios`, Mercado Pago, correos de bienvenida). RF11 se resuelve con un **contrato genérico embudo → SaaS** de dos piezas: el enlace de entrada con token y UTM, y un webhook de conversión firmado que el SaaS llama al crear la cuenta y al contratar | Es lo más genérico posible: cualquier SaaS futuro se vende con el mismo contrato (una oferta nueva en Supabase, textos nuevos, la URL del SaaS) |
| D7 | **LinkedIn primero**; Instagram y Facebook se publican igual pero se miden y se cortan si en 4 semanas no traen una demo; Google Ads después, sobre `/escritura/videos` | La estrategia del 11-dic-2026: ~400 estudios, venta directa, el nicho no está en Instagram |
| D8 | **Posicionamiento fijo:** «El software del estudio escriturador»: la IA solo lee, la plantilla es del estudio, nada sale sin la firma del abogado. Nunca «IA que redacta», nunca proveedores de IA, nunca «cero errores», ninguna cifra sin validar | La objeción de fondo es el riesgo profesional, no el precio |
| D9 | **Textos literales en `src/content/`** (§12) y en este documento; un componente nunca escribe un texto propio | Innegociable 4 del CLAUDE.md |
| D10 | El evento de Calendly «Demo Escritura en un clic» (30 min), el pipeline del CRM, la app de Meta, los workflows de n8n, las variables del hosting y los videos se configuran en la **última tanda**, en el PC de Sergio, con sus sesiones abiertas (06-videos-y-sesiones.md) | Reglas 2 y 3 de Sergio: se le pide lo estrictamente necesario, al final, señalando dónde pega |

---

## 1. El embudo como experiencia de compra: orden definitivo y principio que aplica cada paso

El equipo ordenó los RF1–RF11 de Sergio como recorrido del comprador (abogado titular de un estudio escriturador,
que ve el video en LinkedIn un martes a las 22:00 desde el celular). Cada paso tiene **un solo objetivo y un solo
botón**: el cerebro procesa mejor una decisión a la vez.

| Orden | Etapa | RF de Sergio | Qué pasa | Principio de neurociencia o marketing que aplica |
|---|---|---|---|---|
| 1 | Atención | RF1 video de publicidad | 45 a 60 s: dolor concreto en 3 s («20 minutos tipeando una escritura que ya está en la ODE»), prueba de valor en pantalla (la escritura sale en menos de 5 min con la matriz del estudio), un solo CTA | **Dolor antes que solución** (el cerebro atiende a la pérdida 2 veces más que a la ganancia); **un CTA** (la elección múltiple paraliza); **mostrar, no prometer** (el video enseña el producto real, no animaciones) |
| 2 | Interés | RF2 publicar · RF9 respuesta automática | El video se publica en LinkedIn, IG y FB con su enlace propio. Quien comenta «ESCRITURA» o escribe recibe al instante una respuesta pública corta y un mensaje directo con el enlace a `/escritura` | **Recompensa inmediata** (responder en segundos refuerza la acción); **compromiso progresivo** (comentar es un micro-sí que precede al sí grande); **prueba social visible** (los comentarios respondidos muestran movimiento) |
| 3 | Consideración | RF3 landing de venta | `/escritura`: titular con la promesa medible, los **tres entregables** como prueba de valor, cómo funciona en 3 pasos, para quién es (y para quién no), resguardos, precio desde y la prueba gratis, 5 preguntas frecuentes, dos puertas de decisión | **Coherencia** (el mismo mensaje del video, la misma cifra: no hay disonancia); **reducción del riesgo percibido** (plantilla propia, firma del abogado, sin tarjeta); **especificidad** («de 15 a 20 minutos a menos de 5» se cree más que «ahorra tiempo»); **objeciones respondidas antes de que aparezcan** (FAQ con las 5 objeciones reales de la estrategia) |
| 4 | Decisión A | RF4 agendar la demo | Flujo por pasos ya probado: contacto → 4 preguntas (rol, operaciones al mes, mutuarias, plazo) → celular → agenda. Al reservar: correo al prospecto con «qué traer» y correo a Sergio con la ficha del lead | **Compromiso progresivo** (cada pantalla pide poco); **efecto de meta** (barra de progreso «paso n de 7»); **preparación** (pedir que traiga una operación suya convierte la demo en su caso, no en una presentación) |
| 4' | Decisión B | RF11 prueba gratis sin humano | Quien prefiere probar solo va al SaaS: `/crear-cuenta` con el token del lead; el SaaS avisa al embudo cuando la cuenta existe y cuando contrata | **Autonomía** (el procurador no quiere una reunión); **sin tarjeta** (la barrera más alta del B2B chileno baja a cero); **el cierre no depende de nadie** |
| 5 | Registro | RF8 cerebro · RF5 lead → BD → CRM | Cada paso queda en Supabase (lead, respuestas, consentimiento fechado, UTM, cita, etapa). El CRM se alimenta desde la BD por la cola de salida | **Una sola verdad** (la métrica sale de un solo lugar); herramientas reemplazables |
| 6 | Seguimiento | RF6 CRM · RF7 secuencia de correo | HubSpot muestra el negocio en «Demo agendada»; Sergio lo mueve a «Demo hecha», «Prueba», «Cliente». La BD dispara la secuencia: quien calificó y no agendó recibe 3 correos (video, caso, invitación a la prueba); quien tuvo la demo y no probó, 2 más | **Valor en cada toque** (ningún «¿viste mi correo?»: cada correo trae algo útil); **escasez honesta** (la prueba dura 14 días y se dice); **frecuencia respetuosa** (mínimo 2 días entre correos, horario hábil) |
| 7 | Segunda visita y Google Ads | RF10 página de videos | `/escritura/videos`: «Cómo funciona» (3 min) y «Cómo hacer una escritura» (6 a 8 min), con los dos botones de decisión. Es la landing de Google Ads cuando llegue | **Familiaridad** (la segunda exposición convierte más que la primera); **demostración completa** para quien ya está considerando |

**Orden de construcción** (distinto del recorrido, porque primero va la base): cerebro (RF8) → landing y demo (RF3,
RF4, RF5) → CRM y correos (RF6, RF7) → cierre en línea y videos (RF11, RF10) → redes y respuesta automática (RF1, RF2,
RF9). Está en [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md).

---

## 2. Principios que se aplican en cada pieza

1. **La app decide, Supabase recuerda, n8n transporta.** Ninguna regla de negocio vive en n8n, HubSpot ni Brevo.
2. **Todo lo que sale pasa por `salidas`.** Un envío al CRM, un correo o una respuesta en una red social es una fila
   con destino, carga y clave de idempotencia; n8n la pide, la ejecuta y la confirma. Si falla, la próxima pasada la
   vuelve a pedir. Nunca se envía dos veces lo mismo.
3. **Nada bloquea a la persona.** Si Supabase, HubSpot, Calendly o Brevo fallan, la persona sigue y el dato queda en los
   logs (extiende RF-17 y RF-32).
4. **Ningún dato personal en una URL** (RN-13): los enlaces llevan tokens firmados, los UTM y nada más.
5. **Consentimiento primero** (RN-05, Ley 21.719): sin la política no se guarda nada; correos de marketing solo con la
   casilla; el celular nunca entra a una campaña; Meta (mensajes) entra a `privacidad.md` antes de responder un DM.
6. **Textos literales** de §12 en `src/content/`; español de Chile, tuteo, sin exclamaciones, sin jerga.
7. **Pruebas sin red** (RNF-04): `fetch` simulado para Supabase, HubSpot, Calendly, Brevo, Meta y n8n; cada adaptador
   pasa una batería de contrato.
8. **Móvil primero** (RNF-06): `/escritura` y `/escritura/videos` completas a 375 px.

---

## 3. Dónde vive cada pieza

| Pieza | Dónde | Nuevo o cambia |
|---|---|---|
| Migración del cerebro | `supabase/migrations/20261214120000_embudo_escritura.sql` | nuevo |
| Fila del lead con oferta | `src/lib/lead.ts` (campo `oferta`), `src/lib/supabase.ts` (`toLeadRow`), `src/lib/registroLead.ts` | cambia (compatible: `oferta` opcional, por defecto `diagnostico`) |
| Adaptadores | `src/lib/proveedores/{crm,agenda,correo,social}.ts` (interfaces) · `src/lib/proveedores/hubspot-crm.ts`, `brevo-correo.ts`, `meta-social.ts`, `calendly-agenda.ts` | nuevo (los módulos `hubspot.ts`, `calendly-webhook.ts` existentes se envuelven, no se reescriben) |
| Cola de salida | `src/lib/salidas.ts` · `src/app/api/salidas/{pendientes,hecha}/route.ts` · `n8n/workflows/pruebas/embudo-salidas.json` · `n8n/codigo/salidas.mjs` | nuevo |
| Landing de venta | `src/app/escritura/page.tsx` · `src/components/escritura/*` · `src/content/escritura.ts` | nuevo |
| Flujo por pasos de la oferta | `src/app/escritura/empezar/page.tsx` reutiliza `src/components/funnel/Funnel.tsx` con `oferta="escritura"`; preguntas y calificación en `src/lib/ofertas/escritura.ts` | nuevo + cambio compatible en `Funnel.tsx` (recibe textos y preguntas por oferta; por defecto los de `landing.ts`) |
| Calificación | `src/lib/calificacion.ts` (sin cambios) + `src/lib/ofertas/escritura.ts` (`calificarEscritura`) | nuevo |
| Agenda | `src/config/publico.ts` (`calendlyUrlEscritura`) · `src/lib/calendly-webhook.ts` (guarda además en `citas`) | cambia (compatible) |
| Avisos de la cita | `src/lib/avisos.ts` · `src/content/email-escritura.ts` | nuevo |
| Gracias | `src/app/escritura/gracias/page.tsx` | nuevo |
| CRM: negocio y etapas | `src/lib/proveedores/hubspot-crm.ts` · `src/app/api/crm/etapas/route.ts` · `n8n/workflows/pruebas/embudo-crm-etapas.json` | nuevo |
| Secuencia de correo SE | `src/lib/correos/secuencia-escritura.ts` · `src/content/email-escritura.ts` · reutiliza `src/lib/email/token.ts`, `/api/email/brevo`, `/email/baja` | nuevo + cambio compatible en `src/lib/email/rutas.ts` (eventos de Brevo con etiqueta `se-e<n>` escriben en Supabase) |
| Contrato embudo → SaaS | `src/lib/conversion.ts` · `src/app/api/conversion/route.ts` · `src/lib/enlaces-saas.ts` | nuevo |
| Página de videos | `src/app/escritura/videos/page.tsx` · `src/components/escritura/VideoYoutube.tsx` (fachada) | nuevo |
| Publicaciones | `src/lib/publicaciones.ts` · `src/app/api/publicaciones/{pendientes,hecha}/route.ts` · `n8n/workflows/pruebas/embudo-publicaciones.json` · `docs/embudo-escritura/publicaciones.md` | nuevo |
| Respuesta automática | `src/app/api/social/meta/route.ts` · `src/lib/social.ts` · `src/content/social.ts` | nuevo |
| Métrica | vista `embudo_metrica` en la migración · `docs/embudo-escritura/metrica.md` (consulta fija) | nuevo |
| Privacidad | `content/legal/privacidad.md` (Meta: comentarios y mensajes; retención 90 días) | cambia (riesgo alto) |
| Sitio | `src/content/sitio.ts` (menú: «Escritura en un clic» → `/escritura`) | cambia |

---

## 4. Modelo de datos (Supabase, el cerebro)

Todo con RLS activo y sin políticas; solo el servidor escribe con `SUPABASE_SECRET_KEY` (igual que `leads`).

### 4.1 `leads` (columnas nuevas, todas opcionales: nada existente cambia)

| Columna | Tipo | Qué guarda |
|---|---|---|
| `oferta` | text, not null, default `diagnostico` | `diagnostico` · `escritura` (y una por cada SaaS futuro) |
| `etapa_venta` | text | `lead` · `calificado` · `demo_agendada` · `demo_hecha` · `prueba` · `cliente` · `perdido`. La app la avanza; el responsable la mueve en el CRM desde `demo_hecha` (RN-18) |
| `operaciones_mes`, `mutuarias` | text | respuestas propias de la oferta escritura (§12.3); `rol` y `plazo` reutilizan sus columnas |
| `correo_secuencia`, `correo_paso`, `correo_estado`, `correo_ultimo_envio`, `correo_ultimo_clic`, `correo_clics`, `interes`, `correo_agendo_desde` | text / int / timestamptz | estado de la secuencia de la oferta (SE). La S1 sigue en HubSpot hasta TBD-20 |
| `saas_cuenta_id`, `saas_plan` | text | lo que el SaaS informó por el webhook de conversión |

### 4.2 Tablas nuevas

| Tabla | Columnas principales | Para qué |
|---|---|---|
| `citas` | `lead_id`, `oferta`, `proveedor` (`calendly`), `id_externo` unique, `inicio`, `estado` (`agendada` · `cancelada` · `hecha`), `enlace`, `reprogramar`, `reservada_en` | la cita vigente y su historia; hoy solo estaba en HubSpot |
| `salidas` | `destino` (`crm` · `correo` · `social`), `tipo` (`upsert_contacto`, `negocio`, `aviso_cita`, `secuencia`, `respuesta_comentario`, `dm`…), `lead_id` null, `carga` jsonb, `clave` unique (idempotencia), `estado` (`pendiente` · `hecha` · `fallida`), `intentos`, `error`, `creado_en`, `hecha_en` | la cola de salida que n8n transporta |
| `correo_eventos` | `lead_id`, `codigo` (`se-e1`…), `tipo` (`enviado` · `apertura` · `clic` · `rebote` · `queja` · `baja`), `enlace`, `en` | medición por clic (RN-20) |
| `publicaciones` | `red` (`instagram` · `facebook` · `linkedin`), `video` (nombre del archivo o URL), `texto`, `utm_content`, `enlace`, `programada_para`, `estado` (`borrador` · `programada` · `publicada` · `fallida` · `asistida`), `id_externo`, `publicada_en` | lo que se publica y con qué enlace |
| `interacciones` | `red`, `tipo` (`comentario` · `mensaje`), `id_externo` unique, `publicacion_id` null, `usuario_externo`, `nombre_mostrado`, `texto`, `respuesta`, `respondida_en`, `creado_en` | comentarios y mensajes recibidos y qué se respondió; se borran a los 90 días (RN-23) |
| `conversiones` | `saas`, `evento` (`cuenta_creada` · `plan_contratado` · `cuenta_cancelada`), `id_externo`, `email`, `plan`, `recibido_en`; unique (`saas`, `evento`, `id_externo`) | lo que cada SaaS informa (RF-55) |

Triggers: `leads` → `lead_eventos` (ya existe) se extiende a `etapa_venta`; `leads` → `salidas(destino='crm')` al
cambiar algo que el CRM debe saber (contacto, respuestas, calificación, etapa). Vista `embudo_metrica` (mes, oferta,
`utm_source`, `utm_content`, leads, calificados, demos agendadas, demos hechas, pruebas, clientes).

---

## 5. Adaptadores (lo reemplazable)

```ts
// src/lib/proveedores/crm.ts
export interface ProveedorCrm {
  upsertContacto(lead: LeadRow): Promise<{ idExterno: string }>;
  crearNegocio(lead: LeadRow, etapa: EtapaVenta): Promise<{ idExterno: string }>;
  moverNegocio(idExterno: string, etapa: EtapaVenta): Promise<void>;
  negociosModificadosDesde(desde: Date): Promise<Array<{ idExterno: string; etapa: EtapaVenta; email: string }>>;
}
// correo.ts: enviar(correo: CorreoArmado): Promise<{ idExterno: string }>
// social.ts: responderComentario(red, idComentario, texto) · enviarMensaje(red, idUsuario, texto) · publicarVideo(red, publicacion)
// agenda.ts: urlReserva(oferta, prefill) · leerEvento(webhook) → Cita
```

- `CRM_PROVEEDOR` (`hubspot` por defecto · `ninguno`), `CORREO_PROVEEDOR` (`brevo`), `SOCIAL_PROVEEDOR` (`meta`),
  `AGENDA_PROVEEDOR` (`calendly`). Cambiar de herramienta = un adaptador nuevo que pasa la **batería de contrato**
  (`src/lib/proveedores/contrato.test-kit.ts`, con `fetch` simulado) + la variable. Nada de `src/lib/embudo*`,
  `salidas.ts`, `correos/` ni `social.ts` cambia.
- El adaptador de HubSpot envuelve `src/lib/hubspot.ts` (upsert por email, reintentos RF-16) y suma negocios: busca
  el pipeline por su etiqueta «Escritura en un clic» y sus etapas por etiqueta, una vez, y lo guarda en memoria; no
  necesita variables nuevas.
- Las llamadas directas de hoy a HubSpot (RF-15) **siguen igual** para no romper nada; la cola marca la salida como
  hecha cuando `hubspot_sincronizado = true`, y la reintenta cuando quedó en `false` (cierra TBD-14).

---

## 6. Cola de salida y n8n

- `POST /api/salidas/pendientes` (firma `X-Iapro-Firma`, HMAC-SHA256 con `N8N_HMAC_SECRET`, igual a §2.4): devuelve
  hasta 50 salidas `pendiente` con menos de 5 intentos, ya armadas (para `correo`: destinatario, asunto, HTML, texto,
  cabeceras de baja; para `crm`: cuerpo listo para la API; para `social`: red, id y texto).
- `POST /api/salidas/hecha` `{ id, idExterno?, error? }`: marca `hecha` o suma un intento con el error. Idempotente.
- Workflow `embudo-salidas` (cada 10 min, horario hábil solo para `correo` de marketing: los avisos de cita y las
  respuestas sociales salen siempre): por destino llama a la API con la credencial que vive **solo en n8n**
  (`HUBSPOT_TOKEN` ya está en la app; `BREVO_API_KEY` y `META_PAGE_TOKEN` solo en n8n) y confirma. Sin ningún `IF`
  de negocio. JSON en `n8n/workflows/pruebas/` con su prueba de copia idéntica (como `embudo-email-envios`).
- `embudo-crm-etapas` (cada hora): pide a HubSpot los negocios modificados desde la última pasada y los manda a
  `POST /api/crm/etapas`; la app mapea etiqueta de etapa → `etapa_venta` y solo avanza (RN-18).
- `embudo-publicaciones` (cada hora): `POST /api/publicaciones/pendientes` → sube el video a la página de Facebook y
  como Reel de Instagram con la API Graph (contenedor → publicar) → `POST /api/publicaciones/hecha`. LinkedIn: solo si
  existe una app aprobada (TBD-18); si no, la fila queda `asistida` y Sergio recibe un correo con el texto y el enlace
  listos para pegar.

---

## 7. Landing de venta `/escritura` (RF3) y flujo por pasos (RF4, RF5)

**Estructura de la landing** (una pantalla, con el primer botón visible sin desplazarse a 375 px):

1. **Encabezado del sitio** (menú de `sitio.ts`) y **titular** con la promesa medible + subtítulo con el posicionamiento.
2. **Dos botones:** primario «Agendar una demo de 30 minutos» → `/escritura/empezar` (UTM de la visita o
   `utm_source=sitio_web&utm_medium=referral&utm_content=escritura`); secundario «Probar gratis 14 días» → SaaS (§9).
3. **Los tres entregables** (tarjetas: Escritura · Visto bueno · Informe final) con «hoy → con el sistema».
4. **Cómo funciona en 3 pasos** (crear la operación y subir los documentos · revisar campo a campo · descargar en Word).
5. **Para quién es / para quién no** (dos columnas cortas: baja el descarte y sube la confianza).
6. **Resguardos** (tu matriz, tu firma, tus datos; Ley 21.719).
7. **Precio desde y prueba gratis** («Planes desde $49.900 + IVA al mes. Prueba gratis 14 días, sin tarjeta.» → «Ver
   planes y precios» al `/precios` del SaaS). Un solo número: si cambia, cambia `escritura.ts` y el SaaS.
8. **Prueba social**: sección oculta hasta que exista el dato validado del cliente fundador (TBD-21).
9. **Preguntas frecuentes** (5, las objeciones reales de la estrategia).
10. **Cierre** con los dos botones otra vez y el pie del sitio.

**Flujo por pasos `/escritura/empezar`:** el mismo `Funnel` de `/empezar` (contacto → 4 preguntas → celular →
agenda → gracias), con textos, preguntas y calificación de la oferta (§12.3) y `oferta: "escritura"` en cada
`POST /api/lead`. Las casillas de privacidad y marketing, el campo trampa, los UTM, el celular (RF-24) y el Pixel son los
mismos. La agenda usa `calendlyUrlEscritura`; con el valor vacío muestra «La agenda está en configuración» (RF-07).

**Calificación (RN-17):** rol «Estudiante u otro» → «no es para ti»; mutuarias «No hago escrituras con mutuo
hipotecario» → «no es para ti»; operaciones «Ninguna todavía» o plazo «Solo estoy mirando» → «todavía no es el
momento»; lo demás califica. El descarte no manda a Instagram: ofrece la prueba gratis y los videos.

---

## 8. Demo agendada: cita y avisos (RF4)

- El webhook de Calendly (RF-25) ya guarda la cita en HubSpot; ahora además la guarda en `citas` y encola dos salidas
  de `correo` (`aviso_cita`): al prospecto («Tu demo quedó agendada: qué traer») y a Sergio (`EMAIL_AVISOS_DUENO`,
  con nombre, estudio, respuestas, UTM, enlace de la videollamada y enlace al contacto en el CRM). Cancelación →
  aviso a Sergio y `etapa_venta` vuelve a `calificado`. Los recordatorios 24 h y 1 h (RF-28) salen igual que hoy, con
  los textos de la oferta (§12.6).
- La oferta de la cita se sabe por el evento (`event_type` del webhook = evento «Demo Escritura en un clic»).
- `etapa_venta = demo_agendada` y salida `crm` de tipo `negocio` (crear el negocio en «Demo agendada»).

---

## 9. Contrato genérico embudo → SaaS (RF11)

Lo mínimo que cualquier SaaS de la fábrica necesita para cerrar la venta en línea sin un humano:

1. **Enlace de entrada** (`src/lib/enlaces-saas.ts`): `<URL_SAAS>/crear-cuenta?origen=embudo&l=<token>&utm_source=…
   &utm_medium=…&utm_campaign=…&utm_content=…`. El token es `<id del lead>.<firma>` derivado de `N8N_HMAC_SECRET` con
   propósito `saas` (como RN-13); nunca el email ni el nombre. Se usa en la landing, en `/escritura/gracias`, en los
   correos y en las respuestas automáticas (quien llega desde una red sin ser lead va sin `l`).
2. **Webhook de conversión** `POST /api/conversion`, firmado con `X-Iapro-Firma` y `CONVERSION_HMAC_SECRET` (secreto
   compartido con el SaaS, en el hosting del embudo y en Doppler del SaaS): `{ saas: "escritura", evento, idExterno,
   email, plan?, token? }`. La app: valida con zod; busca el lead por token o por email (si no existe, lo crea con
   `oferta = escritura`, `consentimiento_marketing = false` y `privacidad_aceptada_en` = la del SaaS, que la informa);
   `cuenta_creada` → `etapa_venta = prueba`, `plan_contratado` → `cliente`, `cuenta_cancelada` → `perdido`; fila en
   `conversiones` (idempotente por `saas + evento + idExterno`), `lead_eventos`, salida `crm` (mover el negocio) y la
   secuencia se detiene (RN-19).
3. **Lado del SaaS** (fuera de este repo; issue en `smorales-ia/SASS`): `/crear-cuenta` conserva `origen`, `l` y
   `utm_*` en la sesión de alta y, al crear la cuenta y al confirmarse un pago, llama al webhook con el secreto.
   El pago (Mercado Pago), la prueba de 14 días sin tarjeta, `/precios` y la bienvenida ya existen en el SaaS.

Para un SaaS futuro: una fila nueva de `oferta`, su `URL_SAAS`, sus textos y el mismo webhook. Nada más.

---

## 10. Página de videos `/escritura/videos` (RF10)

Dos videos de YouTube embebidos con **fachada**: miniatura (`i.ytimg.com`) y botón «Ver el video»; el iframe de
`youtube-nocookie.com` se carga solo al apretar, así ninguna cookie de Google entra antes de que la persona decida
(coherente con el banner de cookies). IDs en `src/config/publico.ts`: `videoComoFuncionaYoutubeId` y
`videoComoHacerEscrituraYoutubeId`; con un ID vacío esa tarjeta no aparece; con los dos vacíos, la página muestra solo
el texto y los botones. Debajo de cada video, qué se ve y cuánto dura; al final, los dos botones de decisión con
`utm_content=videos`. Es la landing de Google Ads: sin menú pesado, título y descripción propios, `og:image`. La etiqueta
de conversión de Google Ads **no** se construye ahora (TBD-19) y, cuando entre, se carga solo con consentimiento de
medición como el Pixel (RN-22).

---

## 11. Contenido y redes (RF1, RF2, RF9)

- **Video de publicidad (RF1):** 3 variantes de 45 a 60 s, una por pilar (`e01` «esto ya se automatiza», `e02` «antes y
  después», `e03` «errores comunes»), con la estructura de §12.9 y un solo CTA: «Comenta ESCRITURA y te mando el
  enlace» (IG/FB) o «El enlace está en el primer comentario» (LinkedIn). Los guiones y la tabla de publicaciones viven
  en `docs/embudo-escritura/publicaciones.md`; los videos los entrega Sergio en la última tanda (06 §1).
- **Publicar (RF2):** cada publicación es una fila de `publicaciones` con su `utm_content` (`e01`…), su enlace
  (`/escritura?utm_source=instagram|facebook|linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e01`) y
  su fecha. n8n publica en Instagram y Facebook con la API Graph; LinkedIn según TBD-18.
- **Respuesta automática (RF9):** Meta manda a `GET|POST /api/social/meta` los comentarios y mensajes de la página de
  Facebook y de la cuenta de Instagram (suscripción `comments`, `messages`, `feed`). El GET responde el reto con
  `META_VERIFY_TOKEN`; el POST verifica `X-Hub-Signature-256` con `META_APP_SECRET` sobre el cuerpo crudo. La app
  decide: comentario en una publicación de `publicaciones` → respuesta pública corta + DM con el enlace
  (`utm_source=ig_dm|fb_dm`, `utm_content` de la publicación); mensaje directo → respuesta con el enlace y las 3
  preguntas frecuentes (§12.8); comentario que no es de una publicación nuestra o es de la cuenta propia → nada;
  mismo `id_externo` dos veces → nada. Cada decisión queda en `interacciones` y sale por `salidas(destino='social')`.
  Para LinkedIn no hay API de respuesta abierta: el comentario llega como aviso a Sergio con el texto sugerido.
- **Privacidad (RN-23, RF-60):** se guardan solo el id de la plataforma, el nombre mostrado, el texto y el enlace del
  comentario o mensaje; nunca se piden datos por DM; se borran a los 90 días; `privacidad.md` lista a Meta también
  como proveedor de «comentarios y mensajes» antes de activar el webhook.

---

## 12. Textos literales de la oferta (fuente de `src/content/`)

Regla: tuteo, español de Chile, sin exclamaciones, sin «IA que redacta», sin proveedores de IA, sin cifras sin fuente.
Las cifras de tiempo son las de la estrategia (sección C) medidas en el piloto del SaaS; si el cliente fundador valida
otras, cambian aquí y en `escritura.ts`.

### 12.1 Landing `/escritura`

- **metaTitulo:** «Escritura en un clic · el software del estudio escriturador»
- **metaDescripcion:** «De 15 a 20 minutos a menos de 5 por escritura, con tu propia matriz y tu firma. Demo de 30 minutos o prueba gratis 14 días sin tarjeta.»
- **titulo:** «Tu escritura, con tu matriz, en menos de 5 minutos»
- **subtitulo:** «El sistema lee la ODE, la hoja resumen y la resolución; tú revisas campo a campo y apruebas. La escritura sale en Word con la plantilla de tu estudio. Nada sale sin tu firma.»
- **botonDemo:** «Agendar una demo de 30 minutos» · **botonPrueba:** «Probar gratis 14 días» · **notaPrueba:** «Sin tarjeta. Sin instalar nada.»
- **entregablesTitulo:** «Tres entregables, el mismo día»
  - «Escritura» · «Crea la operación, sube la ODE, la hoja resumen y la resolución del subsidio. El sistema lee los datos y tú los confirmas uno a uno con el documento al lado.» · «Hoy: 15 a 20 minutos. Con el sistema: menos de 5.»
  - «Visto bueno de notaría» · «Coteja el borrador que manda la notaría contra los datos que aprobaste y marca cada diferencia.» · «Hoy: 10 minutos. Con el sistema: menos de 5.»
  - «Informe final» · «Al aprobar la escritura queda armado el informe; con el certificado del Conservador se leen fojas, número y año, y tú los confirmas.» · «Hoy: 10 a 15 minutos. Con el sistema: el mismo día en que llega el certificado.»
- **comoFuncionaTitulo:** «Cómo funciona»
  1. «Crea la operación y sube los documentos» · «Mutuaria, proyecto y los archivos que ya tienes en la carpeta del comprador.»
  2. «Revisa campo a campo» · «Cada dato muestra de dónde salió. Lo que no está en los documentos queda en blanco, nunca inventado.»
  3. «Descarga tu escritura en Word» · «Con tu matriz, tus párrafos y tu formato. Queda guardada por comprador.»
- **paraQuienTitulo:** «Para quién es» · lista: «Estudios que escrituran mutuos hipotecarios para mutuarias y bancos» · «Abogados titulares que quieren recuperar horas sin soltar el control de una cláusula» · «Procuradores que hoy tipean lo que ya está en la ODE»
- **paraQuienNoTitulo:** «Para quién no es» · lista: «Estudios que no hacen escrituras con mutuo hipotecario» · «Quien busca una IA que redacte por él: aquí la plantilla es tuya y la firma también»
- **resguardosTitulo:** «Tu matriz, tu firma, tus datos» · lista: «La plantilla es la de tu estudio: se sube en Word y se valida» · «Ningún documento sale sin tu aprobación; cada aprobación queda en la bitácora» · «Tus datos son tuyos: se exportan completos cuando quieras y nada se usa para entrenar modelos» · «Preparado para la Ley 21.719»
- **preciosTitulo:** «Planes desde $49.900 + IVA al mes» · **preciosTexto:** «Se elige por operaciones al mes y se puede cambiar. Prueba gratis 14 días, sin tarjeta.» · **preciosBoton:** «Ver planes y precios»
- **faqTitulo:** «Preguntas frecuentes»
  - «¿La IA se puede equivocar?» → «La IA no redacta: lee los documentos y propone cada dato con su cita. Tú confirmas uno a uno, y los campos de criterio (estado civil, deslindes, superficies, resolución del subsidio) siempre exigen tu confirmación. Lo que no está en los documentos queda en blanco.»
  - «Mis escrituras cambian cada tres meses» → «Los párrafos, las mutuarias y los proyectos los edita tu propio estudio. Un cambio de ley o de criterio de un Conservador se aplica en minutos y rige para las operaciones siguientes.»
  - «¿Qué pasa con los datos de mis clientes?» → «Son del estudio. Se exportan completos cuando quieras, con retención configurable, baja y bitácora. Nada se usa para entrenar modelos.»
  - «Ya tengo mis formatos en Word» → «Exactamente. Tu matriz se sube en Word, el sistema la valida y la escritura sale en Word, en tu carpeta por comprador, como siempre.»
  - «¿Cuánto cuesta por escritura?» → «Según el plan, entre $3.500 y $4.300 por operación: menos del 5 % del honorario mínimo y menos que media hora de abogado. La prueba es gratis y sin tarjeta.»
- **cierreTitulo:** «Mira tu propia operación en la demo» · **cierreTexto:** «Trae una operación tuya y tu matriz: en 30 minutos ves la escritura salir con tu formato.»

### 12.2 Flujo `/escritura/empezar` · encabezado y contacto

- **encabezado.titulo:** «Agenda tu demo de Escritura en un clic» · **encabezado.texto:** «Son 30 minutos por videollamada, con tu propia matriz si quieres. Antes, tres datos y cuatro preguntas para preparar la demo a tu medida.»
- **contacto:** mismos campos y textos de `landing.ts` (nombre, email de trabajo, empresa → etiqueta «Estudio o empresa»), casillas de privacidad y marketing idénticas; botón «Continuar».

### 12.3 Las cuatro preguntas (valores internos → etiquetas)

| Pregunta | Título | Opciones (`value` → etiqueta) |
|---|---|---|
| `rol` | «¿Cuál es tu rol en el estudio?» | `titular` → «Abogado/a titular o socio/a» · `abogado` → «Abogado/a del estudio» · `procurador` → «Procurador/a o asistente» · `otro` → «Estudiante u otro» |
| `operaciones` | «¿Cuántas escrituras hacen al mes?» | `1-5` → «1 a 5» · `6-15` → «6 a 15» · `16-40` → «16 a 40» · `41+` → «Más de 40» · `ninguna` → «Ninguna todavía» |
| `mutuarias` | «¿Trabajan con mutuarias o bancos?» | `si` → «Sí, escrituramos para mutuarias o bancos» · `a_veces` → «A veces» · `no` → «No hago escrituras con mutuo hipotecario» |
| `plazo` | «¿Cuándo te gustaría empezar?» | `este_mes` → «Este mes» · `1-3_meses` → «En 1 a 3 meses» · `explorando` → «Solo estoy mirando» |

Descarte (RN-17): `rol = otro` → «no es para ti» (gana); `mutuarias = no` → «no es para ti»; `operaciones = ninguna` o
`plazo = explorando` → «todavía no es el momento». Lo demás califica.

### 12.4 Descarte

- **noEsParaTi:** «Esto es para estudios que escrituran mutuos hipotecarios» · «Escritura en un clic lee la ODE, la hoja resumen y la resolución de una operación con mutuo. Si tu trabajo es otro, igual puedes ver cómo funciona.» · botón «Ver cómo funciona» → `/escritura/videos`
- **noEsMomento:** «Cuando tengas la primera operación, aquí estamos» · «La demo rinde más con una operación tuya sobre la mesa. Mientras tanto puedes probar el sistema gratis 14 días con la operación de ejemplo.» · botón «Probar gratis 14 días» → SaaS

### 12.5 Celular, agenda y gracias

- **celular:** textos de `pasoCelular` de `landing.ts` (misma pantalla).
- **agenda.titulo:** «Elige la hora de tu demo» · **agenda.texto:** «Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.» · **sinConfigurar.titulo:** «La agenda está en configuración» · **sinConfigurar.texto:** «Estamos terminando de configurar el calendario. Ya recibimos tus datos y te escribiremos para coordinar la hora de tu demo.» (propio de la oferta: no dice «diagnóstico»).
- **gracias.titulo:** «Listo, tu demo está agendada» · pasos: «Revisa tu correo: ahí está la invitación con el enlace de la videollamada.» · «Ten a mano una operación tuya: la ODE, la hoja resumen y la resolución. Si quieres, también tu matriz en Word.» · «Mientras tanto, mira cómo funciona en 3 minutos.» (video `videoComoFuncionaYoutubeId`, con fachada y botón **gracias.videoBoton:** «Ver el video») · **gracias.boton:** «Probar gratis 14 días mientras esperas» → SaaS

### 12.6 Correos de la cita (transaccionales, sin casilla de marketing)

- **Al prospecto, al reservar:** asunto «Tu demo de Escritura en un clic quedó agendada» · cuerpo: «Hola {nombre}. Nos vemos el {fecha} a las {hora} (hora de Chile). Para que la demo sea con tu caso, ten a mano una operación: la ODE, la hoja resumen y la resolución del subsidio. Si quieres ver tu propia matriz funcionando, tenla en Word. Enlace de la videollamada: {enlace}. Si necesitas mover la hora: {reprogramar}.»
- **A Sergio, al reservar:** asunto «Demo agendada · {estudio} · {fecha} {hora}» · cuerpo con: nombre, estudio, email, celular, rol, operaciones al mes, mutuarias, plazo, origen (`utm_source / utm_content`), enlace de la videollamada, enlace al contacto en el CRM.
- **A Sergio, al cancelar:** asunto «Demo cancelada · {estudio}» · cuerpo: «La demo del {fecha} a las {hora} (hora de Chile) quedó cancelada.» y luego nombre, estudio, email y celular.
- **Recordatorios 24 h y 1 h:** los de `recordatorios.ts` con «demo» en vez de «diagnóstico», «Escritura en un clic» en vez de «automatización con IA», y la línea «Ten a mano una operación tuya.» en reemplazo de «Para aprovechar los 30 minutos, piensa en 1 o 2 tareas repetitivas que hoy te quitan tiempo.» (si esa línea no está, como en el de 1 h, se suma antes del enlace para reprogramar).

### 12.7 Secuencia de correo SE (solo con la casilla de marketing; mínimo 2 días entre correos; lunes a viernes 9:00 a 18:00)

| Código | Cuándo | Asunto | Idea del cuerpo (un valor, un botón) |
|---|---|---|---|
| `se-e1` | 2 h después de calificar sin agendar | «Así sale una escritura en menos de 5 minutos» | Video «Cómo funciona» y la cuenta: tiempo por operación hoy vs. con el sistema según sus «operaciones al mes». Botón «Agendar una demo» (`/agendar?t=`) |
| `se-e2` | +3 días | «Lo que cambió en un estudio de Valparaíso» | Caso del cliente fundador solo con `confirmado: true`; mientras, el bloque genérico «qué ve un estudio en su primera semana». Botón «Agendar una demo» |
| `se-e3` | +7 días | «Pruébalo con tu propia operación, gratis» | Invitación a la prueba de 14 días sin tarjeta con el enlace del SaaS (§9). Botón «Crear mi cuenta gratis». Cierra la rama «no agendó» |
| `se-e4` | 2 días después de `demo_hecha` sin `prueba` | «Tu operación, ahora en tu cuenta» | Recordar lo visto en la demo e invitar a la prueba con su matriz. Botón «Crear mi cuenta gratis» |
| `se-e5` | +7 días | «¿Qué te frenó?» | Una pregunta honesta y las 3 respuestas más comunes (riesgo, formatos, precio) con un párrafo cada una. Botón «Agendar 15 minutos» |

Pie legal igual a S1: baja en un clic (`/email/baja?t=`), política de privacidad y datos de `empresa.ts`.

### 12.8 Respuestas automáticas en redes (`social.ts`)

- **Comentario en una publicación nuestra (pública):** «Te lo mandé por mensaje directo. Ahí está el enlace para ver cómo funciona y agendar la demo.»
- **Mensaje directo tras el comentario:** «Hola. Este es el enlace para ver Escritura en un clic con tu propia operación: {enlace}. Puedes agendar una demo de 30 minutos o probarlo gratis 14 días sin tarjeta.»
- **Mensaje directo espontáneo:** «Hola. Gracias por escribir. Escritura en un clic lee la ODE, la hoja resumen y la resolución y deja la escritura en Word con tu propia matriz, en menos de 5 minutos. Aquí puedes verlo y agendar una demo: {enlace}. Tres respuestas rápidas: la IA no redacta, solo lee y tú apruebas · tu matriz se sube en Word · la prueba es gratis 14 días, sin tarjeta.»
- **Aviso a Sergio por un comentario en LinkedIn:** asunto «Comentario en LinkedIn · {publicación}» con el texto, el enlace del comentario y la respuesta sugerida (la pública de arriba).

### 12.9 Guion del video de publicidad (RF1, 45 a 60 s, vertical, pantalla real del SaaS, voz de Sergio)

| Segundo | Qué se ve | Qué se dice |
|---|---|---|
| 0–3 | Una ODE en pantalla y un Word vacío | «Veinte minutos tipeando una escritura que ya está escrita en la ODE.» |
| 3–15 | Crear la operación y subir los tres documentos | «Esto lee la ODE, la hoja resumen y la resolución del subsidio.» |
| 15–35 | Revisión campo a campo con el documento al lado | «Tú confirmas cada dato con el documento al lado. Lo que no está, queda en blanco. Nada sale sin tu firma.» |
| 35–50 | La escritura abriéndose en Word con la matriz del estudio | «Y la escritura sale en Word, con tu propia matriz, en menos de cinco minutos.» |
| 50–60 | Pantalla final con la marca | IG/FB: «Comenta ESCRITURA y te mando el enlace.» · LinkedIn: «El enlace está en el primer comentario.» |

Variantes: `e01` como está; `e02` abre con «antes y después» (cronómetro); `e03` abre con «los tres errores de tipeo
que más devuelve la notaría». Mismo cierre.

---

## 13. API nueva (todas en `src/app/api/`)

| Ruta | Quién la llama | Firma | Qué hace |
|---|---|---|---|
| `POST /api/salidas/pendientes` | n8n `embudo-salidas` | `X-Iapro-Firma` (`N8N_HMAC_SECRET`) | Devuelve hasta 50 salidas armadas |
| `POST /api/salidas/hecha` | n8n | igual | Marca hecha / suma intento |
| `POST /api/crm/etapas` | n8n `embudo-crm-etapas` | igual | Etapa del CRM → `etapa_venta` (solo avanza) |
| `POST /api/publicaciones/pendientes` · `/hecha` | n8n `embudo-publicaciones` | igual | Publicaciones programadas / resultado |
| `POST /api/conversion` | el SaaS | `X-Iapro-Firma` (`CONVERSION_HMAC_SECRET`) | Cuenta creada, plan contratado, cancelación |
| `GET /api/social/meta` | Meta (verificación) | `hub.verify_token` = `META_VERIFY_TOKEN` | Responde `hub.challenge` |
| `POST /api/social/meta` | Meta (webhook) | `X-Hub-Signature-256` (`META_APP_SECRET`) | Decide y encola respuestas |

`POST /api/lead` cambia solo en aceptar `oferta` (opcional; por defecto `diagnostico`) y las respuestas de la oferta.

## 14. Variables de entorno nuevas

| Variable | Dónde | Secreta | Para qué |
|---|---|---|---|
| `EMAIL_AVISOS_DUENO` | hosting de la app (production) | no | A quién llegan los avisos de demo agendada y los comentarios de LinkedIn |
| `CONVERSION_HMAC_SECRET` | hosting de la app y Doppler `sass-juridico` | sí | Firma del webhook de conversión |
| `META_APP_SECRET`, `META_VERIFY_TOKEN` | hosting de la app | sí | Webhook de Meta |
| `META_PAGE_TOKEN` | solo n8n (credencial) | sí | Responder, enviar DM y publicar con la API Graph (token de página de larga duración) |
| `CRM_PROVEEDOR`, `CORREO_PROVEEDOR`, `SOCIAL_PROVEEDOR`, `AGENDA_PROVEEDOR` | hosting de la app | no | Elegir adaptador; por defecto `hubspot`, `brevo`, `meta`, `calendly` |
| `NEXT_PUBLIC_CALENDLY_URL_ESCRITURA`, `NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID`, `NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID`, `NEXT_PUBLIC_SAAS_ESCRITURA_URL` | opcionales; sus valores viven en `src/config/publico.ts` | no | Agenda, videos y URL del SaaS (`https://juridico.iapro.cl` por defecto) |

## 15. Seguridad y privacidad

- Todo webhook entrante se verifica sobre el cuerpo crudo antes de leerlo y se valida con zod; un cuerpo desconocido
  responde 200 sin escribir (como RF-36).
- Ningún token de Meta ni de Brevo entra a la app: viven en n8n. `HUBSPOT_TOKEN` sigue solo en la app.
- `salidas.carga` nunca guarda el celular para destinos `correo` de marketing ni `social`.
- `interacciones` se purga a los 90 días con la función `interacciones_purgar()` de Supabase. La llama `embudo-salidas`
  una vez al día (a las 4:00 de Chile) por la ruta firmada `POST /api/interacciones/purgar`, sin decidir nada: n8n no
  habla con Supabase. El día que `pg_cron` esté habilitado en el proyecto, esta obligación legal debe colgar de
  `pg_cron` y no de n8n: se programa la misma función y se quita el disparo diario del workflow, sin tocar el código.
- Rate limit del webhook social: más de 60 eventos por minuto → se acusan con 200 y se descartan (log).
- `privacidad.md`: Meta pasa de «medición (Pixel)» a «medición, comentarios y mensajes»; Supabase, HubSpot, Calendly,
  Brevo y el hosting ya están. El SaaS no recibe datos del embudo (solo el token); el embudo recibe del SaaS el email y
  el plan: queda dicho en la política como «estado de la cuenta en el servicio contratado».

## 16. Fuera de esta versión (y cuándo entra)

| Qué | Cuándo |
|---|---|
| Migrar el estado de la S1 (§2.6) de HubSpot a Supabase | TBD-20, tanda propia después de la E |
| Publicar en LinkedIn por API | TBD-18, cuando exista la app aprobada; mientras, publicación asistida |
| Etiqueta de conversión de Google Ads | TBD-19, con consentimiento, cuando se abra la cuenta de Ads |
| Prueba social del cliente fundador en la landing | TBD-21, con el dato medido y el permiso escrito |
| Calculadora de ahorro en la landing | Después de medir la conversión de la landing sin ella (una variable a la vez) |
| WhatsApp como canal de respuesta | No en 2027: el celular nunca entra a campañas |

## 17. Lo que pone el responsable (y cuándo)

Todo en la **última tanda**, desde una sesión en su PC con sus sesiones abiertas (06-videos-y-sesiones.md §2 y §3):
evento de Calendly, pipeline del CRM, migración aplicada en Supabase, variables del hosting, app y webhook de Meta,
token de página, workflows en n8n, videos subidos a YouTube e IDs pegados, enlaces con UTM en LinkedIn y en el SaaS,
secreto de conversión en Doppler. Antes de eso, solo mezcla los PR y quita la etiqueta `revision-responsable`.
