# Construcción · tarea 8 · vuelta 1 (retomada tras el desbloqueo del 28-nov-2026)
Estado: LISTA

El código de la vuelta 1 ya estaba construido (commit `49b28e7`). Tras el desbloqueo, el PR #14 entró a `dev` y se
mezcló en la rama (`95a084c`). Esta pasada mide que el código siga cumpliendo después de esa mezcla y que la Spec y
el mapa ya no entren al diff. `git diff 49b28e7 HEAD -- src/` sale vacío: la mezcla no tocó ningún archivo de `src/`.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/content/landing.ts | M | Quita `pasoContacto.campos.telefono` y `pasoContacto.errores.telefono`; agrega `pasoCelular` (titulo, etiqueta, ayuda, boton, error, prefijo, placeholder) con los literales de `docs/decisiones-celular-recordatorios-email.md` §1 (RF-23, RF-24). En esta pasada: el comentario de `progreso` pasa de «Paso 2 de 6» a «Paso 2 de 7» (hallazgo baja del revisor de código: el recorrido ahora tiene 7 pasos) |
| src/lib/lead.ts | M | `contactoSchema` y `ContactoForm` sin `telefono` (zod descarta la clave si llega); `telefonoSchema` igual, con el mensaje desde `pasoCelular.error`; comentario de `leadSchema` a «hasta 4 veces» (RF-15) |
| src/lib/embudo.ts | A | Lógica pura del recorrido: `PREGUNTAS`, `SECUENCIA` (contacto, 4 preguntas, celular, agenda), `pasoTrasPlazo` y `leadDelCelular`, más los tipos `ClavePregunta` y `Paso` que antes vivían en `Funnel.tsx` |
| src/components/funnel/ContactStep.tsx | M | Quita el campo teléfono y su lugar en `ORDEN` (RF-23) |
| src/components/funnel/CelularStep.tsx | A | Pantalla del celular: `TituloPaso` (foco, RF-13), etiqueta, campo `tel` con «+56 », ayuda, error con `aria-invalid` y foco de vuelta al campo, botón «Ver horarios disponibles» y `BotonAtras`; valida con `telefonoSchema` y entrega el número normalizado |
| src/components/funnel/Funnel.tsx | M | Importa `PREGUNTAS`, `SECUENCIA`, `pasoTrasPlazo`, `leadDelCelular` y los tipos de `@/lib/embudo` (sin `const SECUENCIA` local); payload de contacto sin `telefono`; tras el plazo, `pasoTrasPlazo`; nuevo `alEnviarCelular` que hace `void enviarLead(leadDelCelular(...), trampa)` y pasa a la agenda en el mismo manejador; el valor del celular vive en el estado del embudo (no se pierde al volver desde la agenda) |

## Criterios → test que lo cubre
Verde en local el 28-nov-2026, después de la mezcla con `dev`:
`pnpm exec vitest run src/lib/lead.test.ts src/lib/hubspot.test.ts src/lib/embudo.test.ts` → «Test Files 3 passed (3)»,
«Tests 48 passed (48)». `pnpm typecheck` → código 0.
- C1 → src/lib/lead.test.ts › «C1 · contactoSchema acepta un contacto sin teléfono»
- C2 → src/lib/lead.test.ts › «C2 · contactoSchema da mensajes por campo sin teléfono»
- C3 → src/lib/lead.test.ts › «C3 · textos del paso de contacto y de la pantalla del celular»
- C4 → src/lib/lead.test.ts › telefonoSchema › «C4 · normaliza con +56 por defecto»
- C5 → src/lib/lead.test.ts › telefonoSchema › «C5 · rechaza con el mensaje de hoy»
- C6 → src/lib/embudo.test.ts › «C6 · el celular va entre el plazo y la agenda»
- C7 → src/lib/embudo.test.ts › «C7 · solo quien califica ve el celular» (2 casos)
- C8 → src/lib/embudo.test.ts › «C8 · la 4.ª llamada lleva solo email, paso agenda y celular»
- C9 → src/lib/hubspot.test.ts › «C9 · envía phone con paso agenda»
- C10 → src/lib/hubspot.test.ts › «C10 · la llamada del celular hace upsert con phone»
- C11 → src/lib/hubspot.test.ts › «C11 · sin token, el celular queda en los logs con 202»
- C12 → src/lib/lead.test.ts › «C12 · el paso de contacto no envía phone» y «mapea el paso 1 a propiedades estándar e iapro_*»
- C13 → `grep -c telefono ContactStep.tsx` = 0; `grep -c '@/lib/embudo' Funnel.tsx` = 1; `grep -c '^const SECUENCIA' Funnel.tsx` = 0; `pnpm typecheck` = 0
- C14 → C5 + en CelularStep.tsx: `telefonoSchema` 2, `pasoCelular` 2, `aria-invalid` 1. La vista a 375 px queda para el PR.
- C15 → en CelularStep.tsx: `TituloPaso` 2, `BotonAtras` 2; C6 fija `plazo` antes de `celular`
- C16 → `Funnel.tsx:110` `void enviarLead(leadDelCelular(contacto.email, telefono), trampa);`; `grep -c await Funnel.tsx` = 0

Criterios estándar: `node scripts/fabrica/alcance.mjs verificar 8` → «CE1 OK · 34 archivos, todos en la spec o en
.fabrica/tareas/8/», «CE2 OK», «CE3 OK» (solo el aviso de tamaño de `.claude/agents/revisor-ux.md`, ajeno),
«Criterios estándar: CUMPLE». `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/8/01-spec.md` →
«SIN PLANTILLAS» (código 0). `git diff --stat origin/dev...HEAD -- docs/` sale vacío.

## Pendientes del aprobador
- [rev-codigo] la Spec y `docs/brain/spec-mapa.md` en el diff por el PR #14 sin mezclar → atendido por el desbloqueo
  (no por código): el PR #14 ya está en `dev` y la rama lo mezcló. Medido: `git diff --stat origin/dev...HEAD -- docs/`
  vacío y `alcance.mjs verificar 8` da «CE1 OK».
- Bajas del revisor de código (no eran pendientes): el comentario «Paso 2 de 6» se corrigió (archivo de §4, una
  línea de comentario); el tipo de `leadDelCelular` y el guard de `contacto` nulo quedan igual (opcionales, sin
  efecto en el comportamiento).

## Desvíos
- `src/lib/embudo.ts` exporta además `PREGUNTAS` y los tipos `ClavePregunta`, `PasoSecuencia`, `PasoDescarte` y `Paso`: `SECUENCIA` se arma con `PREGUNTAS` y `Funnel.tsx` los necesitaba; así no quedan definidos en dos lugares. No cambia ningún comportamiento.
- `Funnel.tsx` usa `const ORDEN: readonly Paso[] = SECUENCIA` para `indexOf` con un paso de descarte (la tupla de solo lectura no acepta ese tipo en `indexOf`). No es un `const SECUENCIA` local (C13 sigue en 0).
- El error de `CelularStep` lleva `role="alert"` para que el lector de pantalla lo lea; ContactStep usa un resumen con `role="alert"` y aquí hay un solo campo.
- El cambio de comentario en `landing.ts` llega después del `sha` del gate anterior (`5947a3a`): el gate debe repetirse sobre el commit nuevo.

## Avisos para el director (no son míos; no los toqué)
- Choque ya reportado por la spec: la skill `plataforma-datos` dice «3 veces por lead»; la Spec RF-15 y la respuesta de Sergio dicen hasta 4. Gana la Spec aquí. La skill se corrige por el carril de reglas.
- Spec §7 P1: pasar el «Estado» de RF-23 y RF-24 a `construido` en la Spec queda para un PR de la Spec (fuera de §4).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
