# Embudo «Escritura en un clic» · Plan de construcción por tandas

> **Qué es:** el orden exacto para que la fábrica de este repo construya, sola y en la nube, lo que diseña
> [01-diseno-construccion.md](01-diseno-construccion.md), con el mínimo de tandas y lo mínimo de Sergio.
> **Requisitos:** Spec 0.4.0 §6 (guía en [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md)).
> **Pantallas:** [04-prompts-v0.md](04-prompts-v0.md). **Si la fábrica está lista:** [05-fabrica-lista.md](05-fabrica-lista.md).
> **Videos y sesiones:** [06-videos-y-sesiones.md](06-videos-y-sesiones.md).

---

## 1. El plan en una mirada

```
 Paso 0  (este PR: Spec 0.4.0 + brain + esta carpeta; 1 merge tuyo)
    │
    ├──► Tanda A · Cerebro: Supabase, adaptadores y cola de salida          ── la fábrica, sola
    │        en paralelo: una sesión local pega los prompts de 04 en v0 y trae el código a docs/embudo-escritura/v0/
    ▼
 Tanda B · Landing /escritura, flujo por pasos, demo y avisos              ── la fábrica, sola
    ▼
 Tanda C · Seguimiento: negocio en el CRM y secuencia de correo SE         ── la fábrica, sola
    ▼
 Tanda D · Cierre en línea (contrato embudo → SaaS) y página de videos     ── la fábrica, sola
    │        en paralelo: issue del lado del SaaS en smorales-ia/SASS
    ▼
 Tanda E · Redes: publicaciones, respuesta automática y privacidad         ── la fábrica, sola (riesgo alto)
    ▼
 Última tanda (en tu PC, con tus sesiones abiertas): configuraciones, tokens, videos, prueba de punta a punta
```

**Son 5 tandas, y no menos, por cuatro razones:**
1. **A es la base de todas:** migración, adaptadores y cola. B, C, D y E escriben sobre esas tablas y esos módulos.
2. **B necesita el código de v0 en el repo,** y la nube de la fábrica no llega a v0. Se trae mientras corre A.
3. **C, D y E tocan los mismos archivos del núcleo** (`salidas.ts`, `registroLead.ts`, `proveedores/`): la fábrica
   reserva los archivos de la tanda en curso, así que no corren a la vez. Juntarlas daría unas 15 bloques y un
   bloqueo detendría todo.
4. **E toca `content/legal/privacidad.md`** (riesgo alto siempre) y depende de la app de Meta: conviene que cierre
   sola, con su PR revisable, justo antes de la última tanda que la activa.

Cada tanda sigue la skill `fabrica` §Tanda: fase «solo specs» → **pausa** (`revision-responsable`) → bloques (3 a 4 por
sesión, con relevo del Reanudador) → integración → riesgo y auditor ciego → un PR borrador a `dev`. **Riesgo alto
siempre** (n8n, Meta, Calendly y privacidad no los verifica el gate): nunca entran solas, las mezclas tú.

---

## 2. Lo que haces tú, y nada más

| Cuándo | Qué | Cuánto |
|---|---|---|
| Hoy | Mezclar el PR de la Spec 0.4.0 (este) | 1 clic |
| Al empezar cada tanda | Crear el issue (copiar y pegar de §5) y ponerle la etiqueta `fabrica` | 2 minutos |
| Apenas pongas la etiqueta `fabrica` | Contestar en el issue las preguntas de la tanda (bloque `## Respuestas` de §5) | 10 minutos, y van con plazo: ver abajo |
| Cuando la fábrica deje el PR borrador con `revision-responsable` | Leer las specs y quitar la etiqueta | 10 minutos |
| Al cerrar cada tanda | Mezclar el PR (riesgo alto) | 1 clic |
| Entre la A y la B | Nada: una sesión local tuya corre v0 (§7) | 0 |
| Antes de la última tanda | Grabar los videos de 06 §1 y abrir las sesiones de 06 §2 | Tu tiempo de grabación |
| Última tanda | Pegar lo que te marque en rojo | 10 minutos |

**Las respuestas tienen plazo.** La fábrica lee el bloque `## Respuestas` del issue solo cuando escribe la spec de
cada bloque, y una tanda cierra todos sus bloques en menos de una hora. Una respuesta publicada después de que el
bloque pasó a construcción **no se aplica**: hay que arreglarlo en un PR aparte. Pasó en la tanda B (16-dic-2026):
de 6 respuestas, 4 llegaron tarde. Por eso la sesión que acompaña una tanda lee el `tanda.md` de la tarea apenas
arranca y te muestra **todas** las preguntas de una vez, no de a poco.

---

## 3. Paso 0 · Dejar lista la entrada (este PR)

Lo hace esta sesión local, en un solo PR a `dev`:
- Spec `0.3.0` → `0.4.0`: nueva §6 con RF-42 a RF-59 y RN-15 a RN-23; RF-60 en §3; RNF-07 y RNF-08 en §4; TBD-05
  y TBD-14 cerrados y TBD-18 a TBD-21 en §5; portada con la línea de la versión. Mapa regenerado (`pnpm spec:mapa`).
- RO-01: `CLAUDE.md`, las 4 skills, `factory.config.json` (ManyChat → n8n + Meta) y `docs/brain/INDICE.md`.
- Esta carpeta `docs/embudo-escritura/` completa.
- Verificación local: `pnpm spec:check` y `pnpm brain:check` (el gate completo corre en la nube).

---

## 4. Las cinco tandas

### Tanda A · Cerebro: Supabase, adaptadores y cola de salida

- **Requisitos:** RF-42, RF-43, RF-44, RN-15, RN-16 (y RF-50, la vista de métrica, que va en la misma migración).
- **Qué deja:** la migración `20261214120000_embudo_escritura.sql` (columnas de `leads`, tablas `citas`, `salidas`,
  `correo_eventos`, `publicaciones`, `interacciones`, `conversiones`, triggers, vista `embudo_metrica`); `oferta` en
  `lead.ts`, `toLeadRow` y `registroLead.ts` (compatible); interfaces de los adaptadores y el adaptador de HubSpot
  envolviendo `hubspot.ts` (contactos y negocios); `salidas.ts`; `POST /api/salidas/{pendientes,hecha}`; el workflow
  `embudo-salidas` (destinos `crm` y `correo`); batería de contrato `contrato.test-kit.ts`.
- **Bloques estimados:** 6 (migración y `oferta` · adaptadores e interfaz · HubSpot negocios · cola y rutas · workflow
  n8n · integración). Dos sesiones con relevo.
- **Lo que tú haces:** nada. La migración se aplica en producción en la última tanda.

### Tanda B · Landing /escritura, flujo por pasos, demo y avisos

- **Requisitos:** RF-45, RF-46, RN-17, RF-47, RF-48, RF-49.
- **Qué deja:** `src/content/escritura.ts` y `email-escritura.ts` (textos de 01 §12.1 a §12.6 con su prueba «tal
  cual»); `/escritura` con sus secciones (fuente visual `docs/embudo-escritura/v0/landing/`); `Funnel` parametrizado
  por oferta y `/escritura/empezar` con las 4 preguntas y la calificación de `src/lib/ofertas/escritura.ts`;
  `calendlyUrlEscritura`; el webhook de Calendly guardando en `citas` y encolando los dos avisos; `/escritura/gracias`;
  menú del sitio con «Escritura en un clic».
- **Bloques estimados:** 7 (textos y landing · flujo y preguntas · calificación y descarte · agenda y `citas` · avisos
  · gracias y menú · integración). Dos sesiones.
- **Lo que tú haces:** nada. Antes de crear el issue, confirma que `docs/embudo-escritura/v0/` ya está en `dev` (§7).

### Tanda C · Seguimiento: negocio en el CRM y secuencia de correo SE

- **Requisitos:** RF-51, RF-52, RN-18, RF-53, RN-19, RN-20.
- **Qué deja:** negocio creado en «Demo agendada» por la cola y movido por etapas; `POST /api/crm/etapas` y el workflow
  `embudo-crm-etapas`; `src/lib/correos/secuencia-escritura.ts` con los 5 correos, el estado en Supabase, el horario
  hábil y los mínimos entre correos; `/api/email/brevo` escribiendo `correo_eventos` para las etiquetas `se-e<n>`; la
  baja global.
- **Bloques estimados:** 6. Dos sesiones.
- **Lo que tú haces:** nada.

### Tanda D · Cierre en línea (contrato embudo → SaaS)

- **Requisitos:** RF-54, RF-55, RN-21. RF-56 y RN-22 (la página de videos) **ya están construidos y en producción**:
  issue #106, PR #107, publicado el 22-dic-2026. Salieron de esta tanda.
- **Qué deja:** el token `l` del enlace al SaaS en `enlaces-saas.ts` —la parte anónima del enlace, con los UTM, ya
  está hecha y la usan la landing, el descarte, `/escritura/gracias`, los correos SE y `ofertas/escritura.ts`—; y
  `POST /api/conversion` firmado, idempotente, con etapas y salida al CRM, con su prueba.
- **Ya no queda pendiente de la tanda B:** el desvío provisorio de `/escritura/videos` → `/escritura` de
  `next.config.ts` se retiró junto con la página de videos (#106 · PR #107), igual que su prueba C5/C6 de
  `src/lib/sitio.test.ts`. **No hay que volver a ponerlo.**
- **Bloques estimados:** 3. Una sesión.
- **Lo que tú haces:** crear el issue del lado del SaaS en `smorales-ia/SASS` (§5, último issue) cuando esta tanda
  esté en construcción.

### Tanda E · Redes: publicaciones, respuesta automática y privacidad

- **Requisitos:** RF-57, RF-58, RF-59, RN-23, RF-60 (y cierre formal de TBD-05 y TBD-14 en la Spec).
- **Qué deja:** `docs/embudo-escritura/publicaciones.md` con los guiones y la tabla de publicaciones;
  `publicaciones.ts` y `POST /api/publicaciones/{pendientes,hecha}` y el workflow `embudo-publicaciones`;
  `GET|POST /api/social/meta` con verificación de firma, `social.ts`, `src/content/social.ts`, destino `social` en la
  cola y en `embudo-salidas`; la purga a 90 días; `content/legal/privacidad.md` con Meta (comentarios y mensajes) y el
  estado de la cuenta del SaaS.
- **Bloques estimados:** 6. Dos sesiones. Riesgo alto por privacidad.
- **Lo que tú haces:** nada hasta la última tanda, que activa el webhook.

---

## 5. Issues listos para pegar

Crear cada issue en `smorales-ia/sitio_embudo_venta` → «New issue», pegar título y cuerpo tal cual y, **al final**,
poner la etiqueta `fabrica` (ponerla dispara la rutina). Un solo issue de tanda a la vez.

> **Antes de pegar, revisa el código, no este documento.** Estos cuerpos se escribieron al armar el plan y no
> se actualizan solos cuando una parte de una tanda ya se construyó por otra vía. Si un requisito ya está en
> producción, sácalo del cuerpo y di dentro del issue qué **no** se vuelve a construir: si no, la fábrica lo
> rehace desde cero. Pasó con la tanda D el 22-dic-2026, cuyo cuerpo todavía pedía RF-56 y RN-22, ya
> publicados en el issue #106.

### Issue de la tanda A

**Título:**
```
Tanda: escritura A · cerebro: Supabase, adaptadores y cola de salida
```
**Cuerpo:**
```markdown
Requisitos: RF-42, RF-43, RF-44, RF-50, RN-15, RN-16
Orden sugerido (opcional): 1 migración y campo oferta (RF-42, RF-50, base) · 2 interfaces de adaptadores y batería de contrato (RF-43) · 3 adaptador HubSpot con negocios (RF-43) · 4 cola de salida y rutas firmadas (RF-44, RN-16) · 5 workflow embudo-salidas (RF-44) · integración
Notas (opcional): Diseño completo en docs/embudo-escritura/01-diseno-construccion.md (§2 a §6, §13 a §15): resuelve las decisiones de producto, úsalo como supuesto antes de preguntar. Nada existente cambia de comportamiento: oferta es opcional con default diagnostico; la llamada directa a HubSpot de RF-15 se mantiene y la cola la complementa (hubspot_sincronizado true = salida hecha). No se crea ninguna propiedad en HubSpot (plan gratis, 9 de 10 usadas): el pipeline y sus etapas se buscan por etiqueta «Escritura en un clic» y se cachean. Todo fetch simulado; la migración se prueba con su texto (como 20261128200000_leads.sql). El workflow de n8n va en n8n/workflows/pruebas/ con su prueba de copia idéntica y sin ningún IF de negocio.

## Respuestas
```

### Issue de la tanda B

**Título:**
```
Tanda: escritura B · landing /escritura, flujo por pasos, demo y avisos
```
**Cuerpo:**
```markdown
Requisitos: RF-45, RF-46, RN-17, RF-47, RF-48, RF-49
Orden sugerido (opcional): 1 textos literales escritura.ts y email-escritura.ts con su prueba «tal cual» (base) · 2 landing /escritura (RF-45) · 3 flujo /escritura/empezar con Funnel por oferta y las 4 preguntas (RF-46) · 4 calificación y descarte (RN-17) · 5 agenda con calendlyUrlEscritura y cita en Supabase (RF-47) · 6 avisos al prospecto y a Sergio por la cola (RF-48) · 7 gracias y menú del sitio (RF-49) · integración
Notas (opcional): Textos literales en docs/embudo-escritura/01-diseno-construccion.md §12.1 a §12.6; ningún componente escribe un texto propio. Fuente visual: docs/embudo-escritura/v0/landing/ y v0/flujo/ (código traído de v0 tal cual): se adapta a las piezas de src/components/funnel/ui.tsx y a src/styles/tokens.css, se quita lo simulado; nunca al revés. /empezar y landing.ts no cambian de comportamiento: Funnel recibe textos, preguntas y calificación por oferta y por defecto usa los de hoy. Con calendlyUrlEscritura vacío la agenda muestra «en configuración» (RF-07). Móvil a 375 px sin desborde. Nunca «IA que redacta» ni nombres de proveedores de IA. La prueba social (TBD-21) no se construye.

## Respuestas
```

### Issue de la tanda C

**Título:**
```
Tanda: escritura C · seguimiento: negocio en el CRM y secuencia de correo SE
```
**Cuerpo:**
```markdown
Requisitos: RF-51, RF-52, RN-18, RF-53, RN-19, RN-20
Orden sugerido (opcional): 1 negocio en «Demo agendada» y movimiento por etapas vía salidas (RF-51) · 2 POST /api/crm/etapas y workflow embudo-crm-etapas (RF-52, RN-18) · 3 secuencia SE: entrada, mínimos, horario hábil, armado de los 5 correos (RF-53, RN-19) · 4 eventos de Brevo a Supabase y medición por clic (RN-20) · 5 baja global y detención al agendar o convertir · integración
Notas (opcional): Diseño en docs/embudo-escritura/01-diseno-construccion.md §5, §6 y §12.7. El estado de la secuencia SE vive SOLO en Supabase (columnas correo_* de leads y tabla correo_eventos); la S1 de §2.6 no se toca (TBD-20). Reutilizar src/lib/email/token.ts, /agendar?t= y /email/baja?t= tal cual. Los correos salen por la cola (destino correo, tipo secuencia) y los envía embudo-salidas con Brevo, igual que los avisos. n8n no decide: la app calcula quién recibe qué. La app nunca retrocede una etapa que el responsable movió a mano. Todo fetch y reloj simulados.

## Respuestas
```

### Issue de la tanda D

**Título:**
```
Tanda: escritura D · cierre en línea (contrato embudo → SaaS)
```
**Cuerpo:**
```markdown
Requisitos: RF-54, RF-55, RN-21

Orden sugerido (opcional): 1 el token `l` del enlace al SaaS en `src/lib/enlaces-saas.ts` (RF-54) · 2 `POST /api/conversion` firmado, idempotente, con etapas y salida al CRM (RF-55, RN-21) · integración

Notas (opcional): **RF-56 y RN-22 ya están construidos y en producción** (issue #106, PR #107, publicado el 22-dic-2026): `/escritura/videos` existe y el desvío provisorio de `/escritura/videos` ya se retiró de `next.config.ts`. NO los vuelvas a construir ni vuelvas a poner el desvío. La Spec §6.8 todavía los marca «pendiente»: corrige ese estado, no la página.

De RF-54 ya está hecha la parte anónima: `src/lib/enlaces-saas.ts` arma la URL del SaaS con los UTM y lo usan la landing, el descarte, `/escritura/gracias`, los correos SE y `src/lib/ofertas/escritura.ts`. Falta solo el token `l`: agregar `"saas"` a `USOS_TOKEN` de `src/lib/email/token.ts` y firmar `lead.id` con ese uso, como ya se hace con `agendar` y `baja`. Nunca el email ni el nombre en la URL.

La tabla `conversiones` ya existe y está aplicada en producción desde el 16-dic-2026 (`supabase/migrations/20261214120000_embudo_escritura.sql`): esta tanda no necesita migración nueva ni toca la base.

Para buscar el lead por email cuando no venga token, usa la función `lead_por_email` que ya existe (`supabase/migrations/20261216120000_lead_por_email.sql`).

Ojo con la tolerancia de tiempo: `TOLERANCIA_FIRMA_S` de `src/lib/firma.ts` son 180 s y RF-55 pide 5 minutos para esta ruta. Parametrízala para esta ruta en vez de cambiar la constante compartida, que la usan Calendly y n8n.

`CONVERSION_HMAC_SECRET` es un secreto nuevo (RNF-07): solo variables del servidor, nunca en el repo ni en los tests (usa un valor de prueba generado en el test). Sergio lo pone en Railway production; déjalo escrito como paso suyo.

Diseño en docs/embudo-escritura/01-diseno-construccion.md §9 y §10. El embudo nunca cobra ni crea cuentas: solo el enlace de entrada y el webhook de conversión. La etiqueta de Google Ads NO se construye (TBD-19). El lado del SaaS se construye en smorales-ia/SASS con su propio issue.

## Respuestas
```

### Issue de la tanda E

**Título:**
```
Tanda: escritura E · redes: publicaciones, respuesta automática y privacidad
```
**Cuerpo:**
```markdown
Requisitos: RF-57, RF-58, RF-59, RN-23, RF-60
Orden sugerido (opcional): 1 privacidad.md con Meta (comentarios y mensajes) y el estado de la cuenta del SaaS (RF-60, base) · 2 guiones y tabla de publicaciones en docs/embudo-escritura/publicaciones.md y tabla publicaciones (RF-57) · 3 POST /api/publicaciones/{pendientes,hecha} y workflow embudo-publicaciones (RF-58) · 4 webhook GET|POST /api/social/meta con verificación de firma y decisión de respuesta (RF-59) · 5 destino social en la cola y en embudo-salidas, purga a 90 días (RN-23) · integración; cerrar TBD-05 y TBD-14 en la Spec y regenerar el mapa
Notas (opcional): Diseño en docs/embudo-escritura/01-diseno-construccion.md §11, §12.8, §12.9 y §15. ManyChat ya no existe en este proyecto (decisión D4). Verificar X-Hub-Signature-256 sobre el cuerpo crudo con META_APP_SECRET antes de leer nada; el GET responde hub.challenge solo si hub.verify_token = META_VERIFY_TOKEN. Nunca responder dos veces el mismo id_externo, nunca a la cuenta propia, nunca a comentarios de publicaciones que no estén en la tabla. META_PAGE_TOKEN vive solo en n8n. LinkedIn no tiene API de respuesta: aviso a Sergio con el texto sugerido (TBD-18). Riesgo alto por content/legal/**: el PR lo mezcla el responsable. Todo fetch simulado; los cuerpos de ejemplo de Meta se inventan en el test.

## Respuestas
```

### Issue del lado del SaaS (en `smorales-ia/SASS`, durante la tanda D)

**Título:**
```
Contrato de conversión con el embudo iapro: conservar origen y UTM en /crear-cuenta y avisar al embudo
```
**Cuerpo:**
```markdown
Requisito nuevo para la Spec del SaaS (capa estructural, §1.9 bienvenida o §1.10 pantallas): /crear-cuenta conserva los parámetros origen, l y utm_* durante el alta; al crear la cuenta y al confirmarse el primer pago, el SaaS hace POST <EMBUDO_URL>/api/conversion con { saas: "escritura", evento: cuenta_creada | plan_contratado | cuenta_cancelada, idExterno, email, plan?, token?, privacidadAceptadaEn } firmado con X-Iapro-Firma (HMAC-SHA256 de "<t>.<cuerpo>" con CONVERSION_HMAC_SECRET, formato t=<unix>,v1=<hex>). Variables EMBUDO_URL y CONVERSION_HMAC_SECRET en Doppler (dev y prd). Sin ellas no se envía nada y la app funciona igual (RN-09). Reintento: 2 veces con espera; si falla, log y seguir. Genérico: el nombre del SaaS sale de una variable, no del código. fetch simulado en tests. Diseño del lado del embudo: sitio_embudo_venta/docs/embudo-escritura/01-diseno-construccion.md §9.

## Respuestas
```

---

## 6. Al cerrar cada tanda: qué revisas

| Tanda | Qué miras en 5 minutos |
|---|---|
| A | El gate verde; la migración existe; `pnpm test` incluye la batería de contrato; `n8n/workflows/pruebas/embudo-salidas.json` existe. Nada cambió en `/empezar` |
| B | `/escritura` se ve completa en el celular; el flujo pide las 4 preguntas de 01 §12.3; con la agenda vacía dice «en configuración»; `/empezar` sigue igual |
| C | Las pruebas de la secuencia muestran los 5 correos con sus días; el workflow `embudo-crm-etapas` existe |
| D | `/escritura/videos` sin IDs muestra solo texto y botones; la prueba de `/api/conversion` rechaza una firma inválida |
| E | `privacidad.md` nombra a Meta para comentarios y mensajes; `publicaciones.md` trae los 3 guiones; la Spec marca TBD-05 y TBD-14 cerrados |

---

## 7. v0 en paralelo con la tanda A

Mientras la fábrica construye la tanda A, una sesión local (o esta, si sigue abierta) con la sesión de v0 abierta en
el navegador de Claude:
1. Crea un proyecto de v0 por pantalla (`landing`, `flujo`, `gracias`, `videos`, `correos`), pega el prompt base de
   04 §1 y después el de la pantalla.
2. Ajusta en v0 hasta que cumpla 04 §8 («cómo saber que quedó bien»).
3. Trae el código tal cual a `docs/embudo-escritura/v0/<pantalla>/` (fuera del workspace de pnpm: no se compila ni se
   prueba con el gate) y abre un PR a `dev` solo con esa carpeta (riesgo bajo, sin código de la app).
4. Recién mezclado ese PR se crea el issue de la tanda B.

---

## 8. Cierre: lo que queda para vender

Con las cinco tandas mezcladas y la última tanda hecha: el video publicado en LinkedIn (y en IG/FB medidos) lleva a
`/escritura`; quien agenda recibe su correo y tú el tuyo, el negocio aparece en HubSpot y los recordatorios salen
solos; quien no agenda recibe 3 correos con valor; quien prueba el SaaS queda como `prueba` y, al contratar, como
`cliente` en Supabase y en el CRM; la métrica mensual sale de una sola vista. Lo que sigue (TBD-18 a TBD-21) tiene su
fila en la Spec y entra con su issue.
