# Construcción · tarea 142 · bloque 3/6 (RF-58) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/publicaciones.ts` | A | `manejarPendientesPublicaciones` y `manejarPublicacionHecha`. Entrada: secreto → firma sobre el cuerpo crudo (`verificarFirma`) → Supabase, en el orden de `salidas.ts`. Lee las `programada` vencidas (`estado=eq.programada`, `programada_para=lte.<ahora>`, `order=programada_para.asc`, `limit=MAX_SALIDAS_POR_PASADA`) y vuelve a filtrar en la app. IG/FB salen como `{ id, red, video, texto }`; sin `video` https o sin `texto`, log `publicacion_incompleta` con los nombres de los campos. LinkedIn: primero `encolarSalida` (correo, `aviso_publicacion`, clave `aviso_publicacion:<id>`), después `PATCH` a `asistida`; sin `EMAIL_AVISOS_DUENO`, log `publicacion_aviso_sin_destinatario` y `asistida`; si la cola falla, la fila sigue `programada` (RO-06). `hecha`: zod (uuid, exactamente uno de `idExterno`/`error`), lectura del estado, `PATCH` con `estado=eq.programada` a `publicada` (con `id_externo` y `publicada_en`) o `fallida` (error recortado a 1000 en el log); 404, 400 y 502 con `publicacion_sin_guardar` (RO-04). Reutiliza `pedirSupabase`, `encolarSalida`, `MAX_SALIDAS_POR_PASADA`, `verificarFirma`, `RespuestaRuta`, `diaChile` y `horaChile` |
| `src/content/publicaciones.ts` | A | Asunto (supuesto S1), los 4 rótulos de `publicaciones.md` §1 tal cual y `armarAvisoPublicacionAsistida` (texto «Rótulo: valor» por línea y HTML con `escapar` de `email-s1.ts`) |
| `src/app/api/publicaciones/pendientes/route.ts` | A | Route Handler delgado, igual a `api/salidas/pendientes`; lee `EMAIL_AVISOS_DUENO` (una sola mención) |
| `src/app/api/publicaciones/hecha/route.ts` | A | Route Handler delgado, igual a `api/salidas/hecha` |
| `n8n/codigo/publicaciones.mjs` | A | Bloque puro: `firmar`, `videoFacebook`, `contenedorInstagram`, `publicarInstagram`, `pasadaPublicaciones` (Graph `v21.0`, Bearer con el token, sondeo del contenedor cada 10 s hasta 30 veces, `ERROR`/`EXPIRED` cortan, confirmación con id o con error corto, y lanza al final si alguna confirmación no llegó) |
| `n8n/codigo/publicaciones.d.mts` | A | Tipos del bloque puro para el test en TypeScript |
| `n8n/workflows/pruebas/embudo-publicaciones.json` | A | Disparo cada hora + un nodo Code con el bloque copiado entre las marcas; `active: false`, `America/Santiago`, sin credenciales; lee `$env.APP_URL`, `$env.N8N_HMAC_SECRET` y `$env.META_PAGE_TOKEN` |

`src/lib/n8n-sin-negocio.test.ts` (§4, «modificar») ya trae `embudo-publicaciones.json` en la lista de «C1» desde la
etapa 2 (es del candado): no lo toqué.

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/publicaciones.test.ts src/lib/publicaciones-n8n.test.ts src/lib/n8n-sin-negocio.test.ts` → 3 archivos, 31 casos en verde.
- C1 a C13 → `src/lib/publicaciones.test.ts` › «C1 · 503 sin configuración» … «C13 · los rótulos del aviso salen de publicaciones.md» (13 en verde)
- C14 → los comandos de la spec: `grep -n` encuentra `request.text()`, `x-iapro-firma`, `N8N_HMAC_SECRET` y `leerConfigSupabase` en los dos archivos; `grep -c "EMAIL_AVISOS_DUENO"` en `pendientes` = `1`; `grep -c "export const runtime"` = `0` en los dos
- C15 a C20 → `src/lib/publicaciones-n8n.test.ts` › «C15 · copia idéntica del JSON, cada hora» … «C20 · una confirmación perdida termina la pasada en error» (7 casos, incluido «C17 · el nodo corre como en n8n, con sus variables»)
- C21 → `src/lib/n8n-sin-negocio.test.ts` (11 casos en verde, con `embudo-publicaciones.json` en «C1»)
- Además: `pnpm typecheck` sin errores; `pnpm lint` sin errores ni avisos en los archivos nuevos (los 25 avisos son de otros archivos, entre ellos 2 del test del candado); `pnpm test` 51 archivos y 604 casos en verde; `base-vigente.mjs revisar` sale 0 (sin plantillas); `alcance.mjs verificar 142` CE1–CE3 OK.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Reloj de las firmas en la pasada de n8n:** las firmas parten de `ahoraMs` (como piden las notas de `02-pruebas.md`) y
  le suman el tiempo real que lleva la pasada (`ahoraMs + (Date.now() - inicio)`). Causa: un Reel puede tardar hasta
  30 × 10 s = 300 s en procesarse y la tolerancia de la firma es 180 s (`src/lib/firma.ts`): con `ahoraMs` fijo la
  confirmación de una publicación lenta llegaría con 401 y la fila se volvería a publicar. En los tests la diferencia es
  de milisegundos.
- **Estados `ERROR` y `EXPIRED` del contenedor:** cortan el sondeo con el error «Meta no pudo procesar el video», en
  vez de esperar las 30 consultas. Es transporte (la respuesta de Meta), no negocio.
- **Asunto sin `utm_content`:** si la fila de LinkedIn no lo trae, el asunto va como «Publicación asistida en LinkedIn»
  (sin «· »), para no dejar un asunto cortado. Una línea del cuerpo sin valor (p. ej. sin enlace) se omite, como en los
  avisos de RF-48.

## Notas para el director (fuera del alcance, FA-128)
- **Tiempo máximo del nodo Code en n8n:** el sondeo de S4 (hasta 300 s por Reel) puede chocar con el tiempo máximo de
  ejecución de un nodo Code del n8n **iapro · PRODUCCIÓN** si en la misma hora vencen varias publicaciones de Instagram.
  Con 8 filas al mes, y la de Instagram y la de Facebook a la misma hora, lo normal es un Reel por pasada. Si pasa, la
  ejecución termina en error, la confirmación no llega y la fila se vuelve a publicar en la pasada siguiente. Vale la
  pena que Sergio lo mire al activar el workflow en la última tanda.
- P1 y P2 de la spec siguen abiertas tal como están (adaptador `meta-social.ts` y asunto S1).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
