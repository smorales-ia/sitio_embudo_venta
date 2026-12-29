# Pruebas · tarea 142 · bloque 4/6 «respuesta automática de Meta» (RF-59)

Archivo: `src/lib/social.test.ts` (nuevo, 23 casos). `fetch`, espera, reloj y logger simulados; datos y secretos
inventados.

## Cn → test

Todos en `src/lib/social.test.ts`. «M» = `Cannot find package '@/content/social'` (módulo que la spec manda crear; hoy
el archivo entero falla al importar, también `@/lib/social`).

| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · reto de verificación` | M |
| C2 | `C2 · token de verificación equivocado responde 403` | M |
| C3 | `C3 · sin META_VERIFY_TOKEN responde 503` | M |
| C4 | `C4 · sin META_APP_SECRET responde 503` | M |
| C5 | `C5 · 401 con firma inválida` | M |
| C6 | `C6 · sin Supabase responde 503` | M |
| C7 | `C7 · cuerpo ilegible 400 y desconocido 200 sin escribir` | M |
| C8 | `C8 · comentario en publicación nuestra encola respuesta y DM con sus UTM` | M |
| C9 | `C9 · comentario de Facebook encola respuesta y DM con fb_dm` | M |
| C10 | `C10 · la palabra clave ESCRITURA sin mayúsculas, tildes ni signos` | M |
| C11 | `C11 · comentario sin ESCRITURA se registra y no se responde` | M |
| C12 | `C12 · mensaje directo responde con el enlace` | M |
| C13 | `C13 · cuenta propia, publicación ajena y repetido no hacen nada` | M |
| C14 | `C14 · RO-06 · fallo en cada escritura y reintento sin duplicar` | M |
| C15 | `C15 · Supabase caído responde 502 y el log no trae datos de la persona` | M |
| C16 | `C16 · RN-23 · no guarda más campos que los permitidos` | M |
| C17 | `C17 · más de 60 eventos por minuto se acusan con 200 y se descartan` | M |
| C18 | `C18 · responde a cualquier hora` | M |
| C19 | `C19 · cada texto de social.ts está tal cual en el documento` | M |
| C20 | `C20 · la ruta lee el cuerpo crudo y los secretos del servidor` | M · en el ensayo: `ENOENT … src/app/api/social/meta/route.ts` |
| C21 | `C21 · sin hosts de Meta ni token de página en la app` (+ `n8n-sin-negocio.test.ts`, hoy 11 en verde) | M · en el ensayo: `ENOENT … src/lib/social.ts` |
| C22 | `C22 · /escritura tiene og:image` | M · en el ensayo: `metadataBase: expected 'export const metadata…' to contain 'metadataBase'` |
| C23 | `C23 · publicaciones.md §2 dice lo mismo que el código` | M · en el ensayo **pasa**: el documento ya está corregido |

## Comando y resumen

`pnpm exec vitest run src/lib/social.test.ts src/lib/n8n-sin-negocio.test.ts`
→ 1 archivo fallido (`social.test.ts`, no carga: M, 0 casos corridos) · 1 pasado · 11 casos pasados.

`pnpm typecheck` → 2 errores, los dos `TS2307` (`@/content/social` y `@/lib/social`); se van al crear los módulos.

Ensayo para ver las aserciones: el mismo test con un `social.ts` desechable en el scratchpad (alias de vitest, sin tocar
la app) → 20 pasan y 3 fallan (C20, C21, C22: falta la ruta, `src/lib/social.ts` y el `og:image`). `eslint` y `tsc`
sobre el test, con ese ensayo, sin errores.

## Cn sin test

Ninguno de C1 a C23. CE1 a CE3 los mide `node scripts/fabrica/alcance.mjs verificar 142`.

## Para el constructor

- **C23 ya está hecho:** `docs/embudo-escritura/publicaciones.md` §2 ya dice lo que pide R7. La fila de §4 «Solo §2»
  no exige cambios.
- Nombres que la spec no fijaba y el test fija:
  - `manejarVerificacionMeta({ parametros: URLSearchParams, tokenVerificacion, logger })` → `{ status, body: string }`
    (el `body` de 200 es el reto tal cual); puede ser síncrona o `Promise`.
  - `manejarWebhookMeta({ cuerpo, firma, secreto, supabase, limitador, ahora, fetchImpl, sleep, logger })` →
    `{ status, body }`; 200 con `{ ok: true }` para un cuerpo desconocido. `limitador` es lo que devuelve
    `crearLimitador()`.
  - `contienePalabraClave(texto)` · `enlaceDm(red: "instagram" | "facebook", utmContent)`.
- Logs: una línea JSON por llamada al logger (`evento`, y `falta` o `descartados`).
- Cuerpo de cada salida: exactamente `destino`, `tipo`, `clave`, `carga` (sin `lead_id`). El de `interacciones`: las
  nueve claves de C16, también en un mensaje directo (`nombre_mostrado` y `publicacion_id` pueden ir en `null`).
- El Supabase simulado filtra por `id_externo=eq.<id>` (`interacciones`) y por `red=eq.<red>` e `id_externo=eq.<id>`
  (`publicaciones`).

## Candado

- `src/lib/social.test.ts`
