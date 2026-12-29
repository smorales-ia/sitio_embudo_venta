# Pruebas · tarea 142 · bloque 5/6 «purga a 90 días y aviso de LinkedIn» (RN-23)

`fetch`, espera, reloj, logger y `httpRequest` simulados; datos y secretos inventados. Nunca red real.

## Cn → test

Todos los nombres empiezan con `RN-23 · `. «M» = `Cannot find package '@/lib/interacciones'` (módulo que la spec manda
crear).

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/interacciones.test.ts` | `C1 · la fila de interacciones solo lleva los campos permitidos` | M |
| C2 | `src/lib/social.test.ts` | `C2 · no guarda más campos que los permitidos` | `expected '…social.ts…' to contain 'filaInteraccion'` |
| C3 | `src/lib/social.test.ts` | `C3 · solo se escribe a quien escribió primero` | pasa desde ya (guardia) |
| C4 | `src/lib/social.test.ts` | `C4 · una reacción no es escribir primero: no se guarda ni se responde nada` | pasa desde ya (guardia) |
| C5 | `src/lib/social.test.ts` | `C5 · ningún texto de social.ts pide un dato personal` | pasa desde ya (guardia) |
| C6 | `src/lib/interacciones.test.ts` | `C6 · la purga llama a interacciones_purgar y responde cuántas borró` | M |
| C7 | `src/lib/interacciones.test.ts` | `C7 · 401 con firma inválida y sin tocar Supabase` | M |
| C8 | `src/lib/interacciones.test.ts` | `C8 · 503 sin secreto o sin Supabase` | M |
| C9 | `src/lib/interacciones.test.ts` | `C9 · 502 si Supabase falla, sin reintentar un 404` | M |
| C10 | `src/lib/interacciones.test.ts` | `C10 · la ruta firmada delega en manejarPurgaInteracciones` | `manejarPurgaInteracciones: expected '' to contain …` (la ruta no existe) |
| C11 | `src/lib/salidas-n8n.test.ts` | `C11 · embudo-salidas llama a la purga una vez al día sin decidir nada` | `expected [ … ] to have a length of 2 but got 1` |
| C12 | `src/lib/salidas-n8n.test.ts` | `C12 · el nodo de purga firma, llama y falla si la app no responde ok` | `expected '' not to be ''` (el nodo no existe) |
| C14 | `src/lib/interacciones.test.ts` | `C14 · el diseño dice quién llama la purga y que pasa a pg_cron cuando exista` | `§15` sin `embudo-salidas … una vez al día` ni la ruta |
| C15 | `src/lib/interacciones.test.ts` | `C15 · el paso de Meta pide la política publicada antes del webhook` | la fila de Meta no trae `Antes de suscribir el webhook` |

## Comando y resumen

`pnpm exec vitest run src/lib/interacciones.test.ts src/lib/social.test.ts src/lib/salidas-n8n.test.ts`
→ 3 archivos en rojo · **11 fallidos, 31 pasados** (42). Fallan C1, C2, C6 a C12, C14 y C15.

- `pnpm typecheck` en verde; `eslint` de los tres archivos sin avisos.
- Ensayo en el scratchpad (implementación y workflow de mentira, fuera del repo): C1, C6 a C9, C11 y C12 pasan, así
  que los simulacros están bien armados. C10, C14 y C15 siguieron en rojo porque el ensayo no trae la ruta ni los documentos.

## Para el constructor

- Las dependencias de `manejarPurgaInteracciones` se llaman como las de las rutas de la cola: `cuerpo`, `firma`,
  `secreto`, `supabase`, `ahora`, `fetchImpl`, `sleep`, `logger`.
- El logger recibe un solo argumento: el JSON. C8 y C9 esperan exactamente una línea en `error`; C6, una en `log`.
- C11 toma los disparos y los nodos Code en el orden del arreglo `nodes`: los nuevos van **después** de los de hoy.
- C12 ejecuta el `jsCode` con un `require` que solo entrega `crypto`, y espera `[{ json: { borradas } }]`.
- El nodo nuevo no puede contener `90`, `days`, `rpc/` ni `supabase`, tampoco en sus comentarios.

## Cn sin test

- **C13:** es una verificación por comando, no un caso nuevo:
  `pnpm vitest run src/lib/salidas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/integracion-cerebro.test.ts`
  (todo en verde al terminar la construcción; hoy solo fallan C11 y C12).
- C3, C4 y C5 tienen test pero no nacen en rojo: el bloque 4 ya cumple esos comportamientos.

## Candado

- `src/lib/interacciones.test.ts` (nuevo)
- `src/lib/social.test.ts` (se agrega el bloque «RN-23 · comentarios y mensajes»; lo anterior, sin cambios)
- `src/lib/salidas-n8n.test.ts` (se agrega el bloque de la purga; lo anterior, sin cambios)
