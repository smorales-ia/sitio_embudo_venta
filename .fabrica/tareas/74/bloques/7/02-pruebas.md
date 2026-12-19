# Pruebas en rojo · tarea 74 · bloque 7/7 · INT-1 (integración de la tanda B)

## Casos

Archivo único: `src/lib/integracion-escritura.test.ts` (Supabase y HubSpot en memoria, `fetch` simulado, reloj con `Date` falso).

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/integracion-escritura.test.ts` | C1 · del menú a gracias, cada pieza lleva a la siguiente | pasa (los bloques 1 a 6 ya calzan) |
| C2 | idem | C2 · la agenda de cada oferta muestra los mismos textos en el flujo y en ScheduleStep | pasa |
| C4 | idem | C4 · sin firma o sin secreto nadie toca Supabase, HubSpot ni la cola | pasa |
| C5 | idem | C5 · ninguna pieza del navegador importa el servidor ni lee un secreto | pasa |
| C6 | idem | C6 · el flujo de la oferta deja un lead escritura completo | pasa |
| C7 | idem | C7 · la reserva guarda la cita, avanza la etapa y encola negocio y avisos | pasa |
| C8 | idem | C8 · el mismo aviso de Calendly dos veces no duplica nada | pasa |
| C9 | idem | C9 · la cita guardada hace que el recordatorio salga con los textos de la demo | pasa |
| C10 | idem | C10 · la reprogramación cambia la cita sin retroceder la etapa ni avisar cancelación | pasa |
| C11 | idem | C11 · la cancelación vuelve a calificado, avisa al dueño y apaga el recordatorio | pasa |
| C12 | idem | C12 · cada columna que la tanda usa existe y lead_por_email trae lo que leen los avisos | pasa |
| C13 | idem | C13 · los avisos llevan lo que la persona respondió en el flujo | pasa |
| C14 | idem | C14 · cada aviso encolado se puede entregar como correo | pasa |
| C15 | idem | C15 · los tres botones de prueba gratis usan la misma URL del SaaS sin datos personales | `AssertionError: el descarte usa la URL del SaaS con la variable pública: expected 'https://juridico.iapro.cl/crear-cuenta' to match /^https:\/\/saas\.ejemplo\.cl\/crear-cuenta/` |

Es una integración sobre bloques ya construidos: 13 casos pasan en verde de entrada y solo C15 queda en rojo, por la razón correcta (el descarte «todavía no es el momento» toma `publico.saasEscrituraUrl` y no la variable pública `NEXT_PUBLIC_SAAS_ESCRITURA_URL`; es la fila condicional de `src/lib/ofertas/escritura.ts` y `src/lib/enlaces-saas.ts` de §4).

## Comando y resumen

`pnpm exec vitest run src/lib/integracion-escritura.test.ts` → Test Files 1 failed · Tests 1 failed | 13 passed (14).
`pnpm typecheck` → sin errores.

## Cn sin test en vitest

- **C3** (build y las 5 páginas con 200): las páginas y `Funnel` no se montan en el ambiente node. Comando de verificación, tal como lo fija la spec: `pnpm build`; `PORT=3100 pnpm start` en segundo plano; esperar 10 s; `curl -s` de `/`, `/escritura`, `/escritura/empezar`, `/escritura/gracias` y `/empezar` (y `curl -s -o /dev/null -w "%{http_code}"` de cada una); `grep -c` de los textos de la lista; al final `pkill -f "next start"` (solo el proceso que se arrancó).
- **C16** (corrida conjunta): es el comando `pnpm vitest run src/lib/escritura.test.ts src/lib/ofertas/escritura.test.ts src/lib/sitio.test.ts src/lib/calendly.test.ts src/lib/calendly-webhook.test.ts src/lib/recordatorios.test.ts src/lib/lead.test.ts src/lib/embudo.test.ts src/lib/embudo-oferta.test.ts src/lib/avisos.test.ts src/lib/migracion-lead-por-email.test.ts src/lib/integracion-escritura.test.ts`; no se escribe como caso (lo corre el gate y el constructor al cerrar C15).

## Notas sobre el doble en memoria

- El modelo de Supabase entiende además `gte.`/`lte.` (los filtros de hora de `recordatorios.ts`) y `or=(…)` (el avance de etapa de RF-47), que la spec no lista pero el código real usa; un filtro que no conoce hace fallar la prueba con su nombre (`afterEach` revisa `fallosDelModelo`).
- En C12 el parámetro `or` no se cuenta como columna: se cuentan las columnas de sus términos (`etapa_venta`).
- Aviso de redacción (sin cambio): C4 hace antes, como gemelo de presencia, una llamada firmada a la ruta de recordatorios y luego reinicia el estado en memoria para que C6 parta vacío.

## Candado

Archivos de test creados o tocados (el constructor no puede editarlos):
- `src/lib/integracion-escritura.test.ts`
