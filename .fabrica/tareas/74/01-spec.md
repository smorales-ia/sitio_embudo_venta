# Spec · bloque 5/7 · avisos al prospecto y al dueño (tarea 74)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-48 · C1». -->

- **Bloque:** 5/7 · **RF:** RF-48 · **Base:** no

---

<!-- 01-spec-RF-48.md -->
# Spec · tarea 74 · RF-48 · avisos de la demo al prospecto y al dueño por la cola de salida

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #74 · **Bloque:** 5/7 (avisos al prospecto y al dueño)

## 1. Objetivo
Cuando alguien reserva una demo de la oferta `escritura`, la app deja en la cola de salida (`salidas`, destino
`correo`) dos correos de servicio: uno a la persona («qué traer», enlace y cómo mover la hora) y otro al dueño del
producto con los datos del lead para preparar la demo; si la persona cancela, el dueño recibe un aviso. Los
recordatorios de 24 h y 1 h de esa cita salen con los textos de la oferta. n8n los entrega (tanda A); la oferta
`diagnostico` no cambia.

## 2. Contexto (fuentes)
- **Spec RF-48** (§6.4): dos correos transaccionales al reservar (`salidas`, destino `correo`, tipo `aviso_cita`): al
  prospecto («Tu demo de Escritura en un clic quedó agendada», con qué traer, enlace y reprogramar) y a
  `EMAIL_AVISOS_DUENO` («Demo agendada · {estudio} · {fecha} {hora}», con nombre, estudio, email, celular, respuestas,
  origen, enlace y contacto en el CRM); la cancelación avisa a `EMAIL_AVISOS_DUENO`; textos de
  `src/content/email-escritura.ts` (diseño §12.6); horas en hora de Chile; sin `EMAIL_AVISOS_DUENO` el aviso al dueño
  no se encola y queda en los logs; los recordatorios de RF-28 salen igual, con los textos de la oferta. Criterio de
  la Spec: `src/lib/avisos.test.ts` («arma los dos avisos con la hora de Chile», «sin EMAIL_AVISOS_DUENO solo encola
  el del prospecto», «la cancelación avisa al dueño»). Sin ⚠ en el mapa.
- **Textos literales:** `docs/embudo-escritura/01-diseno-construccion.md` §12.6 (líneas 335 a 340): asunto y cuerpo
  del aviso al prospecto, asunto y lista de campos del aviso al dueño, asunto «Demo cancelada · {estudio}» y la regla
  de los recordatorios («los de `recordatorios.ts` con «demo» en vez de «diagnóstico» y la línea «Ten a mano una
  operación tuya»»). Etiquetas de las respuestas: §12.3 (línea 312). Rótulos de los campos del aviso al dueño: fuente
  visual `docs/embudo-escritura/v0/correos/content/escritura.ts` (`avisoDemoDueno.campos`, líneas 26 a 41).
- **Diseño §8** (líneas 203 a 211): el webhook de Calendly guarda la cita y encola los dos avisos; la cancelación
  avisa al dueño. **Diseño §3** fila «Avisos de la cita» (`src/lib/avisos.ts` · `src/content/email-escritura.ts`,
  línea 84). **Diseño §4.2** fila `salidas` (`tipo` `aviso_cita`, `clave` única para la idempotencia). **Diseño §6**
  (los avisos de cita salen siempre, sin horario hábil: lo resuelve el workflow de la tanda A). **Diseño §15** (el
  celular no va en `salidas.carga` de correo de marketing ni de redes; estos avisos son de servicio y RF-48 pide el
  celular en el del dueño).
- **Spec RN-16** (§6.3): si Supabase o el correo fallan, la persona sigue avanzando y el dato queda en `salidas` o en
  los logs. **Spec RNF-07** (§4): `EMAIL_AVISOS_DUENO` es variable del servidor, no secreta; ningún test ni log
  imprime su valor. **Spec RF-25** (§2.4): una reprogramación llega como cancelación con `rescheduled` más una reserva
  nueva. **Spec RF-26 y §2.4.1**: los recordatorios los arma la app; día y hora en hora de Chile. **RN-08**: los
  mensajes de servicio no miran el consentimiento de marketing.
- **Spec RF-44** (tanda A, construido): `encolarSalida` de `src/lib/salidas.ts` (POST a `/rest/v1/salidas?on_conflict=clave`
  con `Prefer: resolution=ignore-duplicates`); la carga `correo` exige `destinatario`, `asunto`, `html` y `texto`.
- **RF-47** (bloque 4 de esta tanda, se construye antes): deja en `manejarWebhookCalendly` la lectura del lead en
  Supabase, la oferta de la reserva y la fila de `citas` (`id_externo`, `inicio`, `enlace`, `reprogramar`). Este
  bloque usa eso; no lo rehace.
- Skills: `plataforma-datos` (PostgREST con `fetch`, el email nunca en la URL de Supabase, HubSpot solo por
  `src/lib/hubspot.ts`, sin propiedades nuevas), `plataforma-automatizacion` (la app decide y arma, n8n transporta),
  `reglas-proyecto` (textos literales en `src/content/`, tuteo, sin exclamaciones), `stack-app` (Route Handler sin
  `runtime`; servicios simulados en los tests).
- **Medido (FA-48), 16-dic-2026:** no existen `src/lib/avisos.ts`, `src/lib/avisos.test.ts` ni
  `src/content/email-escritura.ts`; `src/lib/calendly-webhook.ts` solo escribe en HubSpot (aún sin Supabase: lo suma
  RF-47); `src/lib/recordatorios.ts` lee solo HubSpot y arma siempre los textos del Diagnóstico
  (`src/content/recordatorios.ts`); `encolarSalida`, `leerContactoPorEmail` (`src/lib/hubspot.ts`) y
  `leerConfigSupabase` (`src/lib/supabase.ts`) existen y se reutilizan (FA-125). `EMAIL_AVISOS_DUENO` no aparece en
  `src/`.

## 3. Alcance
**SÍ**
- `src/content/email-escritura.ts` con los textos de §12.6: aviso al prospecto, aviso al dueño (asunto y rótulos de
  los campos), aviso de cancelación y los recordatorios de 24 h y 1 h de la oferta.
- `src/lib/avisos.ts`: arma y encola en `salidas` (destino `correo`, tipo `aviso_cita`) el aviso al prospecto y el
  aviso al dueño al reservar, y el aviso de cancelación al dueño; fecha y hora en `America/Santiago`; texto plano y
  HTML con los valores escapados; clave idempotente por cita.
- Sin `EMAIL_AVISOS_DUENO` el aviso al dueño (reserva o cancelación) no se encola y queda en los logs; sin Supabase o
  con Supabase caído, cada aviso queda en los logs y la función no lanza.
- El webhook de Calendly encola los avisos solo para una reserva o cancelación que RF-47 reconoce como oferta
  `escritura`; la reprogramación no avisa cancelación; el enlace al contacto en el CRM sale del `hs_object_id` que
  devuelve HubSpot.
- `src/app/api/calendly/route.ts` pasa `EMAIL_AVISOS_DUENO` al webhook.
- Los recordatorios de 24 h y 1 h de una cita de oferta `escritura` (según `citas` en Supabase) salen con los textos
  de la oferta; los demás, con los de hoy. `src/app/api/recordatorios/pendientes/route.ts` pasa la configuración de
  Supabase.

**NO**
- Cambiar los textos o el comportamiento del Diagnóstico: `src/content/recordatorios.ts`, `src/content/landing.ts` y
  la reserva de la oferta `diagnostico` en el webhook quedan iguales.
- Guardar la cita en `citas`, poner `etapa_venta` o encolar el negocio `crm` (RF-47, bloque 4 de esta tanda).
- Los textos de `src/content/escritura.ts` y la tabla de las 4 preguntas (RF-45 y RN-17/RF-46, bloques 1 a 3): este
  bloque solo las importa para mostrar las etiquetas.
- Tocar `src/lib/salidas.ts`, `src/lib/hubspot.ts`, `src/lib/proveedores/**`, la migración o los workflows de
  `n8n/workflows/` (la entrega por Brevo es de la tanda A, Spec RF-44).
- Crear una propiedad de HubSpot o escribir una nueva en el contacto (skill `plataforma-datos` §Cupo).
- Adaptar los componentes React de `docs/embudo-escritura/v0/correos/` (el HTML de estos avisos es simple: párrafos y
  enlaces).
- La secuencia SE (RF-53, tanda C) y los avisos de LinkedIn (RF-58 y RF-59, tandas siguientes), que también usan
  `EMAIL_AVISOS_DUENO`.
- Documentar `EMAIL_AVISOS_DUENO` en el `README.md` (ver §8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/content/email-escritura.ts` | crear | textos de §12.6 y funciones que los arman (asunto, texto y HTML) para los avisos y los recordatorios de la oferta |
| `src/lib/avisos.ts` | crear | `encolarAvisosReserva` y `encolarAvisoCancelacion` (forma en §5, preámbulo); usan `encolarSalida` |
| `src/lib/avisos.test.ts` | crear | C1 a C11 |
| `src/lib/calendly-webhook.ts` | modificar | llama a los avisos para la oferta `escritura`; lee `hs_object_id`; nueva dependencia `emailDueno` |
| `src/lib/calendly-webhook.test.ts` | modificar | C12 a C15 (los casos de hoy siguen en verde) |
| `src/app/api/calendly/route.ts` | modificar | pasa `emailDueno: process.env.EMAIL_AVISOS_DUENO` |
| `src/lib/recordatorios.ts` | modificar | `manejarPendientes` recibe `supabase` opcional y elige los textos por oferta |
| `src/lib/recordatorios.test.ts` | modificar | C17 a C20 (los casos de hoy siguen en verde) |
| `src/app/api/recordatorios/pendientes/route.ts` | modificar | pasa `supabase: leerConfigSupabase(process.env)` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 74`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/74/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Preámbulo común de C2 a C11 (datos inventados):
- `encolarAvisosReserva(entrada, deps)` y `encolarAvisoCancelacion(entrada, deps)` en `src/lib/avisos.ts` devuelven
  `Promise<void>` y nunca lanzan. `entrada = { lead, cita, contactoCrmUrl? }` (la cancelación sin `contactoCrmUrl`);
  `deps = { supabase: SupabaseConfig | null, emailDueno: string | undefined, fetchImpl?, sleep?, logger? }`.
- **Lead L:** `{ id: "00000000-0000-4000-8000-000000000001", email: "cliente.prueba@ejemplo.cl", nombre: "Cliente
  Prueba", empresa: "Estudio Prueba", telefono: "+56911111111", rol: "titular", operaciones_mes: "6-15", mutuarias:
  "si", plazo: "este_mes", utm_source: "ig", utm_content: "e01", consentimiento_marketing: false }`.
- **Cita K:** `{ idExterno: "inv-1", inicio: "2026-12-02T12:00:00.000Z", enlace: "https://meet.google.com/aaa-bbbb-ccc",
  reprogramar: "https://calendly.com/reschedulings/AAAA" }` (campos de `Cita`, `src/lib/proveedores/agenda.ts`).
- **D:** `supabase = { url: "https://proyecto-prueba.supabase.co", key: "clave-prueba" }`, `emailDueno:
  "dueno@ejemplo.cl"`, `fetch` simulado que responde 201 a todo POST de `salidas`, `sleep` y `logger` simulados.
- «POST de salidas» = llamada a `https://proyecto-prueba.supabase.co/rest/v1/salidas?on_conflict=clave` con método
  `POST`; su cuerpo JSON es la fila (`destino`, `tipo`, `clave`, `lead_id`, `carga`).

- **C1** · Dado `src/content/email-escritura.ts` · Cuando el test lee `docs/embudo-escritura/01-diseno-construccion.md`
  · Entonces cada plantilla exportada del aviso al prospecto (asunto y cada frase del cuerpo, con sus marcadores
  `{nombre}`, `{fecha}`, `{hora}`, `{enlace}`, `{reprogramar}` sin rellenar), el asunto «Demo agendada · {estudio} ·
  {fecha} {hora}», el asunto «Demo cancelada · {estudio}» y la línea «Ten a mano una operación tuya» son subcadenas
  del documento; y los textos armados de C2, C3, C6, C17 y C18 no contienen `!`, `¡`, `{`, `}` ni «IA que redacta»
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C1 · los textos de email-escritura.ts están tal cual en el diseño §12.6»
- **C2** · Dado L, K y D · Cuando se llama `encolarAvisosReserva({ lead: L, cita: K, contactoCrmUrl:
  "https://app.hubspot.com/contacts/52065410/record/0-1/123" }, D)` · Entonces hay un POST de salidas con `destino:
  "correo"`, `tipo: "aviso_cita"`, `clave: "aviso_cita:prospecto:inv-1"`, `lead_id` = L.id, `carga.destinatario:
  "cliente.prueba@ejemplo.cl"`, `carga.asunto: "Tu demo de Escritura en un clic quedó agendada"` y `carga.texto` que
  contiene, en este orden, «Hola Cliente Prueba.», «Nos vemos el miércoles 2 de diciembre a las 09:00 (hora de
  Chile).», «Para que la demo sea con tu caso, ten a mano una operación: la ODE, la hoja resumen y la resolución del
  subsidio.», «Si quieres ver tu propia matriz funcionando, tenla en Word.», «Enlace de la videollamada:
  https://meet.google.com/aaa-bbbb-ccc» y «Si necesitas mover la hora: https://calendly.com/reschedulings/AAAA»;
  `carga.html` contiene `href="https://meet.google.com/aaa-bbbb-ccc"`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C2 · arma los dos avisos con la hora de Chile: prospecto»
- **C3** · Dado lo mismo que C2 · Cuando se llama igual · Entonces hay un segundo POST de salidas con `clave:
  "aviso_cita:dueno:inv-1"`, `tipo: "aviso_cita"`, `carga.destinatario: "dueno@ejemplo.cl"`, `carga.asunto: "Demo
  agendada · Estudio Prueba · miércoles 2 de diciembre 09:00"` y `carga.texto` con una línea por campo, en este orden:
  «Nombre: Cliente Prueba», «Estudio: Estudio Prueba», «Email: cliente.prueba@ejemplo.cl», «Celular: +56911111111»,
  «Rol: Abogado/a titular o socio/a», «Operaciones al mes: 6 a 15», «Mutuarias: Sí, escrituramos para mutuarias o
  bancos», «Plazo: Este mes», «Origen: ig / e01», «Videollamada: https://meet.google.com/aaa-bbbb-ccc» y «Contacto en
  el CRM: https://app.hubspot.com/contacts/52065410/record/0-1/123» (etiquetas de §12.3 tomadas de las preguntas de
  la oferta, sin copiar la tabla; un valor que no está en la tabla se muestra tal cual)
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C3 · arma los dos avisos con la hora de Chile: dueño»
- **C4** · Dado L, D y K con `inicio: "2026-07-01T14:00:00.000Z"` · Cuando se llama `encolarAvisosReserva` · Entonces
  el texto del prospecto contiene «Nos vemos el miércoles 1 de julio a las 10:00 (hora de Chile).» y el asunto del
  dueño es «Demo agendada · Estudio Prueba · miércoles 1 de julio 10:00» (horario de invierno, UTC−4; C2 es de
  verano, UTC−3)
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C4 · la hora de Chile cambia con el horario de invierno»
- **C5** · Dado L, K y D con `emailDueno` `undefined` (y otra vez con `""`) · Cuando se llama `encolarAvisosReserva`
  · Entonces hay un solo POST de salidas (`clave: "aviso_cita:prospecto:inv-1"`) y el `logger` registra una línea JSON
  con `evento: "aviso_dueno_sin_destinatario"`, `clave: "aviso_cita:dueno:inv-1"`, `asunto` y `texto` del aviso al
  dueño
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C5 · sin EMAIL_AVISOS_DUENO solo encola el del prospecto»
- **C6** · Dado L, K y D · Cuando se llama `encolarAvisoCancelacion({ lead: L, cita: K }, D)` · Entonces hay un solo
  POST de salidas, con `tipo: "aviso_cita"`, `clave: "aviso_cita:cancelada:inv-1"`, `carga.destinatario:
  "dueno@ejemplo.cl"`, `carga.asunto: "Demo cancelada · Estudio Prueba"` y `carga.texto` con «Nombre: Cliente
  Prueba», «Estudio: Estudio Prueba», «Email: cliente.prueba@ejemplo.cl» y «Celular: +56911111111»; con `emailDueno`
  `undefined` no hay POST y el `logger` registra `evento: "aviso_dueno_sin_destinatario"` con `clave:
  "aviso_cita:cancelada:inv-1"`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C6 · la cancelación avisa al dueño»
- **C7** · Dado L (con `consentimiento_marketing: false`), K y D · Cuando se llama `encolarAvisosReserva` · Entonces
  se encolan los dos avisos (son de servicio, RN-08) y ninguna `carga` trae `cabeceras` con `List-Unsubscribe`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C7 · los avisos no dependen del consentimiento de marketing»
- **C8** · Dado L con `nombre: "Cliente <b>Prueba</b>"` y `empresa: "Estudio & Cía"`, K y D · Cuando se llama
  `encolarAvisosReserva` · Entonces el `carga.html` de cada aviso contiene `Cliente &lt;b&gt;Prueba&lt;/b&gt;` (el del
  dueño, además, `Estudio &amp; Cía`) y no contiene `<b>Prueba</b>`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C8 · el HTML escapa los datos de la persona»
- **C9** · Dado L, K y D con el `fetch` de `salidas` respondiendo 500 a todo (y otra vez con `supabase: null`) ·
  Cuando se llama `encolarAvisosReserva` · Entonces la promesa se resuelve sin lanzar, el `logger` registra una línea
  JSON `evento: "aviso_no_encolado"` por cada aviso (con su `clave`, `asunto` y `texto`) y ninguna línea del `logger`
  contiene `dueno@ejemplo.cl` (RNF-07)
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C9 · sin Supabase el aviso queda en los logs y no lanza»
- **C10** · Dado L, K y D · Cuando se llama `encolarAvisosReserva` dos veces con los mismos datos · Entonces los
  cuatro POST de salidas llevan las mismas dos claves (`aviso_cita:prospecto:inv-1` y `aviso_cita:dueno:inv-1`) y el
  encabezado `Prefer` contiene `resolution=ignore-duplicates`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C10 · la misma cita no crea avisos nuevos»
- **C11** · Dado L sin `utm_source` ni `utm_content`, K sin `enlace` ni `reprogramar` y sin `contactoCrmUrl` ·
  Cuando se llama `encolarAvisosReserva` · Entonces el texto del prospecto no contiene «Enlace de la videollamada:» ni
  «Si necesitas mover la hora:», el del dueño no tiene las líneas «Origen:», «Videollamada:» ni «Contacto en el CRM:», y
  ningún texto contiene `undefined`, `null`, `{` ni `}`
  · **Verifica:** `src/lib/avisos.test.ts` › «RF-48 · C11 · sin enlaces ni UTM omite esas líneas»
- **C12** · Dado un webhook `invitee.created` firmado que RF-47 reconoce como oferta `escritura` para el lead L (con
  sus dependencias de Supabase simuladas), `token: "pat-prueba"`, `emailDueno: "dueno@ejemplo.cl"` y HubSpot simulado
  que a `GET https://api.hubapi.com/crm/v3/objects/contacts/cliente.prueba%40ejemplo.cl?idProperty=email&properties=hs_object_id`
  responde `{ "properties": { "hs_object_id": "123" } }` · Cuando se llama `manejarWebhookCalendly` · Entonces responde
  200, hay POST de salidas con `clave` `aviso_cita:prospecto:<id_externo de la cita>` y `aviso_cita:dueno:<id_externo>`,
  y el texto del aviso al dueño contiene «Contacto en el CRM: https://app.hubspot.com/contacts/52065410/record/0-1/123»
  (si HubSpot no responde, falta el token o no hay `hs_object_id`, esa línea se omite y los avisos igual se encolan)
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-48 · C12 · la reserva de escritura encola los dos avisos»
- **C13** · Dado un webhook `invitee.created` firmado de la oferta `diagnostico` · Cuando se llama
  `manejarWebhookCalendly` · Entonces ningún POST de salidas lleva `tipo: "aviso_cita"` y el upsert de HubSpot lleva
  las mismas propiedades que hoy (los casos C1 a C8 de ese archivo siguen en verde)
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-48 · C13 · el Diagnóstico no encola avisos»
- **C14** · Dado un webhook `invitee.canceled` firmado de la oferta `escritura` para L con `rescheduled: false` (y
  otro con `rescheduled: true`) · Cuando se llama `manejarWebhookCalendly` · Entonces el primero produce un POST de
  salidas con `clave` `aviso_cita:cancelada:<id_externo>` al dueño y el segundo no produce ningún POST con `tipo:
  "aviso_cita"` (la reserva nueva llega con su propio `invitee.created`, RF-25)
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-48 · C14 · la cancelación avisa y la reprogramación no»
- **C15** · Dado el webhook de C12 con el `fetch` de `salidas` respondiendo 500 a todo · Cuando se llama
  `manejarWebhookCalendly` · Entonces responde 200 o 202 (nunca 4xx ni 5xx por los avisos) y el `logger` registra
  `evento: "aviso_no_encolado"` (RN-16)
  · **Verifica:** `src/lib/calendly-webhook.test.ts` › «RF-48 · C15 · si la cola falla Calendly recibe 2xx»
- **C16** · Dado el código del cambio · Cuando se busca `Grep "EMAIL_AVISOS_DUENO" src/app/api/calendly/route.ts` y
  `Grep "leerConfigSupabase" src/app/api/recordatorios/pendientes/route.ts` · Entonces cada búsqueda da 1 línea; y
  `Grep "process\.env" src/lib/avisos.ts src/content/email-escritura.ts` da 0 líneas (solo el Route Handler lee las
  variables)
  · **Verifica:** los tres Grep (sin vitest: es cableado de Route Handler, sin lógica que probar)
- **C17** · Dado `AHORA = 2026-12-01T16:00:00Z`, un contacto de HubSpot con cita `agendada` que empieza
  `2026-12-02T12:00:00.000Z` (reservada `2026-11-30T15:00:00.000Z`, le toca el de 24 h), `supabase` configurado y
  Supabase simulado que al GET de `citas` responde `[{ "leads": { "email": "<email del contacto>" } }]` · Cuando se
  llama `manejarPendientes` · Entonces su recordatorio trae `asunto: "Mañana es tu demo con iapro (09:00 hrs)"` y un
  `cuerpo` igual al de `recordatorio24h` del Diagnóstico con cada «diagnóstico» cambiado por «demo» y el párrafo «Ten a
  mano una operación tuya.» inmediatamente antes del párrafo «¿No puedes? Elige otra hora aquí: …» (antes de «Equipo
  iapro» si no hay enlace para reprogramar); el cuerpo no contiene «diagnóstico»
  · **Verifica:** `src/lib/recordatorios.test.ts` › «RF-48 · C17 · el recordatorio de 24 h de escritura usa sus textos»
- **C18** · Dado lo mismo que C17 con un contacto cuya cita empieza `2026-12-01T16:30:00.000Z` (le toca el de 1 h) ·
  Cuando se llama `manejarPendientes` · Entonces su recordatorio trae `asunto: "En 1 hora: tu demo con iapro"` y un
  `cuerpo` igual al de `recordatorio1h` con la misma regla de C17 (contiene «Te esperamos a las 13:30 hrs (hora de
  Chile) para tu demo de automatización con IA.» y «Ten a mano una operación tuya.»)
  · **Verifica:** `src/lib/recordatorios.test.ts` › «RF-48 · C18 · el recordatorio de 1 h de escritura usa sus textos»
- **C19** · Dado lo mismo que C17 pero Supabase responde `[]` (y otra vez sin `supabase` en las dependencias) ·
  Cuando se llama `manejarPendientes` · Entonces el recordatorio trae `asunto: "Mañana es tu diagnóstico con iapro
  (09:00 hrs)"` y el cuerpo de hoy; sin `supabase` no hay ninguna llamada a `*.supabase.co` (los casos de hoy de ese
  archivo siguen en verde)
  · **Verifica:** `src/lib/recordatorios.test.ts` › «RF-48 · C19 · sin cita de escritura salen los textos de hoy»
- **C20** · Dado lo mismo que C17 · Cuando se llama `manejarPendientes` · Entonces la URL del GET a Supabase tiene la
  ruta `/rest/v1/citas`, contiene `oferta=eq.escritura` y `estado=eq.agendada` y no contiene `@` ni `%40` (el email
  nunca va en la URL de Supabase); y con Supabase respondiendo 500 a todo, la respuesta es 502 y el `logger` registra
  `evento: "recordatorios_supabase_fallido"`
  · **Verifica:** `src/lib/recordatorios.test.ts` › «RF-48 · C20 · la oferta se lee de citas sin el email en la URL»
- **C21** · Dado el cambio terminado · Cuando se corre
  `git diff origin/dev...HEAD -- src/content/recordatorios.ts src/content/landing.ts ':(exclude).fabrica'` · Entonces
  la salida está vacía (los textos del Diagnóstico no cambian)
  · **Verifica:** ese comando, salida vacía

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** en producción cada reserva de `escritura` deja filas `aviso_cita` en `salidas`
  de Supabase y n8n las envía por Brevo a una persona real y al dueño; un correo enviado no se deshace. La clave por
  cita (C10) evita duplicados si Calendly reintenta el webhook. Este bloque no escribe nada nuevo en HubSpot: solo lee
  `hs_object_id` (C12). Ningún test habla con Supabase, HubSpot ni Brevo reales (todo `fetch` simulado).
- **Seguridad:** el HTML escapa los datos de la persona (C8); el valor de `EMAIL_AVISOS_DUENO` nunca va a un log ni a
  un test con un correo real (C9, RNF-07); el email nunca en la URL de Supabase (C20).
- **Nivel esperado: medio**, por `src/app/api/calendly/route.ts` y `src/app/api/recordatorios/pendientes/route.ts`
  (`src/app/api/**`). Lo subiría a alto tocar la migración, `src/lib/hubspot.ts` para escribir algo nuevo, un workflow
  de `n8n/workflows/` o crear una propiedad de HubSpot (skills `plataforma-datos` y `plataforma-automatizacion`).
- **Paso del responsable** (no bloquea la construcción): cargar `EMAIL_AVISOS_DUENO` en las variables de Railway
  production (Variables → New Variable). Sin ella, el aviso al dueño queda solo en los logs (C5).
- **S1** · RF-47 (bloque 4) entrega en `manejarWebhookCalendly` la configuración de Supabase, el lead de la reserva
  (con `id`, `nombre`, `empresa`, `telefono`, las 4 respuestas y los UTM) y la cita con su `id_externo`; si su
  lectura del lead no trae alguna de esas columnas, este bloque la suma a esa misma lectura. Fuente: Spec RF-47 y
  diseño §8.
- **S2** · La regla de los recordatorios de la oferta se aplica al pie de la letra (C17, C18): «diagnóstico» → «demo»
  en asunto y cuerpo, y «Ten a mano una operación tuya.» como párrafo nuevo; el resto queda igual (incluida «de
  automatización con IA» y la línea «Para aprovechar los 30 minutos…» en el de 24 h). Fuente: diseño §12.6, última
  viñeta. Ver P1.
- **S3** · El aviso de cancelación lleva en el cuerpo Nombre, Estudio, Email y Celular (los rótulos de
  `avisoDemoDueno.campos` de la fuente visual v0); §12.6 solo fija su asunto. Ver P2.
- **S4** · `{fecha}` es el día en hora de Chile con el formato de los recordatorios de hoy («miércoles 2 de
  diciembre») y `{hora}` es `HH:MM` en 24 h (Spec §2.4.1 y `src/lib/recordatorios.ts`). El rótulo y su valor van
  separados por «: ».
- **S5** · El enlace al contacto del CRM es `https://app.hubspot.com/contacts/52065410/record/0-1/<hs_object_id>`
  (portal de la skill `plataforma-datos`), leído con `leerContactoPorEmail` después del upsert de RF-25. Es un detalle
  técnico del CRM de hoy, no una propiedad nueva.
- **S6** · Si Supabase falla al buscar las citas de `escritura`, `GET /api/recordatorios/pendientes` responde 502 como
  cuando falla HubSpot (C20): n8n reintenta a los 10 minutos y nadie recibe un recordatorio con el producto
  equivocado. Fuente: el patrón de `hubspotNoDisponible` en `src/lib/recordatorios.ts`.

## 7. Preguntas abiertas
- P1 · ¿Los recordatorios de la demo quedan al pie de la letra de §12.6 (S2: «Te recordamos tu demo de automatización
  con IA…», más «Ten a mano una operación tuya.» y manteniendo «Para aprovechar los 30 minutos, piensa en 1 o 2 tareas
  repetitivas…»), o prefieres que digan «tu demo de Escritura en un clic» y que «Ten a mano una operación tuya.»
  reemplace la línea de las tareas repetitivas? · **Bloquea:** no · **Se resuelve con:** respuesta de Sergio en el
  issue (`docs/embudo-escritura/01-diseno-construccion.md` §12.6, última viñeta)
- P2 · ¿El correo «Demo cancelada · {estudio}» lleva en el cuerpo nombre, estudio, email y celular (S3), o algo más
  (la fecha y hora de la demo cancelada)? · **Bloquea:** no · **Se resuelve con:** respuesta de Sergio en el issue
  (§12.6 solo fija el asunto)

## 8. Fuera de la Spec
- Documentar `EMAIL_AVISOS_DUENO` en la tabla de variables del `README.md`: la Spec (RNF-07) y el diseño §14 la
  nombran, pero ninguna RF de esta tanda pide tocar el `README.md`.
- Un horario hábil o una demora para los avisos: el diseño §6 dice que los avisos de cita salen siempre; no se agrega
  ninguna regla.
