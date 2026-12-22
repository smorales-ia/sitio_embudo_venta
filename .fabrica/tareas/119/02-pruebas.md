# Pruebas · tarea 119 (vuelta 0)

## Cn -> test
| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/supabase.test.ts` | C1 · sin configuración responde 503 sin llamar a Supabase | `TypeError: estadoSalud is not a function` |
| C2 | `src/lib/supabase.test.ts` | C2 · Supabase responde: 200 ok | `TypeError: estadoSalud is not a function` |
| C3 | `src/lib/supabase.test.ts` | C3 · Supabase no responde o sin red: 503 error | `TypeError: estadoSalud is not a function` |
| C5 | `src/lib/supabase-despierto.test.ts` | C5 · tres nodos, cada día a las 8:00 de Chile, inactivo | `expected [ …(5) ] to deeply equal [ …(3) ]` |
| C6 | `src/lib/supabase-despierto.test.ts` | C6 · el ping a /api/salud avisa solo por su salida de error | **pasa hoy** (el nodo ya cumple; queda como guardia de regresión) |
| C7 | `src/lib/supabase-despierto.test.ts` | C7 · solo el embudo, sin decisiones ni secretos | `iapro-dev: expected '…' not to contain 'iapro-dev'` |
| C8 | `src/lib/supabase-despierto.test.ts` | C8 · el correo dice qué pasó, la hora de Chile y qué hacer | `@iapro.cl: expected '…' to contain '@iapro.cl'` |

## Comandos corridos
- `pnpm exec vitest run src/lib/supabase.test.ts src/lib/supabase-despierto.test.ts` -> 14 pasados, 6 fallidos
  (C1, C2, C3, C5, C7, C8). Pasan C6 y los casos previos de `supabase.test.ts`.
- `pnpm typecheck` -> un solo error, esperado:
  `src/lib/supabase.test.ts(5,3): error TS2305: Module '"@/lib/supabase"' has no exported member 'estadoSalud'.`
  Se cierra cuando exista la función que la spec §3 crea.
- `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` -> 11 pasados (base para C9).

## Cn sin test vitest (se verifican con su comando de la spec §5)
| Cn | Motivo | Comando | Hoy | Se espera |
|---|---|---|---|---|
| C4 | `connection()` no corre fuera de una petición de Next.js | cinco `grep -c` sobre `src/app/api/salud/route.ts` (`estadoSalud(process.env)`, `Response.json(`, `no-store`, `await connection()`, `Railway`) | 0 · 2 · 1 · 1 · 1 | 1 · 1 · 1 · 1 · 0 |
| C9 | Es un diff vacío más una guardia que ya existe | `git diff origin/dev...HEAD --stat -- src/lib/n8n-sin-negocio.test.ts ':(exclude).fabrica'` y `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` | guardia en verde | sin salida y verde |
| C10 | Documento; la spec lo mide con `grep` | los `grep` de C10 sobre `infra/n8n/README.md` | 9 · 0 · 0 · 0; `Import from File` en la línea 93; sin línea `apaga.*cron` | 0 · >=1 · >=1 · >=1; importar antes que apagar |
| C11 | Documento; la spec lo mide con `grep` | los `grep` de C11 sobre `docs/brain/infra-y-cuentas.md` | el primero imprime 4; no hay fila de tabla `supabase-despierto` | 0 y las tres filas con `8:00`, `n8n` y `503` |

## Notas para el constructor
- C7 prohíbe la cadena `supabase.co`, que también está dentro de `supabase.com`: el correo no puede llevar el enlace
  al panel.
- C5 compara los nodos en este orden: disparo, ping, aviso.
- La prueba anterior del flujo (`iapro-dev`, `iapro-qa`) se reescribió entera, como pide la spec §3.

## Candado
- `src/lib/supabase.test.ts`
- `src/lib/supabase-despierto.test.ts`
