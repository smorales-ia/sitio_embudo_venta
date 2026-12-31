# Spec · tarea 8 · Celular después de calificar (RF-23, RF-24)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #8

Spec reescrita entera con la decisión de producto que Sergio dejó en el issue (issue.md §«Decisión de producto
(26-nov-2026, bloqueo del PR #13)», líneas 35-42): opción A. La pregunta que bloqueaba (la P1 de antes) ya no está.

## 1. Objetivo
En `/empezar`, el paso de contacto deja de pedir el WhatsApp. Quien califica entrega su celular en una pantalla propia
entre la última pregunta y el calendario, y ese número va a HubSpot (`phone`) en una 4.ª llamada con `paso = agenda`.
Quien queda descartado nunca lo entrega. Para la visita que llega desde Instagram o Facebook: un campo sensible menos
en el primer contacto (minimización de datos, ley 21.719) y el celular pedido cuando ya hay una razón concreta (su
reunión).

## 2. Contexto (fuentes)
- **Spec RF-23** (§1.2): paso de contacto con nombre, email de trabajo y empresa, casilla de privacidad obligatoria y
  casilla de marketing opcional sin marcar; no pide teléfono. Criterio: `src/lib/lead.test.ts` («contactoSchema»).
- **Spec RF-24** (§1.2): pantalla propia del celular para quien califica, antes de la agenda (WhatsApp, +56 por
  defecto, misma validación de hoy), con los textos literales de `docs/decisiones-celular-recordatorios-email.md` §1;
  obligatoria para ver los horarios; el número va a HubSpot (`phone`) en una llamada propia, la 4.ª de RF-15, con
  `paso = agenda`; la llamada de RF-05 no espera al celular; el descartado nunca ve la pantalla. Criterio:
  `src/lib/lead.test.ts` («telefonoSchema») y `src/lib/hubspot.test.ts` («envía phone con paso agenda»).
- **Spec RF-15** (§2.1): upsert por email, hasta 4 llamadas por lead (contacto, preguntas, agenda con el celular,
  agendado); solo se envían las propiedades que vienen; quien abandona en el celular queda «califica / agenda» sin
  teléfono (decisión del 26-nov-2026).
- **Spec RF-05** (§1.2): al responder la última pregunta se califica y se actualiza el contacto con respuestas,
  calificación y paso (sigue igual). **RF-02** (§1.2): retirada, reemplazada por RF-23 y RF-24.
- **Spec RF-12** (campo trampa), **RF-13** (foco al título de cada paso), **RF-17** (el usuario nunca queda bloqueado
  por HubSpot; el lead queda en los logs) · **RN-03** (el descartado queda con `paso = preguntas`) · **RN-04**
  (`lifecyclestage = lead` solo en el paso de contacto) · **RN-05** (sin privacidad no se guarda nada).
- **Spec §2.1.1**: `phone` es campo estándar de HubSpot; no se crea ninguna propiedad.
- `docs/decisiones-celular-recordatorios-email.md` §1, «Decisión» 1-4 y tabla «Texto (literal…)»: título, etiqueta,
  ayuda, botón y error («El de hoy»).
- **Respuestas** del responsable: issue.md §«Decisión de producto (26-nov-2026)»: opción A (línea 37); RF-23 y RF-24
  juntas en esta tarea (línea 40); celular obligatorio, sin variante opcional (línea 41); los textos de
  `docs/decisiones-celular-recordatorios-email.md` §1 son los que valen (línea 42).
- Mapa de la Spec (`docs/brain/spec-mapa.md`): RF-23, RF-24 y RF-15 sin ⚠.
- Skills: `reglas-proyecto` (textos solo en `src/content/landing.ts`; descarte solo en `src/lib/calificacion.ts`;
  móvil a 375 px y foco al título), `plataforma-datos` (escritura solo por `processLead`; `fetch` simulado),
  `stack-app` (lógica pura en `src/lib/` con su prueba co-ubicada; vitest en ambiente node).
- **Premisa medida (FA-48)**, código de la rama al 27-nov-2026:
  - `src/lib/lead.ts:51` `contactoSchema` exige `telefono`; `:42` `telefonoSchema` ya normaliza a +56 y valida
    `^\+\d{8,15}$` con `pasoContacto.errores.telefono`; `:90` `leadSchema.telefono` ya es opcional; `:81` comentario
    «Se llama 3 veces».
  - `src/lib/hubspot.ts:20` ya manda `phone` en cualquier llamada que traiga `telefono`; `:24` `lifecyclestage` solo
    con `paso = contacto`: no necesita cambios.
  - `src/app/api/lead/route.ts` valida con `leadSchema`, que ya acepta un contacto sin teléfono y un
    `{ email, paso: "agenda", telefono }`: no necesita cambios.
  - `src/components/funnel/Funnel.tsx:22` `SECUENCIA` = contacto, 4 preguntas, agenda; `:71` manda `telefono` en el
    paso contacto; `:96-106` manda la llamada de RF-05 con `pasoTrasPreguntas` (queda igual con la opción A).
  - `src/lib/calificacion.ts` `pasoTrasPreguntas` («califica» → `agenda`) queda igual con la opción A.
  - No está hecho: ningún archivo de `src/` tiene la pantalla del celular ni existe `src/lib/embudo.ts`.

## 3. Alcance
**SÍ**
- El paso de contacto no muestra ni valida teléfono: nombre, email de trabajo, empresa, privacidad (obligatoria) y
  marketing (sin marcar) (RF-23).
- La llamada `paso = contacto` a `POST /api/lead` ya no trae `telefono` y HubSpot no recibe `phone` en ella (RF-23).
- Pantalla nueva del celular, solo para quien califica, después de la pregunta de plazo y antes de la agenda, con los
  textos literales de `docs/decisiones-celular-recordatorios-email.md` §1 en `src/content/landing.ts` (RF-24).
- El campo arranca con «+56 » y se valida con el mismo `telefonoSchema` y el mismo mensaje de error de hoy (RF-24).
- Sin un celular válido no se llega a la agenda (RF-24; obligatorio, issue.md línea 41).
- La llamada de RF-05 (respuestas, calificación, `paso = agenda`) sigue saliendo al terminar la última pregunta, sin
  esperar al celular (RF-24, RF-05; issue.md línea 37).
- Al entregar un celular válido sale una 4.ª llamada `{ email, paso: "agenda", telefono }`, con el campo trampa como
  las demás, y HubSpot recibe `phone` (RF-24, RF-15, RF-12; issue.md línea 37).
- Si esa llamada falla o no hay token, la persona igual llega a la agenda y el lead queda en los logs (RF-17).
- Quien queda descartado («no es para ti» o «todavía no es el momento») va directo a su pantalla de descarte sin pasar
  por la del celular (RF-24, RN-03).
- Al entrar a la pantalla del celular el foco va a su título y tiene «Atrás» hacia la pregunta de plazo (RF-13, RF-04).

**NO**
- Cambiar las preguntas, sus opciones, `src/lib/calificacion.ts` o `pasoTrasPreguntas` (issue «Qué NO hay que hacer»;
  skill `reglas-proyecto` §Reglas de descarte).
- Cambiar Calendly, `src/lib/calendly.ts` o `src/components/funnel/ScheduleStep.tsx` (RF-06 a RF-08; issue).
- Usar el celular para otra cosa: Pixel (ni un evento nuevo), URL, email marketing, recordatorios (issue; decisiones §1
  «Nada de publicidad»).
- La variante B (celular opcional) (issue.md línea 41; decisiones §1, punto 3).
- Tocar `src/app/api/lead/route.ts` o `src/lib/hubspot.ts`: ya aceptan y mapean el teléfono opcional (medido en §2).
- Crear propiedades u opciones en HubSpot (`phone` es estándar; skill `plataforma-datos`).
- Recordatorios de la cita, `POST /api/calendly` y RF-25 a RF-29 (Spec §2.4): sin issue todavía; no se construyen aquí.
- Email marketing, TBD-11 y TBD-12 (Spec §5): tanda independiente, sin issue todavía.
- Cambiar la Spec (`docs/_md/`), su mapa, `docs/decisiones-*.md` o las skills (`.claude/`).
- Dependencias nuevas (ni de testing), o refactor de `ContactStep.tsx` más allá de quitar el teléfono.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/lead.ts` | modificar | `contactoSchema` y `ContactoForm` sin `telefono`; `telefonoSchema` igual, con su mensaje desde `pasoCelular.error`; comentario de `leadSchema` a «hasta 4 veces» (RF-15) |
| `src/lib/lead.test.ts` | modificar | C1 a C5 y C12; el caso «mapea el paso 1 a propiedades estándar e iapro_*» sin `telefono` ni `phone` |
| `src/lib/hubspot.test.ts` | modificar | C9, C10 y C11 |
| `src/lib/embudo.ts` | crear | lógica pura del recorrido: `SECUENCIA`, `pasoTrasPlazo` y `leadDelCelular` |
| `src/lib/embudo.test.ts` | crear | C6, C7 y C8 |
| `src/content/landing.ts` | modificar | quitar `pasoContacto.campos.telefono` y `pasoContacto.errores.telefono`; objeto `pasoCelular` con los textos de §1 |
| `src/components/funnel/ContactStep.tsx` | modificar | quitar el campo teléfono y su lugar en `ORDEN` |
| `src/components/funnel/CelularStep.tsx` | crear | pantalla del celular: título, campo, ayuda, error, botón y «Atrás» |
| `src/components/funnel/Funnel.tsx` | modificar | usa `SECUENCIA` y `pasoTrasPlazo` de `src/lib/embudo.ts`; paso `celular`; payload de contacto sin teléfono; 4.ª llamada con `leadDelCelular` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 8`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `{ nombre: " Ana Prueba ", email: "ANA@EMPRESA.CL", empresa: "Empresa Prueba", aceptaPrivacidad: true,
  consentimientoMarketing: false, telefono: "+56 9 1234 5678" }` · Cuando se valida con `contactoSchema` · Entonces
  `success` es `true`, `data.email` es `"ana@empresa.cl"`, `data.nombre` es `"Ana Prueba"` y `"telefono" in data` es
  `false`; el mismo objeto sin la clave `telefono` también da `success: true`
  · **Verifica:** `src/lib/lead.test.ts` › «C1 · contactoSchema acepta un contacto sin teléfono»
- **C2** · Dado `{ nombre: "", email: "no-es-email", empresa: "", aceptaPrivacidad: false,
  consentimientoMarketing: false }` · Cuando se valida con `contactoSchema` y se pasa por `erroresPorCampo` · Entonces
  las claves son exactamente `nombre`, `email`, `empresa` y `aceptaPrivacidad`; `nombre` es «Escribe tu nombre.»,
  `email` es «Escribe un email válido, por ejemplo nombre@tuempresa.cl.», `empresa` es «Escribe el nombre de tu
  empresa.» y `aceptaPrivacidad` es «Para continuar debes aceptar la política de privacidad.»
  · **Verifica:** `src/lib/lead.test.ts` › «C2 · contactoSchema da mensajes por campo sin teléfono»
- **C3** · Dado `src/content/landing.ts` · Cuando se importan `pasoContacto` y `pasoCelular` · Entonces
  `Object.keys(pasoContacto.campos)` es `["nombre", "email", "empresa"]`, `"telefono" in pasoContacto.errores` es
  `false` y `pasoCelular` trae `titulo` «Último paso antes de elegir tu hora», `etiqueta` «Tu celular (WhatsApp)»,
  `ayuda` «Solo lo usamos para avisarte si hay que mover la reunión o si no logras entrar a la videollamada. Nada de
  publicidad.», `boton` «Ver horarios disponibles», `error` «Escribe un WhatsApp válido con código de país, por
  ejemplo +56 9 1234 5678.», `prefijo` «+56 » y `placeholder` «+56 9 1234 5678»
  · **Respuesta:** issue.md §Decisión de producto, línea 42
  · **Verifica:** `src/lib/lead.test.ts` › «C3 · textos del paso de contacto y de la pantalla del celular»
- **C4** · Dado `"9 1234 5678"`, `"+56 9 1234 5678"` y `"56912345678"` · Cuando se valida cada uno con
  `telefonoSchema` · Entonces los tres dan `success: true` con `data` `"+56912345678"`
  · **Verifica:** `src/lib/lead.test.ts` › describe «telefonoSchema» › «C4 · normaliza con +56 por defecto»
- **C5** · Dado `"+56 "` (el valor inicial del campo) y `"123"` · Cuando se valida cada uno con `telefonoSchema` ·
  Entonces `success` es `false` y el primer mensaje es exactamente `pasoCelular.error` («Escribe un WhatsApp válido con
  código de país, por ejemplo +56 9 1234 5678.»)
  · **Verifica:** `src/lib/lead.test.ts` › describe «telefonoSchema» › «C5 · rechaza con el mensaje de hoy»
- **C6** · Dado `SECUENCIA` exportada por `src/lib/embudo.ts` · Cuando se lee · Entonces es
  `["contacto", "rol", "tamano", "proceso", "plazo", "celular", "agenda"]` (el celular queda en «Paso 6 de 7», justo
  antes de la agenda)
  · **Verifica:** `src/lib/embudo.test.ts` › «C6 · el celular va entre el plazo y la agenda»
- **C7** · Dado cada resultado de `calificar` · Cuando se llama `pasoTrasPlazo(resultado)` de `src/lib/embudo.ts` ·
  Entonces `"califica"` → `"celular"`, `"no_es_para_ti"` → `"no_es_para_ti"` y `"no_es_momento"` → `"no_es_momento"`
  (el descartado nunca pasa por `"celular"`)
  · **Verifica:** `src/lib/embudo.test.ts` › «C7 · solo quien califica ve el celular»
- **C8** · Dado el email `"ana@empresa.cl"` y el celular ya validado `"+56912345678"` · Cuando se llama
  `leadDelCelular("ana@empresa.cl", "+56912345678")` de `src/lib/embudo.ts` · Entonces devuelve exactamente
  `{ email: "ana@empresa.cl", paso: "agenda", telefono: "+56912345678" }` (sin `respuestas`, `calificacion` ni datos de
  contacto) y `leadSchema.safeParse` de ese objeto da `success: true`
  · **Respuesta:** issue.md §Decisión de producto, línea 37 (opción A: 4.ª llamada propia)
  · **Verifica:** `src/lib/embudo.test.ts` › «C8 · la 4.ª llamada lleva solo email, paso agenda y celular»
- **C9** · Dado `leadSchema.parse({ email: "ana@empresa.cl", paso: "agenda", telefono: "+56 9 1234 5678" })` · Cuando
  se pasa por `toHubSpotProperties` · Entonces el resultado es exactamente `{ email: "ana@empresa.cl", phone:
  "+56912345678", iapro_paso_embudo: "agenda" }` (sin `lifecyclestage` ni `iapro_calificacion`)
  · **Respuesta:** issue.md §Decisión de producto, línea 37
  · **Verifica:** `src/lib/hubspot.test.ts` › «C9 · envía phone con paso agenda»
- **C10** · Dado ese mismo lead, `token: "t"` y un `fetchImpl` simulado que responde 200 · Cuando se llama
  `processLead` · Entonces responde `{ status: 200, guardadoEnHubSpot: true }`, `fetchImpl` se llama 1 vez con
  `HUBSPOT_UPSERT_URL`, método `POST`, `Authorization: "Bearer t"` y cuerpo igual a `buildUpsertBody({ email:
  "ana@empresa.cl", phone: "+56912345678", iapro_paso_embudo: "agenda" })`
  · **Verifica:** `src/lib/hubspot.test.ts` › «C10 · la llamada del celular hace upsert con phone»
- **C11** · Dado ese mismo lead, `token: undefined` y un logger simulado · Cuando se llama `processLead` · Entonces
  responde `{ status: 202, guardadoEnHubSpot: false }`, `fetchImpl` no se llama y el log JSON tiene `evento:
  "lead_sin_hubspot"` con `payload.inputs[0].properties.phone` igual a `"+56912345678"` (el número no se pierde)
  · **Verifica:** `src/lib/hubspot.test.ts` › «C11 · sin token, el celular queda en los logs con 202»
- **C12** · Dado el lead del paso de contacto sin `telefono` (`{ email: "Ana@Empresa.cl ", paso: "contacto", nombre:
  "Ana", empresa: "Inmobiliaria Sur", aceptaPrivacidad: true, consentimientoMarketing: false, fechaConsentimiento:
  "2026-11-25T14:00:00.000Z", calificacion: "pendiente", utm: { source: "instagram", content: "video-07" } }`) ·
  Cuando se pasa por `leadSchema.parse` y `toHubSpotProperties` · Entonces el resultado no tiene la clave `phone` y sí
  `lifecyclestage: "lead"`, `iapro_paso_embudo: "contacto"` y `iapro_calificacion: "pendiente"`
  · **Verifica:** `src/lib/lead.test.ts` › «C12 · el paso de contacto no envía phone» (y «mapea el paso 1 a
  propiedades estándar e iapro_*» sin `phone`)
- **C13** · Dado `src/components/funnel/ContactStep.tsx` y `src/components/funnel/Funnel.tsx` tras el cambio · Cuando
  se buscan con Grep · Entonces `Grep "telefono" src/components/funnel/ContactStep.tsx` no tiene coincidencias,
  `Grep "@/lib/embudo" src/components/funnel/Funnel.tsx` tiene una coincidencia (el import de `SECUENCIA`,
  `pasoTrasPlazo` y `leadDelCelular`), `Grep "^const SECUENCIA" src/components/funnel/Funnel.tsx` no tiene
  coincidencias y `pnpm typecheck` termina con código 0
  · **Verifica:** los Grep y el comando citados (los componentes no tienen prueba vitest: `vitest.config.mts` corre en
  ambiente node sobre `src/**/*.test.ts` y la skill `stack-app` no admite dependencias de testing nuevas)
- **C14** · Dado la pantalla del celular con el campo en «+56 » · Cuando se pulsa «Ver horarios disponibles» ·
  Entonces se muestra «Escribe un WhatsApp válido con código de país, por ejemplo +56 9 1234 5678.», el campo queda con
  `aria-invalid="true"`, el foco vuelve al campo, no sale ninguna llamada a `/api/lead` y no se llega a la agenda; con
  «+56 9 1234 5678» se llega a la agenda
  · **Verifica:** C5 (misma validación); `Grep "telefonoSchema" src/components/funnel/CelularStep.tsx`,
  `Grep "pasoCelular" src/components/funnel/CelularStep.tsx` y `Grep "aria-invalid"
  src/components/funnel/CelularStep.tsx`, cada uno con al menos una coincidencia; la pantalla se mira en el PR a 375 px
- **C15** · Dado la pantalla del celular · Cuando se monta · Entonces su título usa `TituloPaso` (lleva
  `data-focus-target`, recibe el foco por RF-13) y tiene `BotonAtras`, que vuelve a la pregunta de plazo
  · **Verifica:** `Grep "TituloPaso" src/components/funnel/CelularStep.tsx` y `Grep "BotonAtras"
  src/components/funnel/CelularStep.tsx`, cada uno con al menos una coincidencia; C6 fija que el paso anterior a
  `celular` es `plazo`
- **C16** · Dado que la persona entrega un celular válido · Cuando se pulsa «Ver horarios disponibles» · Entonces
  `Funnel.tsx` llama `enviarLead(leadDelCelular(...), trampa)` sin esperarlo y pasa a la agenda en el mismo manejador;
  si el servidor falla o no hay token, la persona igual ve la agenda (RF-17)
  · **Verifica:** `Grep "enviarLead\(\s*leadDelCelular" src/components/funnel/Funnel.tsx` con una coincidencia y
  `Grep "await" src/components/funnel/Funnel.tsx` sin coincidencias (hoy no tiene ninguna); `enviarLead` nunca lanza
  (`src/lib/enviarLead.ts`)

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** cambia qué se escribe en el portal de HubSpot de producción (no hay portal de
  pruebas): `phone` deja de llegar en la llamada de contacto y llega en una 4.ª llamada `paso = agenda`, una escritura
  más por cada lead que califica. Quien abandona en el celular queda «califica / agenda» sin teléfono (aceptado por
  Sergio, issue.md línea 37). Los tests usan `fetch` simulado; ninguna sesión de la fábrica escribe en HubSpot. El
  ambiente dev de Railway va sin token: sus leads quedan en los logs.
- **Riesgo de seguridad:** el celular es dato personal: no va a la URL, al Pixel ni a un log que no sea el respaldo
  del lead (skill `plataforma-datos`). `CelularStep.tsx` es `"use client"` y no importa `src/lib/hubspot.ts`.
- **Nivel esperado:** `medio`, por juicio de la skill `plataforma-datos` (cambiar qué se escribe en HubSpot es al
  menos medio). El script daría `bajo`: §4 no toca `src/app/api/**` ni `src/lib/hubspot.ts`, y `hubspot.test.ts` sale
  por `excepto_tests` de `factory.config.json`. Lo subiría a `alto` tocar `package.json`, el lockfile,
  `next.config.ts`, la Spec, un `CLAUDE.md` o `.claude/`; más de 400 líneas de código lo dejan en medio por el script.
- **S1** · El campo arranca con «+56 » y usa el placeholder «+56 9 1234 5678», los que hoy tiene el campo WhatsApp ·
  fuente: Spec RF-24 («+56 por defecto, misma validación de hoy») y `src/content/landing.ts:56`.
- **S2** · El mensaje de error se mueve de `pasoContacto.errores.telefono` a `pasoCelular.error` sin cambiar el
  literal · fuente: decisiones §1, «Error: El de hoy».
- **S3** · La pantalla del celular no espera al servidor: el envío va en segundo plano como los otros tres
  (`enviarLead` nunca lanza ni bloquea), así que no lleva estado «enviando…» ni botón deshabilitado en vuelo (no hay
  espera que mostrar) · fuente: `src/lib/enviarLead.ts` y Spec RF-17.
- **S4** · «Atrás» en la agenda vuelve al celular (sigue el orden de C6) · fuente: `Funnel.tsx` `atras()` usa el
  orden de la secuencia.
- **S5** · La Spec del checkout ya trae RF-15 y RF-24 con la decisión del 26-nov-2026 (PR #14): Spec líneas 47 y 66
  leídas en esta rama · fuente: `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md` §1.2 y §2.1; no se comprobó con git
  que PR #14 esté en `dev` (este agente no corre Bash): lo confirma el director.
- **Choque reportado (gana la Spec con la respuesta de Sergio):** la skill `plataforma-datos` §Cómo se escribe dice
  «se llama 3 veces por lead (contacto, preguntas, agendado)»; la Spec RF-15 ya dice «hasta 4 veces» por decisión de
  Sergio (issue.md línea 37). No es una regla innegociable sino una descripción vieja: esta tarea no toca `.claude/`;
  la skill se ajusta por el carril de reglas.

## 7. Preguntas abiertas
- P1 · Al construirse RF-23 y RF-24, ¿quién pasa su «Estado» de `pendiente` a `construido` en la Spec? Esta tarea no
  toca `docs/_md/` (riesgo alto) · **Bloquea:** no · **Se resuelve con:** skill `reglas-proyecto` §La Spec (solo
  obliga a actualizar la fila al terminar un TBD); lo decide el director o Sergio en un PR de la Spec.

## 8. Fuera de la Spec
- La medición semanal de la llegada al calendario que dispararía la variante B (decisiones §1, punto 3): no es un
  requisito de la Spec y no entra.
