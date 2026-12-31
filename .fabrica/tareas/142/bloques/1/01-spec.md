# Spec · bloque 1/6 · privacidad: Meta en la política (tarea 142)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-60 · C1». -->

- **Bloque:** 1/6 · **RF:** RF-60 · **Base:** no

---

<!-- 01-spec-RF-60.md -->
# Spec · tarea 142 · bloque 1 · RF-60 · privacidad: Meta como proveedor de comentarios y mensajes

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #142 (tanda, bloque 1 de 6)

## 1. Objetivo
La respuesta automática en Instagram y Facebook (RF-59, bloque 4 de esta tanda) va a recibir y guardar comentarios y
mensajes de personas. Antes de que eso se active, la política de privacidad tiene que decirle a quien la lee que Meta
trata esos comentarios y mensajes, qué guardamos de ellos, para qué y por cuánto tiempo. La mitad del SaaS de RF-60 ya
está publicada: esta tarea agrega solo la mitad de Meta.

## 2. Contexto (fuentes)
- **RF-60** (Spec §3, pendiente): `content/legal/privacidad.md` lista a Meta también como proveedor de «comentarios y
  mensajes en Instagram y Facebook» (qué se guarda: id de la plataforma, nombre mostrado, texto y enlace; retención 90
  días; finalidad: responder con el enlace) y dice que el embudo recibe del SaaS el estado de la cuenta (email y plan).
  Se publica antes de activar el webhook de RF-59. Criterio de la Spec: `src/lib/tokens.test.ts` sigue en verde; la
  tabla de proveedores muestra la fila de Meta con esa finalidad y el párrafo del estado de la cuenta.
- **RN-23** (Spec §6.9): de comentarios y mensajes se guardan solo el id de la plataforma, el nombre mostrado, el texto,
  el enlace y la respuesta dada; `interacciones` se purga a los 90 días; Meta figura en `privacidad.md` antes de
  activar el webhook.
- **RF-21** (Spec §3): `/legal/privacidad` muestra `content/legal/privacidad.md` con los tokens de
  `src/config/empresa.ts`; un token sin valor queda a la vista.
- **Diseño** `docs/embudo-escritura/01-diseno-construccion.md` §11 (líneas 268-270: «se guardan solo el id de la
  plataforma, el nombre mostrado, el texto y el enlace del comentario o mensaje … se borran a los 90 días») y §15
  (línea 410: «Meta pasa de "medición (Pixel)" a "medición, comentarios y mensajes"»).
- **Innegociable 1 de `CLAUDE.md`** (ley 21.719): un proveedor nuevo de datos se agrega a `content/legal/privacidad.md`
  antes de usarlo. Skill `reglas-proyecto` §Ley 21.719: los textos legales los aprueba Sergio; cambiar un legal es
  riesgo alto.
- **Respuesta R7** (`issue.md` §Respuestas): se responde solo al comentario que trae la palabra ESCRITURA; los demás
  se registran igual en `interacciones` sin respuesta; los mensajes directos se responden siempre. Por eso la finalidad
  dice «cuando nos lo pides» y no promete responder todo comentario.
- **Ya hecho** (`issue.md` «Lo que YA está construido»): la fila del SaaS en §2, la fila «Escritura en un clic» en §4,
  el párrafo del estado de la cuenta en §4 y la fila de Google (YouTube). Medido en el archivo actual: líneas 22, 52,
  54-58 y 48.
- No hay ⚠ en el mapa para RF-60 ni RN-23. Ningún ADR ni RO de `docs/brain/` nombra `content/legal/`.
- Sin adjuntos.

## 3. Alcance
**SÍ**
- En `content/legal/privacidad.md` §4 «Con quién los compartimos», una fila nueva en la tabla de proveedores, justo
  debajo de la fila «Meta» de medición y encima de la de «Escritura en un clic» (texto literal en C1).
- En `content/legal/privacidad.md` §5 «Cuánto tiempo los guardamos», una viñeta nueva al final de la lista, debajo de
  «Consentimiento para emails…» (texto literal en C3).
- La fila «Meta» de medición, la fila de «Escritura en un clic», la fila del plan y estado de la cuenta en §2 y el
  párrafo de §4 sobre lo que informa el SaaS quedan tal cual (la mitad del SaaS de RF-60 ya está).
- Ninguna otra línea del documento cambia y no aparece ningún token `{{…}}` nuevo (RF-21).

**NO**
- La tabla §2 «Qué datos recolectamos» y la tabla §3 «Para qué los usamos y con qué base legal»: RF-60 no pide filas
  nuevas ahí y la base legal de responder comentarios es decisión de Sergio (ver P2).
- La fecha de actualización (`fechaActualizacion` en `src/config/empresa.ts`): no se toca (ver P1).
- `content/legal/cookies.md`: RF-60 no la nombra; Meta como cookie de medición ya está.
- El webhook `GET|POST /api/social/meta`, `src/content/social.ts` y la decisión de respuesta (→ #142 bloque 4 · Spec
  §6.9 RF-59).
- La migración con `interacciones_purgar()` y la purga a 90 días (→ #142 bloques 2 y 5 · Spec §6.9 RF-57 y RN-23).
- Marcar RF-60 como construido en la Spec y regenerar el mapa (→ #142 bloque 6, INT-1); `docs/_md/**` no se toca aquí.
- Código de `src/`, tests, `docs/embudo-escritura/**` ni ningún otro documento.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `content/legal/privacidad.md` | modificar | Una fila «Meta (Instagram y Facebook)» en la tabla de §4 (C1, C2) y una viñeta de retención en §5 (C3); nada más (C4 a C6) |

Carril esperado: `sin-codigo` (solo `.md`). `src/lib/tokens.test.ts` solo se corre (C6), no se modifica.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 142`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (carril sin código: cada Cn se verifica con un comando):
- **C1** · Dado `content/legal/privacidad.md` en la rama · Cuando se busca la fila nueva de Meta · Entonces existe
  exactamente una línea igual a
  `| Meta (Instagram y Facebook) | Recibir los comentarios y mensajes que nos dejas en Instagram y Facebook y responderte con el enlace cuando nos lo pides; guardamos solo el identificador de tu cuenta en esa red, el nombre que muestras, el texto y el enlace de tu comentario o mensaje y nuestra respuesta, y los borramos a los 90 días | Estados Unidos e Irlanda |`
  · **Respuesta:** issue.md §Respuestas R7 («cuando nos lo pides»)
  · **Verifica:** `grep -cxF '| Meta (Instagram y Facebook) | Recibir los comentarios y mensajes que nos dejas en Instagram y Facebook y responderte con el enlace cuando nos lo pides; guardamos solo el identificador de tu cuenta en esa red, el nombre que muestras, el texto y el enlace de tu comentario o mensaje y nuestra respuesta, y los borramos a los 90 días | Estados Unidos e Irlanda |' content/legal/privacidad.md` → `1`
- **C2** · Dado `content/legal/privacidad.md` en la rama · Cuando se busca la fila «Meta» de medición · Entonces sigue
  existiendo exactamente una línea igual a
  `| Meta | Medición de anuncios y contenidos, solo con tu consentimiento | Estados Unidos e Irlanda |`, la siguiente es
  la fila de C1 y la que sigue es
  `| «Escritura en un clic» (juridico.iapro.cl) | Servicio de iapro donde creas tu cuenta y contratas el plan; está alojado en Railway | Estados Unidos |`
  · **Verifica:** `grep -A2 -xF '| Meta | Medición de anuncios y contenidos, solo con tu consentimiento | Estados Unidos e Irlanda |' content/legal/privacidad.md`
  → imprime 3 líneas: la de medición, la de C1 y la de «Escritura en un clic»
- **C3** · Dado `content/legal/privacidad.md` en la rama · Cuando se busca la lista de §5 · Entonces la línea
  `- Consentimiento para emails: hasta que lo retires.` sigue igual y la línea siguiente es exactamente
  `- Comentarios y mensajes que nos dejas en Instagram y Facebook: 90 días desde que los recibimos.`
  · **Verifica:** `grep -A1 -xF -e '- Consentimiento para emails: hasta que lo retires.' content/legal/privacidad.md`
  → imprime 2 líneas: la de emails y, debajo, la de comentarios y mensajes
- **C4** · Dado `content/legal/privacidad.md` en la rama · Cuando se busca la mitad del SaaS de RF-60 · Entonces sigue
  existiendo exactamente una línea igual a
  `| Tu plan y el estado de tu cuenta en «Escritura en un clic» | Nos lo informa ese servicio cuando creas la cuenta, empiezas la prueba o contratas |`
  y exactamente una línea que contiene `cuenta ahí, ese servicio nos informa de vuelta el email y el plan de la cuenta`
  · **Verifica:** `grep -cxF '| Tu plan y el estado de tu cuenta en «Escritura en un clic» | Nos lo informa ese servicio cuando creas la cuenta, empiezas la prueba o contratas |' content/legal/privacidad.md` → `1`
  y `grep -cF 'cuenta ahí, ese servicio nos informa de vuelta el email y el plan de la cuenta' content/legal/privacidad.md` → `1`
- **C5** · Dado el diff de la rama contra `dev` · Cuando se cuentan las líneas de `privacidad.md` · Entonces hay 2
  líneas agregadas (C1 y C3) y 0 borradas
  · **Verifica:** `git diff --numstat origin/dev...HEAD -- content/legal/privacidad.md ':(exclude).fabrica'` → `2	0	content/legal/privacidad.md`
- **C6** · Dado el documento con sus dos líneas nuevas · Cuando se cuentan las líneas con tokens y se corre la prueba de
  RF-21 · Entonces las líneas con `{{` siguen siendo 6 y la prueba pasa
  · **Verifica:** `grep -c '{{' content/legal/privacidad.md` → `6`; y `pnpm vitest run src/lib/tokens.test.ts` →
  `1 passed` (antes, si falta: `test -d node_modules || pnpm install --frozen-lockfile`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras en Supabase, HubSpot ni n8n; solo cambia texto publicado.
- **Riesgo legal y nivel:** **alto**, siempre: `content/legal/**` está en `riesgo.reglas_proyecto` de
  `factory.config.json` (línea 149). Nunca auto-merge: el PR de la tanda lo mezcla Sergio. Nada lo baja.
- **Orden de publicación (RF-60, RN-23):** esta política tiene que estar en `main` y publicada antes de que Sergio active
  la suscripción del webhook de Meta (última tanda, en su PC, `docs/embudo-escritura/06-videos-y-sesiones.md`). El gate
  no lo puede verificar; queda como paso de Sergio en el PR.
- **S1** · El texto literal de C1 y C3 lo redacta esta spec con el contenido que fija RF-60 (qué se guarda, 90 días,
  responder con el enlace), RN-23 (suma «la respuesta dada») y R7 («cuando nos lo pides»), en tuteo y sin jerga: «id de
  la plataforma» se dice «el identificador de tu cuenta en esa red». No hay documento de decisiones con el literal;
  Sergio lo aprueba al revisar el PR (riesgo alto).
- **S2** · Se agrega una fila nueva en vez de cambiar la de medición: la de medición dice «solo con tu consentimiento»
  (cookies) y los comentarios no dependen de ese consentimiento. Mismo patrón que Google, con dos filas
  (Calendar y Meet; YouTube). El país es el de la fila de Meta que ya existe.
- **S3** · La viñeta de §5 se agrega porque §5 es la lista de plazos y, sin ella, un comentario parecería caer en el plazo
  de 24 meses de «Datos de una solicitud». «Desde que los recibimos» supone que la purga de RN-23 cuenta desde la fecha
  de creación de la fila de `interacciones` (`creado_en`, diseño §4 línea 120); si el bloque 5 la cuenta de otra forma,
  la viñeta se ajusta allí.

## 7. Preguntas abiertas
- P1 · La política promete en §8 publicar cada cambio «con su fecha de actualización». `fechaActualizacion` en
  `src/config/empresa.ts` dice hoy «29 de diciembre de 2026». ¿Se mueve al día en que se mezcle esta tanda? · **Bloquea:**
  no · **Se resuelve con:** decisión de Sergio al revisar el PR (riesgo alto, lo mezcla él); RF-60 no lo pide.
- P2 · La política no tiene, en §2, una fila para «comentarios y mensajes que nos dejas en Instagram y Facebook», ni,
  en §3, la base legal de responderlos (¿«Tu solicitud», porque pediste el enlace, o «Interés legítimo»?). RF-60 pide
  solo la fila de proveedores. ¿Se agregan las dos filas y con qué base legal? · **Bloquea:** no · **Se resuelve
  con:** decisión de Sergio (texto legal); puede pedirlas al revisar el PR.

## 8. Fuera de la Spec
- Las filas de §2 y §3 de la política para comentarios y mensajes (P2): ni RF-60 ni RN-23 las piden.
- n8n, que transporta las respuestas, no figura como proveedor en §4; la Spec no lo pide en RF-60.
