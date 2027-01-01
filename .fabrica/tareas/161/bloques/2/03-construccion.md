# Construcción · tarea 161 · bloque 2/5 (RF-92) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/supabase.ts | M | `EstadoSalud.cuerpo` declara `commit: string`; helper privado `commitDesplegado` lee `env.RAILWAY_GIT_COMMIT_SHA` y devuelve `"desconocido"` si falta o es vacío/solo espacios (S3); `estadoSalud` lo pone en sus tres respuestas (`sin_configurar`, `ok`, `error`) sin cambiar el `status` ni `ok`/`supabase`. El hash va tal cual (S5) y ninguna otra variable del `env` entra al cuerpo |

`src/app/api/salud/route.ts` no se tocó (§3 NO): ya pasa `process.env` tras `await connection()` y compila igual.

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/supabase.test.ts src/lib/supabase-despierto.test.ts src/lib/fin-de-linea.test.ts` → 3 archivos, 28/28.
- C1 → src/lib/supabase.test.ts › «C1 · salud trae el commit cuando la variable está»
- C2 → src/lib/supabase.test.ts › «C2 · sin la variable dice desconocido y el resto no cambia» (y los tres casos ajustados de «estadoSalud (tarea 119)»)
- C3 → src/lib/supabase.test.ts › «C3 · con el commit, todo lo que no es ok sigue en 503»
- C4 → src/lib/supabase.test.ts › «C4 · una variable vacía dice desconocido»
- C5 → src/lib/supabase.test.ts › «C5 · el cuerpo solo trae ok, supabase y commit»
- C6 → `pnpm typecheck` sin errores (incluye `next typegen`; la ruta compila sin cambios)

Además: `eslint src/lib/supabase.ts` sin avisos y `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/161/01-spec.md` → 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- `docs/brain/infra-y-cuentas.md` §3 muestra un ejemplo del cuerpo de `/api/salud` sin `commit`: lo actualiza el bibliotecario (spec §3 NO).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
