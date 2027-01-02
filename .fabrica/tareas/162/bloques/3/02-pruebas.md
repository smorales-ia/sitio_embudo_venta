# Pruebas · tarea 162 · bloque 3/6 (RF-69) · vuelta 0

Estado: ROJO CONFIRMADO

Las pruebas de `replica/` usan `node:test` (spec RF-69), no vitest. **`pnpm test` no las corre**: hasta que el bloque 5
agregue `replica:check`, el constructor, el gate y el auditor las corren con el comando de abajo.

## Comando y resumen

```
node --test replica/navegador.test.mjs
```

17 casos · 0 pasados · 17 fallidos. Causa: `replica/navegador.mjs` no existe (lo crea la spec).

- `node --test replica/*.test.mjs`: 74 casos, 57 pasados (bloques 1 y 2) y 17 fallidos (los nuevos).
- Validación de las pruebas: contra una implementación desechable en el scratchpad (fuera del repo) pasan las 17.
- `pnpm typecheck`: sin errores. `pnpm exec eslint replica/navegador.test.mjs`: código 0.

## RF-69 (`replica/navegador.test.mjs`)

C17 falla con `ENOENT … open replica/navegador.mjs`; los otros 16, con `Cannot find module replica/navegador.mjs`.

| Cn | Caso |
|---|---|
| C1 | C1 · solo escribe en el origen exacto del ambiente |
| C2 | C2 · Meta se bloquea siempre y solo Meta |
| C3 | C3 · todo POST a calendly.com se bloquea |
| C4 | C4 · lo que no se puede leer se bloquea |
| C5 | C5 · el filtro y los 375 px están puestos antes de navegar |
| C6 | C6 · bloquea y anota la escritura fuera del origen |
| C7 | C7 · el Pixel queda intentado, nunca enviado |
| C8 | C8 · ningún POST llega a calendly.com (iframe y worker) |
| C9 | C9 · sin filtro o sin 375 px no navega |
| C10 | C10 · una petición o un destino que no se puede filtrar no corre |
| C11 | C11 · más de 375 px queda como hallazgo con la pantalla y el ancho |
| C12 | C12 · una página que no carga corta en su tope |
| C13 | C13 · la foto es la imagen de la pantalla y cerrar cierra la pestaña |
| C14 | C14 · el transporte CDP empareja respuestas, errores y eventos |
| C15 | C15 · lanzar Chromium entrega su dirección o corta en el tope |
| C16 | C16 · cada escritura que pasa avisa antes de seguir |
| C17 | C17 · navegador.mjs solo usa módulos de Node y no carga nada a mano |

## Sin prueba propia

Ninguno. De C17, el caso cubre los dos primeros comandos (solo módulos `node:`, sin carga a mano). Los otros dos se
corren a mano: el `grep -cE` sobre la prueba (hoy imprime `0`) y `node --test replica/navegador.test.mjs` con código 0.

## Formas que las pruebas fijan (para el constructor)

- `Fetch.failRequest` y `Fetch.continueRequest` llevan exactamente los parámetros de la spec, en la sesión de la
  petición, y cada `requestId` recibe una sola orden.
- El CDP simulado solo tiene `send` y `on`; cada evento llega como `fn(params, sessionId)`. Responde `{}` a las órdenes
  no previstas y emite `Page.loadEventFired` en la sesión de `Page.navigate`.
- `conectarCdp` usa el `WebSocket` recibido (`addEventListener` u `on…`).
- `lanzarChromium` lee la dirección de `stderr`; el proceso simulado trae `stderr`, `stdout`, `kill` y los eventos
  `exit` y `close`.
- C17 revisa el texto del archivo: un comentario con `from "…"`, `require(` o `import(` también cuenta.

## Candado

- `replica/navegador.test.mjs`
