# Construcción · tarea 74 · bloque 3/7 (RF-46) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/app/escritura/empezar/page.tsx` | A | Server Component: `metadata` con título y texto §12.2 (S5) y `<Funnel oferta="escritura" />` (pasa una cadena, no funciones: S1) |
| `src/components/funnel/Funnel.tsx` | M | prop `oferta?: Oferta`; elige el flujo con `flujoDe` y toma de él encabezado, etiqueta de empresa, preguntas (una sola `QuestionStep` para la pregunta en curso), calificación, agenda y descarte; barra «Paso n de 7» con `secuenciaDe`; los 4 cuerpos con `leadDelContacto`, `leadDeLasPreguntas`, `leadDelCelular` y `leadDelAgendado`. Ya no importa `preguntas`, `descarte` ni `calificacion`. Pixel, trampa, UTM, foco y envío en segundo plano, iguales |
| `src/components/funnel/Encabezado.tsx` | M | prop opcional `oferta`: con ella, solo `h1` y texto; sin ella, el encabezado del Diagnóstico sin cambios |
| `src/components/funnel/ContactStep.tsx` | M | prop opcional `etiquetaEmpresa` (por defecto la de `landing.ts`); mensajes de error iguales (S4) |
| `src/components/funnel/ScheduleStep.tsx` | M | props opcionales `titulo` y `texto` (por defecto los de `pasoAgenda`); la URL de Calendly no cambia (es de RF-47) |
| `src/lib/embudo.ts` | M | `RespuestasFlujo`, `PantallaDescarte`, `FlujoOferta`, `flujoDiagnostico`, `flujoDe`, `secuenciaDe`, `leadDelContacto`, `leadDeLasPreguntas`, `leadDelAgendado`; `leadDelCelular` suma el 3.er argumento opcional. `PREGUNTAS`, `SECUENCIA`, `Paso`, `pasoTrasPlazo` sin cambios. Sin oferta ningún cuerpo trae la clave `oferta`; con `escritura` las respuestas van en `respuestasEscritura` |
| `src/lib/ofertas/escritura.ts` | M | `PREGUNTAS_ESCRITURA` y `flujoEscritura` (oferta, encabezado, etiqueta, preguntas, `calificarEscritura`, descarte con `descarteEscritura` y agenda) |
| `src/content/escritura.ts` | M | `flujo` (encabezado §12.2, etiqueta «Estudio o empresa», agenda §12.5) y `preguntas` (§12.3, forma `Pregunta<V>` de `landing.ts`); todo literal de §12 (la prueba de RF-45 lo vigila) |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/embudo-oferta.test.ts src/lib/lead.test.ts src/lib/ofertas/escritura.test.ts src/lib/escritura.test.ts src/lib/embudo.test.ts src/lib/calificacion.test.ts` → 6 archivos, 89 pruebas en verde. Suite completa: 33 archivos, 340 pruebas en verde. `pnpm typecheck` y `eslint` de los archivos tocados, sin errores.
- RF-46 · C1 → `src/lib/ofertas/escritura.test.ts` › «RF-46 · C1 · cada pregunta usa exactamente los valores de la tabla» (verde)
- RF-46 · C2 → `src/lib/ofertas/escritura.test.ts` › «RF-46 · C2 · títulos y etiquetas…» (verde)
- RF-46 · C3 → `src/lib/ofertas/escritura.test.ts` › «RF-46 · C3 · encabezado, empresa, agenda y calificación de la oferta» (verde)
- RF-46 · C4 → `src/lib/ofertas/escritura.test.ts` › «RF-46 · C4 · el descarte de la oferta no manda a Instagram» (verde)
- RF-46 · C5 → `src/lib/embudo-oferta.test.ts` › «RF-46 · C5 · sin oferta el flujo es el del Diagnóstico de hoy» (verde)
- RF-46 · C6 → `src/lib/embudo-oferta.test.ts` › «RF-46 · C6 · 7 pantallas y solo quien califica ve el celular» (verde)
- RF-46 · C7 → `src/lib/lead.test.ts` › «RF-46 · C7 · el flujo de escritura manda oferta en las 4 llamadas» (verde)
- RF-46 · C8 → `src/lib/lead.test.ts` › «RF-46 · C8 · el descartado de la oferta queda en preguntas con su motivo» (verde)
- RF-46 · C9 → `src/lib/lead.test.ts` › «RF-46 · C9 · sin oferta los 4 cuerpos son los de hoy» (verde)
- RF-46 · C10 → `src/lib/embudo-oferta.test.ts` › «RF-46 · C10 · el lead de la oferta sale con oferta y nunca bloquea» (verde)
- RF-46 · C11 → `src/lib/embudo-oferta.test.ts` › «RF-46 · C11 · Funnel toma todo del flujo y /empezar sigue igual» (verde)
- RF-46 · C12 → `git diff origin/dev...HEAD -- <los 9 archivos del Diagnóstico> ':(exclude).fabrica'` → 0 líneas (también 0 en la copia de trabajo); `src/lib/embudo.test.ts` y `src/lib/calificacion.test.ts` en verde dentro de la corrida de arriba
- RF-46 · C13 → `pnpm build` (lista `○ /escritura/empezar`), `PORT=3100 pnpm start`, 10 s y `curl` + `grep -c -F`: en `/escritura/empezar` = 1 cada uno de `<title>Agenda tu demo de Escritura en un clic` (sale «… · iapro»), «Son 30 minutos por videollamada, con tu propia matriz si quieres.», «Estudio o empresa», «¿A quién le enviamos la invitación?», «Paso 1 de 7» y `name="website"`; = 0 «Descubre qué tareas…» y «Diagnóstico gratuito · 30 minutos». En `/empezar` = 1 «Descubre qué tareas…» y `<title>Diagnóstico gratuito de automatización con IA`; = 0 «Estudio o empresa». Al final `pkill -f "next start"`
- RN-17 · C11 (bloque 2, que este bloque podía romper) → `grep -nE "lib/(supabase|hubspot|registroLead|proveedores)|process\.env|use client" src/lib/ofertas/escritura.ts` → vacío, código 1
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 74` → «Criterios estándar: CUMPLE». CE4: `base-vigente.mjs revisar` → «SIN PLANTILLAS», código 0

## Pendientes del aprobador (vuelta 2 o 3)
- Ninguno (vuelta 1).

## Desvíos
- **URL del SaaS del descarte «todavía no es el momento»** en `flujoEscritura`: sale de `publico.saasEscrituraUrl` y no de `NEXT_PUBLIC_SAAS_ESCRITURA_URL`. Causa: la spec del bloque 2 (RN-17 · C11) exige que `src/lib/ofertas/escritura.ts` no contenga `process.env`, y `enlaces-saas.ts` (donde vive la lectura de la variable) no está en §4 de esta spec, así que no exporté un ayudante sin argumento. Efecto: si alguna vez se define la variable pública, la landing la usa y este botón no. Hoy la variable no hace falta (el valor de `publico.ts` es el de la Spec). Lo junta INT-1 (P2 de INT-1 ya propone igualar los enlaces de prueba con `enlacePruebaEscritura`).
- `FlujoOferta.calificar` se declara como método (bivariante) para que `calificar` (respuestas del Diagnóstico) y `calificarEscritura` (de la oferta) entren en el mismo tipo sin `any`; las respuestas viajan como `RespuestasFlujo` y `leadDeLasPreguntas` las tipa al armar el cuerpo (el servidor las valida con zod).
- `secuenciaDe` devuelve `readonly string[]` y el estado de `Funnel` es una cadena: las claves de las preguntas cambian por oferta. El tipo `Paso` exportado no cambia.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- `enlaces-saas.ts` podría exportar la URL del SaaS ya resuelta (sin argumento) para que el descarte de la oferta respete `NEXT_PUBLIC_SAAS_ESCRITURA_URL` como la landing; queda para INT-1.
