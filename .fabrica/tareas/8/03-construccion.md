# Construcción · tarea 8 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/content/landing.ts | M | Quita `pasoContacto.campos.telefono` y `pasoContacto.errores.telefono`; agrega `pasoCelular` (titulo, etiqueta, ayuda, boton, error, prefijo, placeholder) con los literales de `docs/decisiones-celular-recordatorios-email.md` §1 (RF-23, RF-24) |
| src/lib/lead.ts | M | `contactoSchema` y `ContactoForm` sin `telefono` (zod descarta la clave si llega); `telefonoSchema` igual, con el mensaje desde `pasoCelular.error`; comentario de `leadSchema` a «hasta 4 veces» (RF-15) |
| src/lib/embudo.ts | A | Lógica pura del recorrido: `PREGUNTAS`, `SECUENCIA` (contacto, 4 preguntas, celular, agenda), `pasoTrasPlazo` y `leadDelCelular`, más los tipos `ClavePregunta` y `Paso` que antes vivían en `Funnel.tsx` |
| src/components/funnel/ContactStep.tsx | M | Quita el campo teléfono y su lugar en `ORDEN` (RF-23) |
| src/components/funnel/CelularStep.tsx | A | Pantalla del celular: `TituloPaso` (foco, RF-13), etiqueta, campo `tel` con «+56 », ayuda, error con `aria-invalid` y foco de vuelta al campo, botón «Ver horarios disponibles» y `BotonAtras`; valida con `telefonoSchema` y entrega el número normalizado |
| src/components/funnel/Funnel.tsx | M | Importa `PREGUNTAS`, `SECUENCIA`, `pasoTrasPlazo`, `leadDelCelular` y los tipos de `@/lib/embudo` (sin `const SECUENCIA` local); payload de contacto sin `telefono`; tras el plazo, `pasoTrasPlazo`; nuevo `alEnviarCelular` que hace `void enviarLead(leadDelCelular(...), trampa)` y pasa a la agenda en el mismo manejador; el valor del celular vive en el estado del embudo (no se pierde al volver desde la agenda) |

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/lead.test.ts src/lib/hubspot.test.ts src/lib/embudo.test.ts` → 3 archivos, 48 tests pasados. `pnpm test` → 8 archivos, 81 pasados. `pnpm typecheck` → código 0. `pnpm lint` → 0 errores (15 avisos, ninguno en `src/`).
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
- C13 → Grep: `telefono` en ContactStep.tsx = 0 coincidencias; `@/lib/embudo` en Funnel.tsx = 1; `^const SECUENCIA` en Funnel.tsx = 0; `pnpm typecheck` = 0
- C14 → C5 + Grep en CelularStep.tsx: `telefonoSchema` 2, `pasoCelular` 2, `aria-invalid` 1. La vista a 375 px queda para el PR.
- C15 → Grep en CelularStep.tsx: `TituloPaso` 2, `BotonAtras` 2; C6 fija `plazo` antes de `celular`
- C16 → Grep `enviarLead\(\s*leadDelCelular` en Funnel.tsx = 1 (línea 110); `await` en Funnel.tsx = 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `src/lib/embudo.ts` exporta además `PREGUNTAS` y los tipos `ClavePregunta`, `PasoSecuencia`, `PasoDescarte` y `Paso`: `SECUENCIA` se arma con `PREGUNTAS` y `Funnel.tsx` los necesitaba; así no quedan definidos en dos lugares. No cambia ningún comportamiento.
- `Funnel.tsx` usa `const ORDEN: readonly Paso[] = SECUENCIA` para `indexOf` con un paso de descarte (la tupla de solo lectura no acepta ese tipo en `indexOf`). No es un `const SECUENCIA` local (C13 sigue en 0).
- El error de `CelularStep` lleva `role="alert"` para que el lector de pantalla lo lea; ContactStep usa un resumen con `role="alert"` y aquí hay un solo campo.

## Aviso para el director (no es mío; no lo toqué)
- `node scripts/fabrica/alcance.mjs verificar 8` da **CE1 FALLA** por `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md` y `docs/brain/spec-mapa.md`. Vienen del commit `1ba9a7c` («RF-15 pasa a 4 llamadas…»), que ya estaba en la rama antes de esta etapa y también está en `origin/claude/rf15-cuatro-llamadas` (el PR #14 que cita la spec en S5). No está en `origin/dev`. Hay que decidir: esperar a que entre el PR #14 a `dev` y actualizar la rama (con eso el diff desaparece), o sumar esas dos rutas a §4. Esas rutas suben el riesgo a alto mientras sigan en el diff.
- CE2 OK. CE3 OK (un aviso de tamaño en `.claude/agents/revisor-ux.md`, ajeno a esta tarea). `base-vigente.mjs revisar` → código 0 (sin plantillas).
- Choque ya reportado por la spec: la skill `plataforma-datos` dice «3 veces por lead»; la Spec RF-15 y la respuesta de Sergio dicen hasta 4. Gana la Spec aquí. La skill se corrige por el carril de reglas.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
