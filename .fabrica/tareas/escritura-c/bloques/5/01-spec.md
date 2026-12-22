# Spec · bloque 5/6 · baja global y salida de la secuencia (tarea escritura-c)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RN-19 · C1». -->

- **Bloque:** 5/6 · **RF:** RN-19 · **Base:** no

---

<!-- 01-spec-RN-19.md -->
# Spec · tarea escritura-c · RN-19 · Salida de la secuencia SE y baja global

Estado: LISTA

- **Interfaz:** `APP` · **Tipo:** feat · **Scope:** `embudo-iapro` · **Issue:** `escritura-c` (sin número en GitHub: la cabecera de `issue.md` explica por qué)
- **Tanda:** bloque 5 de 6 («baja global y salida de la secuencia»), solo RN-19.

## 1. Objetivo

Que un estudio que recibe la secuencia SE deje de recibirla en cuanto agenda la demo, contrata o crea su cuenta en el
SaaS, se da de baja, rebota o marca spam, y que nadie vuelva a entrar después. La baja de un correo de SE deja el
consentimiento de marketing en `false` en Supabase y el CRM se entera por la cola, como manda la ley 21.719.

## 2. Contexto (fuentes)

- **Spec RN-19** (§6.6): un lead está en una sola secuencia a la vez; sale quien agenda (`agendo`, con el último correo
  en `correo_agendo_desde`), quien crea cuenta o contrata (`convertido`, RF-55), quien se da de baja (`baja`, con
  `consentimiento_marketing = false` en Supabase y en el CRM por la cola) y quien rebota o marca spam. Nadie revive.
- **Spec RF-53** (§6.6): el estado de SE vive solo en Supabase (`leads.correo_*`, `correo_eventos`); los correos llevan
  enlaces con token a `/agendar` y `/email/baja`; `/api/email/brevo` (RF-36) escribe en `correo_eventos` los eventos de
  las etiquetas `se-e<n>`.
- **Spec RF-36 y RF-37** (§2.6): el webhook de Brevo con `Authorization: Bearer <BREVO_WEBHOOK_TOKEN>` (401 si no
  calza, 200 para lo que no es de la secuencia) y la baja que nunca ocurre con un GET.
- **Spec RN-13** (§2.6): el token `<id>.<firma>` derivado de `N8N_HMAC_SECRET`, distinto para agendar y para la baja;
  ninguna URL lleva el email ni el nombre.
- **Spec RN-14** (§2.6): en la S1, spam y baja ponen el consentimiento en `false` (el equivalente de SE en Supabase).
- **Spec RF-47** (§6.4): la agenda de la oferta usa `calendlyUrlEscritura` de `src/config/publico.ts`.
- **Spec RF-55** (§6.7): el webhook de conversión del SaaS dispara la salida de la secuencia; se construye en la Tanda D.
- **Spec RF-44 y RN-16** (§6.3): la cola `salidas` y que nadie se queda sin avanzar si Supabase, el CRM o la red fallan.
- **Spec §2.5**: Supabase es la fuente principal; HubSpot es la copia de trabajo.
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §3 (línea 87: la SE reutiliza `src/lib/email/token.ts`,
  `/api/email/brevo` y `/email/baja`, con un «cambio compatible» en `src/lib/email/rutas.ts`), §12.7 (línea 352: «Pie
  legal igual a S1: baja en un clic (`/email/baja?t=`)») y §16 (línea 418: mover el estado de la S1 a Supabase es TBD-20).
- **Spec hermana de la tanda** `01-spec-RF-53.md` §3 NO (líneas 64-65): «Leer el token de un lead de Supabase en
  `/agendar` y en `/email/baja` … el camino de lectura va con la baja (→ bloque 5)» y §4 (línea 86: RF-53 deja
  `firmarToken`/`leerToken` aceptando el uuid del lead) → entra al SÍ de esta spec (DF-063).
- **Skills de proyecto:** `plataforma-datos` (Supabase primero, PostgREST con `fetch`, el email nunca en la URL, sin
  propiedades nuevas de HubSpot), `plataforma-automatizacion` (todo lo que sale pasa por `salidas`; los triggers de
  `leads` encolan solos la copia al CRM; la app no llama a Brevo), `reglas-proyecto` (textos literales de
  `src/content/`, la persona siempre sigue avanzando), `stack-app` (tests co-ubicados, `fetch` y reloj simulados).
- **`CLAUDE.md` §Innegociables 1** (ley 21.719): el email marketing solo con la casilla de marketing.
- **Código medido** (premisa, FA-48): `src/lib/email/rutas.ts` resuelve hoy la baja y `/agendar` **solo** contra HubSpot
  (`manejarBaja`, `leadDelToken`) y `manejarEventoBrevo` responde 502 antes de mirar el evento si falta `HUBSPOT_TOKEN`;
  `src/app/email/baja/page.tsx` ya valida el token con `leerToken(t, "baja", …)` y trae los textos de `bajaCorreo`;
  `src/lib/calendly-webhook.ts` (líneas 270-332) es el precedente de PATCH condicional con la condición repetida en el
  filtro de la URL; `supabase/migrations/20261216120000_lead_por_email.sql` ya da `rpc/lead_por_email` (devuelve `id` y
  `oferta`, sin el email en la URL); el trigger `leads_crm_cambio`
  (`supabase/migrations/20261214120000_embudo_escritura.sql`, línea 182) encola la salida `crm` cuando cambia
  `consentimiento_marketing`; `correo_eventos.tipo` admite `rebote`, `queja` y `baja` (línea 59); `src/lib/calendly.ts`
  ya exporta `agendaDeOferta` y `rutaGracias`. **No hace falta migración nueva.**

## 3. Alcance

**SÍ**

- Las reglas puras de salida de SE en `src/lib/correos/secuencia-escritura.ts`: `agendo` (con `correo_agendo_desde`),
  `convertido`, `baja`, `rebote` y `queja`, y que ningún lead fuera de `activo` vuelva a recibir un correo de SE.
- Que la pasada de la secuencia (RF-53) aplique esas salidas antes de elegir el correo que toca.
- La baja global desde un correo de SE: `/email/baja?t=<token del lead>` y `POST /api/email/baja` dejan
  `correo_estado = baja` y `consentimiento_marketing = false` en Supabase, con su fila en `correo_eventos`.
- Leer el token con el id uuid del lead en `POST /api/email/baja` y en `/agendar?t=` (lo deja RF-53 · `01-spec-RF-53.md`
  §3 NO): el camino de los ids numéricos de HubSpot (S1) queda exactamente igual.
- Que `/agendar?t=` de un lead con `oferta = escritura` muestre el calendario de la oferta y lleve a
  `/escritura/gracias` (Spec RF-47).
- Que `POST /api/email/brevo` atienda los eventos con etiqueta `se-e<n>` de rebote duro, spam y baja: `correo_estado`,
  el consentimiento cuando corresponde y la fila en `correo_eventos`, sin exigir `HUBSPOT_TOKEN`.
- Que un lead de la oferta `escritura` no entre además a la secuencia S1 («una sola secuencia a la vez»), sin cambiar
  ningún estado, texto ni propiedad de la S1.

**NO**

- Armar, encolar o marcar los correos `se-e1..se-e5`, sus días, su mínimo y su horario hábil (→ bloque 3 de la tanda,
  `01-spec-RF-53.md` · Spec RF-53 · `issue.md:16`), ni volver a escribir `firmarToken`/`leerToken` para el uuid
  (`01-spec-RF-53.md` §4, línea 86).
- Medir el clic, mover `interes` a `tibio` o `caliente`, su decaimiento a 7 y 30 días y los eventos de apertura y clic
  en `correo_eventos` (→ bloque 4 de la tanda, Spec RN-20 · `issue.md:16`).
- Disparar la salida `convertido` desde el SaaS: `POST /api/conversion` y su firma son de la Tanda D (→ Spec RF-55 ·
  `00-recepcion.md` §Pedidos hermanos). Aquí solo queda la regla y su prueba con el estado dado.
- El negocio del CRM y sus movimientos (→ bloque 1, `01-spec-RF-51.md`) y las etapas que vuelven del CRM (→ bloque 2,
  `01-spec-RF-52.md`).
- Cambiar los textos de `/email/baja` ni `src/content/landing.ts` (diseño §12.7: «Pie legal igual a S1»).
- Cambiar las reglas, los estados, las propiedades `iapro_email_*` o los textos de la secuencia S1
  (`src/lib/email/secuencia.ts`, `src/content/email-s1.ts`): siguen en HubSpot hasta TBD-20 (`issue.md:17`, diseño §16).
- Cancelar las salidas `correo` de tipo `secuencia` que ya quedaron `pendiente` cuando el lead sale (P2).
- Propiedades nuevas en HubSpot (D3, skill `plataforma-datos`), migraciones nuevas, workflows nuevos o cambios en
  `n8n/workflows/**` y `n8n/codigo/**`, y dependencias nuevas.

## 4. Archivos a tocar

| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | modificar | Reglas puras de salida (`transicionSe`, `salidaSe`) y su escritura condicional en `leads` + `correo_eventos`; la pasada las aplica antes de elegir correo |
| `src/lib/correos/secuencia-escritura.test.ts` | modificar | Casos de C1 a C4 |
| `src/lib/email/rutas.ts` | modificar | `manejarBaja`, `leadDelToken` y `manejarEventoBrevo` atienden también al lead de Supabase (token uuid y etiquetas `se-e<n>`); la S1 excluye a los leads de la oferta `escritura` |
| `src/lib/email/rutas.test.ts` | modificar | Casos de C5 a C13 |
| `src/app/api/email/baja/route.ts` | modificar | Pasa `supabase: leerConfigSupabase(process.env)` a `manejarBaja` |
| `src/app/api/email/brevo/route.ts` | modificar | Pasa `supabase: leerConfigSupabase(process.env)` a `manejarEventoBrevo` |
| `src/app/agendar/page.tsx` | modificar | Pasa la config de Supabase a `leadDelToken` y la `oferta` del lead a la agenda |
| `src/components/funnel/AgendaCorreo.tsx` | modificar | Recibe `oferta` y usa `agendaDeOferta` y `rutaGracias` (Spec RF-47) |

## 5. Criterios de aceptación

**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar escritura-c`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no se toca ninguna plantilla copia de producción).

**Del cambio:**

- **RN-19 · C1** · Dado un lead con `oferta = escritura`, `correo_secuencia = "se"`, `correo_paso = 2` y
  `correo_estado = "agendo"` (y los mismos casos con `"convertido"`, `"baja"`, `"rebote"`, `"queja"` y `"terminado"`) ·
  Cuando corre la pasada de la secuencia en horario hábil · Entonces no encola ninguna salida para ese lead, no escribe
  ninguna columna `correo_*` suya y la transición devuelve `null`
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-19 · C1 · quien ya salió no vuelve a la secuencia»
- **RN-19 · C2** · Dado un lead con `oferta = escritura`, `correo_secuencia = "s1"` y `correo_estado` vacío · Cuando
  corre la pasada en horario hábil · Entonces no encola ninguna salida para ese lead (está en otra secuencia)
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-19 · C2 · un lead de otra secuencia no entra a SE»
- **RN-19 · C3** · Dado un lead con `id = 11111111-1111-4111-8111-111111111111`, `correo_secuencia = "se"`,
  `correo_estado = "activo"`, `correo_paso = 2` y una fila de `citas` en estado `agendada` · Cuando corre la pasada ·
  Entonces hace `PATCH` a
  `leads?id=eq.11111111-1111-4111-8111-111111111111&correo_secuencia=eq.se&correo_estado=eq.activo` con el cuerpo
  `{"correo_estado":"agendo","correo_agendo_desde":"se-e2"}` y no encola ninguna salida para ese lead en esa pasada
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-19 · C3 · quien agenda sale con su último correo»
- **RN-19 · C4** · Dado el mismo lead `activo` con `etapa_venta = "prueba"` (y el caso `"cliente"`) · Cuando corre la
  pasada · Entonces el `PATCH` con ese mismo filtro lleva `{"correo_estado":"convertido"}` y no se encola ninguna salida
  para ese lead
  · **Verifica:** `src/lib/correos/secuencia-escritura.test.ts` › «RN-19 · C4 · quien convierte sale de la secuencia»
- **RN-19 · C5** · Dado un lead con ese `id`, `correo_secuencia = "se"`, `correo_estado = "activo"`, `correo_paso = 1`
  y un token `t` firmado para el uso `baja` con ese uuid · Cuando llega `POST /api/email/baja` con `t` en el formulario ·
  Entonces hace `PATCH` a `leads?id=eq.11111111-1111-4111-8111-111111111111` con el cuerpo
  `{"correo_estado":"baja","consentimiento_marketing":false}`, inserta en `correo_eventos`
  `{"lead_id":"11111111-1111-4111-8111-111111111111","codigo":"se-e1","tipo":"baja"}`, responde 303 a
  `/email/baja?listo=1` y no hace ninguna llamada a `api.hubapi.com`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C5 · la baja del correo SE deja el consentimiento en false»
- **RN-19 · C6** · Dado un token firmado para el uso `baja` con el id numérico `9001` de un contacto de HubSpot · Cuando
  llega `POST /api/email/baja` · Entonces el upsert a HubSpot lleva `iapro_email_estado = "baja"` e
  `iapro_consentimiento_marketing = "false"` como hoy, la respuesta es 200 y no se hace ninguna llamada a Supabase
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C6 · la baja de la S1 no cambia»
- **RN-19 · C7** · Dado un lead con ese `id`, `nombre = "Ana Prueba"`, `oferta = "escritura"` y un token `t` del uso
  `agendar` con ese uuid · Cuando se abre `/agendar?t=<t>&utm_source=email&utm_content=se-e1` · Entonces la página
  muestra el calendario con la URL de `publico.calendlyUrlEscritura` y, al reservar, lleva a `/escritura/gracias`; con
  un token del uso `baja` muestra «Este enlace ya no sirve» y el botón a `/empezar`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C7 · el token uuid resuelve el lead de la oferta» y
  `src/components/funnel/AgendaCorreo.tsx` por `agendaDeOferta("escritura", …)` y `rutaGracias("escritura")`
- **RN-19 · C8** · Dado un lead `activo` en SE y un evento de Brevo `{"event":"hard_bounce","tag":"se-e3","email":…}`
  con el Bearer correcto · Cuando llega a `POST /api/email/brevo` · Entonces busca el lead con
  `rpc/lead_por_email` (el email en el cuerpo, nunca en la URL), hace `PATCH` a
  `leads?id=eq.<id>&correo_secuencia=eq.se&correo_estado=eq.activo` con `{"correo_estado":"rebote"}` sin tocar
  `consentimiento_marketing`, inserta `correo_eventos` con `codigo = "se-e3"` y `tipo = "rebote"` y responde 200
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C8 · un rebote duro de SE saca al lead»
- **RN-19 · C9** · Dado ese mismo lead y el evento `{"event":"spam","tag":"se-e3"}`, con `HUBSPOT_TOKEN` ausente ·
  Cuando llega a `POST /api/email/brevo` · Entonces hace `PATCH` a `leads?id=eq.<id>` con
  `{"correo_estado":"queja","consentimiento_marketing":false}`, inserta `correo_eventos` con `tipo = "queja"`, responde
  200 y no hace ninguna llamada a `api.hubapi.com`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C9 · una marca de spam de SE retira el consentimiento»
- **RN-19 · C10** · Dado ese mismo lead y el evento `{"event":"unsubscribed","tags":["se-e3"]}` · Cuando llega a
  `POST /api/email/brevo` · Entonces hace `PATCH` a `leads?id=eq.<id>` con
  `{"correo_estado":"baja","consentimiento_marketing":false}` e inserta `correo_eventos` con `tipo = "baja"`; con la
  etiqueta `s1-e3` el camino sigue siendo el de HubSpot y no se llama a Supabase
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C10 · la baja avisada por Brevo separa SE de la S1»
- **RN-19 · C11** · Dado el `PATCH` de C5 · Cuando termina la petición · Entonces no hay ningún `POST` a
  `/rest/v1/salidas` ni ninguna llamada a `api.hubapi.com` en las llamadas simuladas (la copia al CRM la encola el
  trigger `leads_crm_cambio` de la base)
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C11 · el CRM se entera por la cola, no por la app»
- **RN-19 · C12** · Dado un token válido del uso `baja` con un uuid y `SUPABASE_URL` sin valor · Cuando llega
  `POST /api/email/baja` desde la página (`origen=pagina`) · Entonces responde 303 a `/email/baja?t=<token>&error=1`, la
  página muestra «No pudimos completar la baja. Inténtalo de nuevo en unos minutos o escríbenos a contacto@iapro.cl.» y
  el log trae `{"evento":"email_sin_config","ruta":"/api/email/baja","falta":"SUPABASE_URL o SUPABASE_SECRET_KEY"}` sin
  el token, el email ni el nombre
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C12 · sin Supabase la baja avisa y no promete nada»
- **RN-19 · C13** · Dado un contacto de HubSpot con `iapro_calificacion = "califica"`,
  `iapro_consentimiento_marketing = "true"`, sin `iapro_email_estado`, creado hace 3 horas, cuyo lead en Supabase tiene
  `oferta = "escritura"` · Cuando corre `POST /api/email/pendientes` con firma válida en horario hábil · Entonces la
  respuesta no trae ningún correo `s1-e1` para ese email y no se escribe ninguna propiedad suya en HubSpot; con
  `oferta = "diagnostico"` sí devuelve `s1-e1`, y con Supabase sin configurar la S1 se comporta como hoy y deja el log
  `{"evento":"email_sin_supabase","ruta":"/api/email/pendientes"}`
  · **Verifica:** `src/lib/email/rutas.test.ts` › «RN-19 · C13 · un lead de la oferta escritura no entra a la S1»
- **RN-19 · C14** · Dado el diff de la rama contra `dev` · Cuando se miran las reglas de la S1 · Entonces
  `git diff origin/dev...HEAD -- 'src/lib/email/secuencia.ts' ':(exclude).fabrica'` no muestra ninguna línea eliminada
  (ninguna que empiece con `-` fuera de la cabecera del diff) y `pnpm vitest run src/lib/email` queda en verde
  · **Verifica:** los dos comandos de arriba

## 6. Riesgos y supuestos

- **Riesgo de datos (irreversible):** la baja y la marca de spam escriben `consentimiento_marketing = false` en el
  proyecto real cuando corren en Railway, y de ahí sale una salida `crm` que lo copia a HubSpot; recuperar el
  consentimiento exige que la persona lo vuelva a dar (ley 21.719). También es irreversible dejar a alguien fuera de la
  secuencia por error (`correo_estado`): no hay pieza que lo devuelva a `activo` (RN-19, «nadie revive»). En los tests,
  `fetch`, el reloj y el logger van siempre simulados y nunca se toca el proyecto de producción.
- **Riesgo de seguridad:** el token no lleva datos personales (RN-13) y los dos usos siguen separados; el email viaja
  solo en el cuerpo (`rpc/lead_por_email`), nunca en una URL; los logs nombran la ruta y el campo que falta, nunca el
  token, el email ni el nombre; el webhook de Brevo se sigue verificando con su Bearer en tiempo constante antes de leer
  el cuerpo.
- **Nivel esperado: medio.** Ya suben solos `src/app/api/**` (`herramientas[]` de `factory.config.json`) y el juicio de
  la skill `plataforma-datos` («cambiar qué se escribe en HubSpot o en `leads` es al menos `medio`»). Subiría a **alto**
  si apareciera una migración (`supabase/migrations/**`) o un cambio en `n8n/workflows/**` o `n8n/codigo/**`: esta spec
  no los toca.
- **S1** · El token con el id uuid del lead lo habilita el bloque 3 (`01-spec-RF-53.md` §4 línea 86 y su S7): esta spec
  solo lo **lee**. Si ese bloque quedara parcial, los criterios C5, C7 y C12 no se pueden construir y el bloque 5 queda
  bloqueado por dependencia, no por producto.
- **S2** · La baja y la marca de spam escriben el consentimiento **sin** condición de estado, y el rebote duro sí lleva
  la condición `correo_estado=eq.activo`: la ley 21.719 manda sobre el estado de la secuencia y ninguno de los tres
  vuelve a poner `activo`, así que «nadie revive» (RN-19) se mantiene.
- **S3** · El `codigo` de la fila de `correo_eventos` de la baja por enlace es `se-e<correo_paso>` con el paso que
  devuelve el propio `PATCH` (`Prefer: return=representation`); sin paso se escribe `se`. La Spec no fija ese valor y la
  columna es texto libre (`supabase/migrations/20261214120000_embudo_escritura.sql`, línea 58).
- **S4** · El despacho por etiqueta del webhook de Brevo (`se-e<n>` → Supabase, `s1-e<n>` → HubSpot) acepta `tag`
  (texto) y `tags` (lista), porque Brevo manda una u otra según el evento; si el bloque 4 (RN-20) ya lo dejó hecho, este
  bloque solo agrega sus tres tipos. Un evento sin etiqueta conocida sigue el camino de hoy (RF-36: la S1).
- **S5** · La exclusión de C13 se resuelve con una sola lectura por pasada
  (`GET leads?oferta=eq.escritura&select=email`): los emails vuelven en el cuerpo de la respuesta, nunca en la URL
  (skill `plataforma-datos`). Si Supabase no responde o no está configurado, la S1 sigue igual que hoy con su log: nadie
  se queda sin avanzar (RN-16).
- **S6** · La salida por `convertido` se construye aquí solo como regla con el estado dado (`etapa_venta = prueba` o
  `cliente`); quien la dispara es `POST /api/conversion` en la Tanda D (Spec RF-55).
- **S7** · La cancelación de la demo no devuelve a nadie a la secuencia: RF-47 baja `etapa_venta` a `calificado`
  (RN-18), pero `correo_estado = agendo` no cambia (RN-19, «nadie revive»).

## 7. Preguntas abiertas

- P1 · Un lead de la oferta `escritura` que ya está `activo` en la S1 (entró antes de este cambio) ¿se queda hasta
  terminar sus 7 correos del Diagnóstico o se pausa? · **Bloquea:** no · **Se resuelve con:** RN-19 no lo nombra y la
  S1 no se toca hasta TBD-20 (`issue.md:17`, diseño §16): C13 solo evita entradas nuevas y quien ya está activo termina.
- P2 · Cuando un lead sale de SE, ¿hay que anular la salida `correo` de tipo `secuencia` que quedó `pendiente` en la
  cola (se puede enviar hasta 10 minutos después)? · **Bloquea:** no · **Se resuelve con:** Spec RF-44 no tiene estado
  `cancelada` y RN-19 no lo pide; queda fuera del alcance.
- P3 · El texto de `/email/baja` dice «Si tienes un diagnóstico agendado, igual te llegan los recordatorios de esa
  reunión»; para la oferta `escritura` sería «demo». ¿Se deja igual? · **Bloquea:** no · **Se resuelve con:** el diseño
  §12.7 («Pie legal igual a S1») lo deja igual; cambiarlo es decisión de Sergio sobre `docs/decisiones-equipo.md`.

## 8. Fuera de la Spec

- Una pantalla para que el responsable vuelva a activar a alguien en la secuencia: RN-19 dice «nadie revive» y la Spec
  no pide ninguna forma de deshacerlo.
- Guardar el motivo del rebote o el texto de la queja que manda Brevo: `correo_eventos` solo guarda tipo, código y
  enlace (RN-23 limita lo que se guarda de terceros).
- Avisar a Sergio por correo cada vez que alguien se da de baja o marca spam: la Spec no lo pide.
