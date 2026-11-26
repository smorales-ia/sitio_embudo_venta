BLOQUEADO: decisión de producto — Cuando alguien califica, ¿sus respuestas y su calificación se envían a HubSpot al terminar la última pregunta, como hoy (RF-05), y el celular va después en una 4.ª llamada con paso = agenda (A), o esa llamada espera a que entregue el celular y viaja todo junto, manteniendo 3 llamadas por lead (RF-15), aunque así quien abandona en la pantalla del celular queda en HubSpot como «pendiente» y sin respuestas (B)?

# Spec · tarea 8 · Celular después de calificar (RF-23, RF-24)

Estado: BLOQUEADO (ver primera línea y P1). Lo de abajo es el borrador completo: con la respuesta de Sergio se
reescribe C9 (y C10 si corresponde), sale P1 y la spec pasa a LISTA.

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #8

## 1. Objetivo
El paso de contacto de `/empezar` deja de pedir el WhatsApp, y quien califica entrega su celular en una pantalla
propia entre la última pregunta y el calendario; quien queda descartado nunca lo entrega. Para la visita que llega
desde Instagram o Facebook: un campo sensible menos al primer contacto (minimización de datos, ley 21.719) y el
celular pedido cuando ya hay una razón concreta (su reunión).

## 2. Contexto (fuentes)
- Spec RF-23 (§1.2): paso de contacto con nombre, email de trabajo, empresa y las dos casillas; no pide teléfono.
  Criterio: `src/lib/lead.test.ts` («contactoSchema»).
- Spec RF-24 (§1.2): pantalla propia del celular para quien califica, antes de la agenda; WhatsApp, +56 por defecto,
  misma validación de hoy; textos literales de `docs/decisiones-celular-recordatorios-email.md` §1; obligatoria para
  ver los horarios; número a HubSpot `phone` en la llamada con `paso = agenda`; los descartados no la ven.
  Criterio: `src/lib/lead.test.ts` («telefonoSchema») y `src/lib/hubspot.test.ts` («envía phone con paso agenda»).
- Spec RF-02 (§1.2): retirada, reemplazada por RF-23 y RF-24.
- Spec RF-05 (§1.2): «Al responder la última pregunta se califica en el navegador y se actualiza el contacto con
  respuestas, calificación y paso». Spec RF-15 (§2.1) y skill `plataforma-datos` §Cómo se escribe: «se llama 3 veces
  por lead (contacto, preguntas, agendado)». Estas dos y RF-24 no se pueden cumplir a la vez: ver P1.
- Spec RN-03 (§1.3): el descartado queda con `paso = preguntas`; RN-04: `lifecyclestage = lead` solo en el paso de
  contacto; RN-05: sin privacidad aceptada no se guarda nada. RF-13: el foco va al título de cada paso.
- Spec §2.1.1: `phone` es campo estándar de HubSpot (no se crea ninguna propiedad).
- `docs/decisiones-celular-recordatorios-email.md` §1 «Decisión» 1–4 y «Texto (literal…)»: título, etiqueta, ayuda,
  botón y error (el de hoy).
- Mapa de la Spec (`docs/brain/spec-mapa.md`): RF-23 y RF-24 sin ⚠.
- Skills `reglas-proyecto` (textos solo en `src/content/landing.ts`, descarte en `src/lib/calificacion.ts`),
  `plataforma-datos` (escritura solo por `processLead`), `stack-app` (lógica pura en `src/lib/` con su prueba).
- Premisa medida (FA-48), código de la rama de trabajo al 26-nov-2026:
  - `src/lib/lead.ts:51` `contactoSchema` exige `telefono`; `:42` `telefonoSchema` ya normaliza a +56 y valida
    `^\+\d{8,15}$` con `pasoContacto.errores.telefono`; `:90` `leadSchema.telefono` ya es opcional.
  - `src/lib/hubspot.ts:20` ya manda `phone` en cualquier llamada que traiga `telefono`: no necesita cambios.
  - `src/app/api/lead/route.ts` valida con `leadSchema`, que ya acepta un contacto sin teléfono y un `paso = agenda`
    con teléfono: no necesita cambios (por eso no está en §4).
  - `src/components/funnel/Funnel.tsx:22` `SECUENCIA` = contacto, 4 preguntas, agenda; `:71` manda `telefono` en el
    paso contacto; `:96-106` manda `paso = agenda` (vía `pasoTrasPreguntas`) al terminar la última pregunta.
  - `src/lib/calificacion.test.ts` «quien califica pasa a la agenda» fija que hoy el `paso = agenda` sale al terminar
    las preguntas.
  - No está hecho: ningún archivo de `src/` tiene la pantalla del celular.

## 3. Alcance
**SÍ**
- El paso de contacto no muestra ni valida teléfono: nombre, email de trabajo, empresa, privacidad (obligatoria) y
  marketing (sin marcar) (RF-23).
- La llamada `paso = contacto` a `POST /api/lead` ya no trae `telefono`, y HubSpot no recibe `phone` en ella (RF-23).
- Pantalla nueva del celular, solo para quien califica, después de la pregunta de plazo y antes de la agenda, con los
  textos literales de `docs/decisiones-celular-recordatorios-email.md` §1 en `src/content/landing.ts` (RF-24).
- El campo arranca con «+56 » y se valida con el mismo `telefonoSchema` y el mismo mensaje de error de hoy (RF-24).
- Sin un celular válido no se llega a la agenda (RF-24).
- El número llega a HubSpot como `phone` en la llamada con `paso = agenda` (RF-24; el momento de esa llamada depende
  de P1).
- Quien queda descartado («no es para ti» o «todavía no es el momento») va directo a su pantalla de descarte sin pasar
  por la del celular (RF-24, RN-03).
- Al entrar a la pantalla del celular el foco va a su título (RF-13).

**NO**
- Cambiar las preguntas, sus opciones o las reglas de `src/lib/calificacion.ts` (issue «Qué NO hay que hacer»;
  skill `reglas-proyecto` §Reglas de descarte).
- Cambiar Calendly o `src/components/funnel/ScheduleStep.tsx` (RF-06 a RF-08; issue).
- Usar el celular para otra cosa: Pixel, URL, email marketing, recordatorios (issue; decisiones §1 «nada de
  publicidad»).
- La variante B (celular opcional): solo con decisión de Sergio tras la medición semanal (decisiones §1, punto 3).
- Tocar `src/app/api/lead/route.ts` o `src/lib/hubspot.ts`: ya aceptan y mapean el teléfono opcional (medido en §2).
- Crear propiedades u opciones en HubSpot (`phone` es estándar; skill `plataforma-datos`).
- Recordatorios de la cita, `POST /api/calendly` y RF-25 a RF-29 (Spec §2.4): sin issue aún; no se construyen aquí.
- Email marketing, TBD-11 y TBD-12 (Spec §5): tanda independiente, sin issue aún.
- Cambiar la Spec (`docs/_md/`), su mapa o `docs/decisiones-*.md` (el estado «construido» de RF-23 y RF-24 no lo
  cambia esta tarea).
- Dependencias nuevas o refactor de `ContactStep.tsx` más allá de quitar el teléfono.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/lead.ts` | modificar | `contactoSchema` y `ContactoForm` sin `telefono`; `telefonoSchema` igual, con su mensaje desde el contenido |
| `src/lib/lead.test.ts` | modificar | C1, C2, C4, C5 y el caso «mapea el paso 1…» sin `phone` |
| `src/lib/hubspot.test.ts` | modificar | C9 (y C10 según P1) |
| `src/lib/embudo.ts` | crear | lógica pura del recorrido: orden de pasos y paso siguiente tras el plazo según la calificación |
| `src/lib/embudo.test.ts` | crear | C6 y C7 |
| `src/content/landing.ts` | modificar | quitar `pasoContacto.campos.telefono`; textos de la pantalla del celular (C3) |
| `src/components/funnel/ContactStep.tsx` | modificar | quitar el campo teléfono y su orden de foco |
| `src/components/funnel/CelularStep.tsx` | crear | pantalla del celular (título, campo, ayuda, error, botón, «Atrás») |
| `src/components/funnel/Funnel.tsx` | modificar | paso `celular` entre `plazo` y `agenda`; payloads de contacto y de `paso = agenda` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 8`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/8/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `{ nombre: " Ana Prueba ", email: "ANA@EMPRESA.CL", empresa: "Empresa Prueba", aceptaPrivacidad: true,
  consentimientoMarketing: false }` (sin `telefono`) · Cuando se valida con `contactoSchema` · Entonces `success` es
  `true`, `data.email` es `"ana@empresa.cl"`, `data.nombre` es `"Ana Prueba"` y `data` no tiene la clave `telefono`
  · **Verifica:** `src/lib/lead.test.ts` › «C1 · contactoSchema acepta un contacto sin teléfono»
- **C2** · Dado `{ nombre: "", email: "no-es-email", empresa: "", aceptaPrivacidad: false,
  consentimientoMarketing: false }` · Cuando se valida con `contactoSchema` y se pasa por `erroresPorCampo` · Entonces
  las claves son exactamente `nombre`, `email`, `empresa` y `aceptaPrivacidad`, `nombre` es «Escribe tu nombre.» y
  `aceptaPrivacidad` es «Para continuar debes aceptar la política de privacidad.»; no hay clave `telefono`
  · **Verifica:** `src/lib/lead.test.ts` › «C2 · contactoSchema da mensajes por campo sin teléfono»
- **C3** · Dado `src/content/landing.ts` · Cuando se importan sus textos · Entonces
  `Object.keys(pasoContacto.campos)` es `["nombre", "email", "empresa"]` y existe un objeto con el título «Último paso
  antes de elegir tu hora», la etiqueta «Tu celular (WhatsApp)», la ayuda «Solo lo usamos para avisarte si hay que
  mover la reunión o si no logras entrar a la videollamada. Nada de publicidad.» y el botón «Ver horarios
  disponibles», con prefijo «+56 » · **Verifica:** `src/lib/lead.test.ts` › «C3 · textos del paso de contacto y de la
  pantalla del celular» (afirma cada literal); y `Grep "telefono" src/components/funnel/ContactStep.tsx` sin
  coincidencias
- **C4** · Dado `"9 1234 5678"`, `"+56 9 1234 5678"` y `"56912345678"` · Cuando se valida cada uno con
  `telefonoSchema` · Entonces los tres dan `"+56912345678"`
  · **Verifica:** `src/lib/lead.test.ts` › «C4 · telefonoSchema normaliza con +56 por defecto»
- **C5** · Dado `"+56 "` (el valor inicial del campo) y `"123"` · Cuando se valida cada uno con `telefonoSchema` ·
  Entonces `success` es `false` y el mensaje es exactamente «Escribe un WhatsApp válido con código de país, por ejemplo
  +56 9 1234 5678.» · **Verifica:** `src/lib/lead.test.ts` › «C5 · telefonoSchema rechaza con el mensaje de hoy»
- **C6** · Dado el orden de pasos que exporta `src/lib/embudo.ts` · Cuando se lee · Entonces es
  `["contacto", "rol", "tamano", "proceso", "plazo", "celular", "agenda"]` (el celular va justo antes de la agenda y
  la barra muestra «Paso 6 de 7» en él) · **Verifica:** `src/lib/embudo.test.ts` › «C6 · el celular va entre el plazo
  y la agenda»
- **C7** · Dado el resultado de `calificar` · Cuando se pide el paso siguiente al plazo · Entonces `"califica"` →
  `"celular"`, `"no_es_para_ti"` → `"no_es_para_ti"` y `"no_es_momento"` → `"no_es_momento"` (el descartado nunca
  pasa por `"celular"`) · **Verifica:** `src/lib/embudo.test.ts` › «C7 · solo quien califica ve el celular»
- **C8** · Dado la pantalla del celular con el campo en «+56 » · Cuando se pulsa «Ver horarios disponibles» ·
  Entonces se muestra «Escribe un WhatsApp válido con código de país, por ejemplo +56 9 1234 5678.», el campo queda con
  `aria-invalid="true"`, el foco vuelve al campo y no se llega a la agenda; con «+56 9 1234 5678» se llega a la agenda
  · **Verifica:** C5 (misma validación) y `Grep "telefonoSchema" src/components/funnel/CelularStep.tsx` con al menos
  una coincidencia (vitest solo cubre `src/lib/*.test.ts`: la pantalla se mira en el PR)
- **C9** · Dado `leadSchema.parse({ email: "ana@empresa.cl", paso: "agenda", telefono: "+56 9 1234 5678" })` (más los
  campos que fije la respuesta a P1) · Cuando se pasa por `toHubSpotProperties` · Entonces el resultado trae
  `phone: "+56912345678"` e `iapro_paso_embudo: "agenda"`, sin `lifecyclestage`
  · **Verifica:** `src/lib/hubspot.test.ts` › «C9 · envía phone con paso agenda»
  · **Pendiente de P1:** con (A) la llamada trae solo `email`, `paso` y `telefono` y es la 4.ª del lead; con (B) trae
  además `respuestas` y `calificacion: "califica"` y reemplaza a la de RF-05 para quien califica.
- **C10** · Dado el lead del paso de contacto sin `telefono` (`paso: "contacto"`, `aceptaPrivacidad: true`) · Cuando
  se pasa por `toHubSpotProperties` · Entonces el resultado no tiene la clave `phone` y sí `lifecyclestage: "lead"`
  · **Verifica:** `src/lib/lead.test.ts` › «C10 · el paso de contacto no envía phone» (el caso «mapea el paso 1 a
  propiedades estándar e iapro_*» queda sin `phone`)
- **C11** · Dado que se llega a la pantalla del celular · Cuando se monta · Entonces su título usa `TituloPaso` (lleva
  `data-focus-target`) y tiene el botón «Atrás» que vuelve a la pregunta de plazo
  · **Verifica:** `Grep "TituloPaso|BotonAtras" src/components/funnel/CelularStep.tsx` con las dos coincidencias
  (componente: fuera de vitest)

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** cambia qué se escribe en el portal de HubSpot de producción: `phone` deja de
  llegar en la llamada de contacto y llega en la de `paso = agenda`. Los tests usan `fetch` simulado; ninguna tarea
  escribe en HubSpot. Con (B) de P1, los que califican y abandonan en el celular quedan sin respuestas ni calificación
  en HubSpot.
- **Riesgo de seguridad:** el celular es dato personal: no va a la URL, al Pixel ni a logs que no sean el respaldo del
  lead (skill `plataforma-datos`).
- **Nivel esperado:** `medio`, por juicio de la skill `plataforma-datos` (cambiar qué se escribe en HubSpot es al menos
  medio). El script daría `bajo`: §4 no toca `src/app/api/**` ni `src/lib/*hubspot*` (solo su test). Lo subiría a
  `alto` tocar `package.json`, `next.config.ts`, la Spec o `docs/decisiones-*.md`; superar 400 líneas de código lo
  dejaría en medio por el script.
- **S1** · El campo del celular arranca con «+56 » y usa el placeholder «+56 9 1234 5678», que hoy tiene el campo
  WhatsApp · fuente: Spec RF-24 («+56 por defecto, misma validación de hoy») y `src/content/landing.ts:56`.
- **S2** · El mensaje de error es el mismo texto de hoy (`pasoContacto.errores.telefono`); puede moverse al objeto de
  la pantalla del celular siempre que el literal no cambie · fuente: decisiones §1 «Error: El de hoy».
- **S3** · La pantalla del celular no espera al servidor: el envío es en segundo plano como hoy (`enviarLead` nunca
  bloquea), así que no lleva estado «enviando…» · fuente: `src/lib/enviarLead.ts` y Spec RF-17.
- **S4** · «Atrás» en la agenda vuelve al celular (sigue el orden de C6) · fuente: `Funnel.tsx` `atras()` usa el
  orden de pasos.
- **S5** · La dependencia del issue («el PR de la Spec 0.2.0 en `dev`») se cumple: el mapa del checkout se generó desde
  `Embudo_iapro_Especificacion_v0_2_0.md`. No se comprobó con git (este agente no corre Bash); lo confirma el director.

## 7. Preguntas abiertas
- P1 · ¿Cuándo sale la llamada con `paso = agenda`? (A) Como hoy al terminar la última pregunta, con respuestas y
  calificación (RF-05), y luego una 4.ª llamada `{ email, paso: "agenda", telefono }` al entregar el celular: quien
  abandona en el celular queda en HubSpot como `califica` / `agenda` sin `phone`, pero `paso = agenda` ya no significa
  «vio el calendario» y RF-15 / la skill `plataforma-datos` dicen 3 llamadas. (B) La llamada de RF-05 espera al celular
  y lleva todo junto: se mantienen 3 llamadas y `paso = agenda` = «llegó al calendario», pero quien abandona en el
  celular queda `pendiente` / `contacto` y sin respuestas, y eso contradice RF-05 para quien califica. Afecta cómo se
  mide la caída de «llegada al calendario» de la variante B (decisiones §1, punto 3) · **Bloquea:** sí · **Se resuelve
  con:** respuesta de Sergio en el issue; Spec RF-05, RF-15 y RF-24 (§1.2 y §2.1) dicen cosas que no caben juntas.
- P2 · El issue trae dos RF (RF-23 y RF-24) y la regla es una RF por tarea · **Bloquea:** no · **Se resuelve con:**
  están acopladas (el teléfono sale de un paso y entra en el otro; partirlas deja un embudo sin celular entre las dos);
  skill `reglas-proyecto` §Producto, recepción «Dudas» 5. Si Sergio prefiere partirlas, RF-23 va primero.
- P3 · La skill `reglas-proyecto` dice que los textos salen de `docs/decisiones-equipo.md`; los del celular están en
  `docs/decisiones-celular-recordatorios-email.md` §1 · **Bloquea:** no · **Se resuelve con:** Spec RF-24 nombra ese
  documento y la Spec manda; no hay choque de contenido.

## 8. Fuera de la Spec
- Nada: lo que pide el issue está en RF-23 y RF-24. La medición semanal para la variante B (decisiones §1, punto 3)
  no es un requisito de la Spec y no entra.
