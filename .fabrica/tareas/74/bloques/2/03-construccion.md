# Construcción · tarea 74 · bloque 2/7 (RN-17) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/ofertas/escritura.ts | A | `calificarEscritura(respuestas): Resultado` con las reglas de RN-17 (rol `otro` gana; `mutuarias = no` → no es para ti; `operaciones = ninguna` o `plazo = explorando` → no es el momento; lo demás califica) y `descarteEscritura(resultado, saasUrl)`, que devuelve las props de `DiscardScreen` (`/escritura/videos` o `<saasUrl sin «/» final>/crear-cuenta`). Reutiliza `Resultado` de `src/lib/calificacion.ts` y `RespuestasEscritura` de `src/lib/lead.ts`; lógica pura, sin servidor ni variables. |
| src/content/escritura.ts | M | Agrega `descarte.noEsParaTi` y `descarte.noEsMomento` (`{ titulo, texto, boton }`, misma forma que `descarte` de `landing.ts`), literales del diseño §12.4. El bloque 1 no los había dejado. |
| src/config/publico.ts | — | Sin cambio: `saasEscrituraUrl: "https://juridico.iapro.cl"` ya lo agregó el bloque 1 (la spec lo pide solo «si no está»). |

## Criterios → test que lo cubre
- RN-17 · C1 → src/lib/ofertas/escritura.test.ts › «C1 · otro gana» (verde)
- RN-17 · C2 → › «C2 · no hago escrituras descarta» (verde)
- RN-17 · C3 → › «C3 · ninguna o mirando es no es momento» (verde)
- RN-17 · C4 → › «C4 · lo demás califica» (verde; 48 de 180 califican)
- RN-17 · C5 → › «C5 · el descartado queda en Supabase y en el CRM con paso preguntas y su motivo» (verde; sin tocar `lead.ts`, `supabase.ts` ni `hubspot.ts`)
- RN-17 · C6 → › «C6 · los textos de descarte están tal cual en §12.4» (verde)
- RN-17 · C7 → › «C7 · no es para ti lleva a los videos» (verde)
- RN-17 · C8 → › «C8 · no es el momento lleva a la prueba gratis» (verde)
- RN-17 · C9 → › «C9 · el descarte de la oferta no lleva a Instagram» (verde)
- RN-17 · C10 → › «C10 · la URL del SaaS por defecto es la de la Spec» (verde)
- RN-17 · C11 → `grep -nE "lib/(supabase|hubspot|registroLead|proveedores)|process\.env|use client" src/lib/ofertas/escritura.ts`: salida vacía, código 1.
- RN-17 · C12 → `pnpm exec vitest run src/lib/calificacion.test.ts src/lib/embudo.test.ts src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/hubspot.test.ts`: Test Files 5 passed (5) · Tests 83 passed (83).

Verificación local: `pnpm exec vitest run src/lib/ofertas/escritura.test.ts src/lib/escritura.test.ts src/lib/sitio.test.ts` → Test Files 3 passed (3) · Tests 35 passed (35) (incluye la prueba de RF-45 que compara cada texto de `src/content/escritura.ts` con §12). `pnpm typecheck` sin errores; `eslint` de los dos archivos sin avisos. `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/74/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Nota: `descarteEscritura` no reutiliza `urlSaasEscritura` de `src/lib/enlaces-saas.ts` (bloque 1) porque ese módulo lee `process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL` y la spec exige que `src/lib/ofertas/escritura.ts` no lea variables; el recorte de la «/» final es una línea. Si INT-1 iguala los destinos de «Probar gratis 14 días» (tanda.md, INT-1 · P2), el lugar natural es que quien llama pase a `descarteEscritura` la base ya resuelta por `urlSaasEscritura`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
