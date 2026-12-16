# Construcción · tarea 74 · bloque 7/7 · INT-1 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/enlaces-saas.ts` | M | exporta `SAAS_ESCRITURA_URL = urlSaasEscritura(SAAS_ESCRITURA_ENV)`: la URL del SaaS ya resuelta, con la prioridad de `NEXT_PUBLIC_SAAS_ESCRITURA_URL` (Spec RF-54). Reutiliza `urlSaasEscritura` y la constante que ya leía la variable; `enlacePruebaEscritura` y `enlacePreciosEscritura` no cambian (RF-45 · C5 a C7) |
| `src/lib/ofertas/escritura.ts` | M | `flujoEscritura.descarte` toma `SAAS_ESCRITURA_URL` de `enlaces-saas.ts` en vez de `publico.saasEscrituraUrl`; el archivo sigue sin `process.env` (RN-17 · C11). `descarteEscritura` no cambia (RN-17 · C8 sigue igual) |

Filas condicionales de §4 sin usar (sus criterios estaban en verde): `supabase/migrations/20261216120000_lead_por_email.sql`
(C12), `src/lib/calendly-webhook.ts` (C7, C8, C10, C11) y `src/app/escritura/gracias/page.tsx` (C15: ya usaba
`urlSaasEscritura(process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL)` desde el bloque 6). Ningún archivo de test tocado.

## Criterios → test que lo cubre
Estado inicial medido: `pnpm exec vitest run src/lib/integracion-escritura.test.ts` → 1 failed | 13 passed, solo C15 y
por la razón de `02-pruebas.md` (el descarte daba `https://juridico.iapro.cl/crear-cuenta` con la variable pública puesta).
Tras el cambio: 14/14 en verde. Suite completa `pnpm exec vitest run` → 36 archivos, 402 pasados. `pnpm typecheck` sin
errores; eslint de los 2 archivos sin problemas; `pnpm build` sale 0; `pnpm brain:check` sin errores (3 avisos de tamaño en
`.claude/agents/`, ya estaban); `node scripts/fabrica/alcance.mjs verificar 74` CUMPLE (CE1, CE2, CE3);
`base-vigente.mjs revisar --spec` sale 0 (sin plantillas).
- C1 → `src/lib/integracion-escritura.test.ts` › «C1 · del menú a gracias, cada pieza lleva a la siguiente» (verde)
- C2 → idem › «C2 · la agenda de cada oferta muestra los mismos textos en el flujo y en ScheduleStep» (verde)
- C3 → comandos de la spec tras `pnpm build`, con `PORT=3100 pnpm start` y 10 s de espera: `/`, `/escritura`,
  `/escritura/empezar`, `/escritura/gracias` y `/empezar` responden `200`; `grep -c`: `/` `href="/escritura"` = 1;
  `/escritura` el enlace con `&amp;` = 1 y «Agendar una demo de 30 minutos» = 1; `/escritura/empezar` «Paso 1 de 7» = 1 y
  «Estudio o empresa» = 1; `/escritura/gracias` «Listo, tu demo está agendada» = 1, «Probar gratis 14 días mientras
  esperas» = 1 y `<iframe` = 0; `/empezar` «Descubre qué tareas de tu empresa puede hacer la IA por ti» = 1 y «Estudio o
  empresa» = 0. Al final `pkill -f "next start"` (solo el proceso arrancado)
- C4 → idem › «C4 · sin firma o sin secreto nadie toca Supabase, HubSpot ni la cola» (verde)
- C5 → idem › «C5 · ninguna pieza del navegador importa el servidor ni lee un secreto» (verde; `ofertas/escritura.ts`
  importa ahora `@/lib/enlaces-saas`, que no está en la lista del servidor y solo lee `NEXT_PUBLIC_*`)
- C6 → idem › «C6 · el flujo de la oferta deja un lead escritura completo» (verde)
- C7 → idem › «C7 · la reserva guarda la cita, avanza la etapa y encola negocio y avisos» (verde)
- C8 → idem › «C8 · el mismo aviso de Calendly dos veces no duplica nada» (verde)
- C9 → idem › «C9 · la cita guardada hace que el recordatorio salga con los textos de la demo» (verde)
- C10 → idem › «C10 · la reprogramación cambia la cita sin retroceder la etapa ni avisar cancelación» (verde)
- C11 → idem › «C11 · la cancelación vuelve a calificado, avisa al dueño y apaga el recordatorio» (verde)
- C12 → idem › «C12 · cada columna que la tanda usa existe y lead_por_email trae lo que leen los avisos» (verde)
- C13 → idem › «C13 · los avisos llevan lo que la persona respondió en el flujo» (verde)
- C14 → idem › «C14 · cada aviso encolado se puede entregar como correo» (verde)
- C15 → idem › «C15 · los tres botones de prueba gratis usan la misma URL del SaaS sin datos personales» (rojo → verde)
- C16 → `pnpm vitest run` de los 12 archivos de la spec → Test Files 12 passed (12) · Tests 170 passed (170), código 0

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Nota: con la variable pública puesta, el descarte va a `<variable>/crear-cuenta` sin `origen` ni UTM, como fija
  RN-17 · C8; igualarlo con `enlacePruebaEscritura` de la landing es la pregunta P2 de la spec (decisión de Sergio), no se tocó.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
