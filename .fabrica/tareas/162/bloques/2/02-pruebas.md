# Pruebas · tarea 162 · bloque 2/6 (RF-74) · vuelta 0

Estado: ROJO CONFIRMADO

Las pruebas de `replica/` usan `node:test` (spec RF-74), no vitest. **`pnpm test` no las corre**: hasta que el bloque 5
agregue `replica:check`, el constructor, el gate y el auditor las corren con el comando de abajo.

## Comando y resumen

```
node --test replica/barreras.test.mjs
```

21 casos · 0 pasados · 21 fallidos. Causa: `replica/barreras.mjs` no existe (lo crea la spec).

- `node --test replica/*.test.mjs`: 57 casos, 36 pasados (bloque 1) y 21 fallidos (los nuevos).
- Validación de las pruebas: contra una implementación desechable en el scratchpad (fuera del repo) pasan las 21.
- `pnpm typecheck`: sin errores. `pnpm exec eslint replica/barreras.test.mjs`: código 0.

## RF-74 (`replica/barreras.test.mjs`)

C19 falla con `ENOENT … open replica/barreras.mjs`; los otros 20, con `Cannot find module replica/barreras.mjs`.

| Cn | Caso |
|---|---|
| C1 | C1 · las diez barreras con su nombre |
| C2 | C2 · ambiente válido e inválido |
| C3 | C3 · la dirección no cambia en tiempo de ejecución |
| C4 | C4 · origen efectivo válido e inválido |
| C5 | C5 · base correcta con salud ok y centinela |
| C6 | C6 · base dudosa falla cerrada |
| C7 | C7 · perfil del ambiente |
| C8 | C8 · production solo admite el perfil solo_lectura |
| C8 | C8 · con el ambiente production, cualquier POST termina en NO CORRIÓ |
| C9 | C9 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador |
| C10 | C10 · red fuera del ambiente |
| C11 | C11 · sin correos ni rutas no declaradas |
| C12 | C12 · estado del lead que la etapa acepta |
| C13 | C13 · secretos del ambiente, incluido uno que aparece después del arranque |
| C14 | C14 · nada se borra |
| C15 | C15 · una barrera que falla antes del primer POST deja NO CORRIÓ |
| C16 | C16 · después de escribir el lead, DETENIDO y ninguna escritura más |
| C17 | C17 · la base se comprueba antes de cada escritura |
| C18 | C18 · las causas no traen secretos |
| C19 | C19 · barreras.mjs solo usa módulos de Node |
| C20 | C20 · qué cuenta como escritura del lead |

## Sin prueba propia

Ninguno.

## Formas que las pruebas fijan (para el constructor)

- Las barreras se usan con `await`: pueden ser síncronas, salvo `barreraBase`. El resultado que pasa es exactamente
  `{ ok: true }`.
- B-03 lee la respuesta como un `Response` real; si no hay `init.method`, cuenta como `GET`. La URL de `leads` trae
  `email=eq.centinela%40replica.ejemplo.test`.
- Con una falla fija, la guardia no vuelve a llamar a `fetchImpl` (C16).
- `arrancar()` en `production` se llama sin lead (C8).
- C19 revisa el texto del archivo: un comentario con `from "…"` o `import "…"` también cuenta.

## Candado

- `replica/barreras.test.mjs`
