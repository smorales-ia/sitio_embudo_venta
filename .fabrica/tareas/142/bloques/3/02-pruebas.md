# Pruebas · tarea 142 · bloque 3/6 «publicar: rutas y workflow» (RF-58)

Archivos: `src/lib/publicaciones.test.ts` (nuevo), `src/lib/publicaciones-n8n.test.ts` (nuevo) y
`src/lib/n8n-sin-negocio.test.ts` (una línea en la lista de «C1»). `fetch`, `httpRequest`, espera, reloj y logger
simulados; datos inventados.

## Cn → test

«M1» = `Cannot find package '@/lib/publicaciones'` · «M2» = `Cannot find module '../../n8n/codigo/publicaciones.mjs'`
(módulos que la spec manda crear; el archivo entero falla al importar).

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `publicaciones.test.ts` | `C1 · 503 sin configuración` | M1 |
| C2 | `publicaciones.test.ts` | `C2 · 401 sin firma válida` | M1 |
| C3 | `publicaciones.test.ts` | `C3 · entrega solo las programadas vencidas` | M1 |
| C4 | `publicaciones.test.ts` | `C4 · una publicación sin video ni texto no se entrega` | M1 |
| C5 | `publicaciones.test.ts` | `C5 · linkedin sin app queda asistida y avisa` | M1 |
| C6 | `publicaciones.test.ts` | `C6 · sin EMAIL_AVISOS_DUENO queda asistida y el aviso en los logs` | M1 |
| C7 | `publicaciones.test.ts` | `C7 · si la cola falla la fila espera y el reintento la cierra` | M1 |
| C8 | `publicaciones.test.ts` | `C8 · Supabase caído responde 502` | M1 |
| C9 | `publicaciones.test.ts` | `C9 · hecha guarda id_externo` | M1 |
| C10 | `publicaciones.test.ts` | `C10 · un error de Meta deja la publicación fallida` | M1 |
| C11 | `publicaciones.test.ts` | `C11 · hecha es idempotente y valida el cuerpo` | M1 |
| C12 | `publicaciones.test.ts` | `C12 · publicada sin guardar deja rastro con los ids` | M1 |
| C13 | `publicaciones.test.ts` | `C13 · los rótulos del aviso salen de publicaciones.md` | M1 |
| C15 | `publicaciones-n8n.test.ts` | `C15 · copia idéntica del JSON, cada hora` | M2 |
| C16 | `publicaciones-n8n.test.ts` | `C16 · firma igual que la app y usa solo el token de Meta` | M2 |
| C17 | `publicaciones-n8n.test.ts` | `C17 · publica el video de Facebook y confirma su id` · `C17 · el nodo corre como en n8n, con sus variables` | M2 |
| C18 | `publicaciones-n8n.test.ts` | `C18 · el Reel pasa por contenedor, espera y publicar` | M2 |
| C19 | `publicaciones-n8n.test.ts` | `C19 · un fallo de Meta se confirma con error y sigue con la otra` | M2 |
| C20 | `publicaciones-n8n.test.ts` | `C20 · una confirmación perdida termina la pasada en error` | M2 |
| C21 | `n8n-sin-negocio.test.ts` | `C1 · recorre todos los workflows…` (C2, C5, C9 y C10 de ese archivo completan el criterio) | `expected [ 'embudo-crm-etapas.json', …(4) ] to include 'embudo-publicaciones.json'` |

## Comando y resumen

`pnpm exec vitest run src/lib/publicaciones.test.ts src/lib/publicaciones-n8n.test.ts src/lib/n8n-sin-negocio.test.ts`
→ 3 archivos fallidos · 1 caso fallido, 10 pasados · los 2 archivos nuevos no cargan (M1, M2; 0 casos corridos).

`pnpm typecheck` → 2 errores, los dos `TS2307` de M1 y M2; se van al crear los módulos (incluido
`n8n/codigo/publicaciones.d.mts`).

Que se pueden cumplir: en una copia del scratchpad, con una implementación de ensayo (no entregada), los 31 casos de
los tres archivos pasan y `tsc` no reporta errores de `publicaciones`.

## Cn sin test

- **C14** (Route Handlers delgados): la spec lo verifica con comandos, no con vitest:
  - `grep -n "request.text()\|x-iapro-firma\|N8N_HMAC_SECRET\|leerConfigSupabase" src/app/api/publicaciones/pendientes/route.ts src/app/api/publicaciones/hecha/route.ts`
  - `grep -c "EMAIL_AVISOS_DUENO" src/app/api/publicaciones/pendientes/route.ts` → `1`
  - `grep -c "export const runtime" src/app/api/publicaciones/pendientes/route.ts src/app/api/publicaciones/hecha/route.ts` → `0` en cada uno
- CE1 a CE3 los mide `node scripts/fabrica/alcance.mjs verificar 142`.

## Nombres que la spec no fijaba y los tests fijan (para el constructor)

- `src/lib/publicaciones.ts`: `manejarPendientesPublicaciones({ cuerpo, firma, secreto, supabase, emailDueno, ahora,
  fetchImpl, sleep, logger })` y `manejarPublicacionHecha` (lo mismo sin `emailDueno`); devuelven `RespuestaRuta`.
- Bloque puro: `firmar(crypto, cuerpo, secreto, ahoraMs)` · `videoFacebook(publicacion)` ·
  `contenedorInstagram(cuentaIg, publicacion)` · `publicarInstagram(cuentaIg, contenedorId)`, los tres últimos con
  `{ ruta, cuerpo }` · `pasadaPublicaciones({ httpRequest, crypto, app, secreto, token, ahoraMs, esperar })`.
  Las firmas de las llamadas usan `ahoraMs`; `esperar(ms)` entra por parámetro y el nodo pasa la suya.
- Peticiones de n8n: la query va en la `url` (no en `qs`); el cuerpo hacia la app es texto (`""` en `pendientes`;
  `{"id":…,"idExterno":…}` o `{"id":…,"error":…}`, en ese orden de claves).
- Aviso: `carga` debe pasar `armarSalida` (`destinatario`, `asunto`, `html`, `texto`); cada rótulo abre su línea en
  `texto` como `Rótulo: valor` y aparece en `html`; `src/content/publicaciones.ts` contiene los cuatro rótulos y
  «Publicación asistida en LinkedIn · » escritos tal cual.

## Candado

- `src/lib/publicaciones.test.ts`
- `src/lib/publicaciones-n8n.test.ts`
- `src/lib/n8n-sin-negocio.test.ts`
