# Pruebas · tarea 162 · bloque 4/6 (RF-73) · vuelta 0

Estado: ROJO CONFIRMADO

Las pruebas de `replica/` usan `node:test` (spec RF-73, S1), no vitest. **`pnpm test` no las corre**: hasta que el
bloque 5 agregue `replica:check`, el constructor, el gate y el auditor las corren con el comando de abajo.

## Comando y resumen

```
node --test replica/limpiador.test.mjs
```

18 casos · 0 pasados · 18 fallidos.

- C1 a C16: `Cannot find module …/replica/limpiador.mjs` (lo crea la spec).
- C17 y C18: `ERR_ASSERTION` sobre `replica/runner.mjs` actual (no protege la red ni oculta lo que nombra).
- `node --test replica/*.test.mjs`: 92 casos, 74 pasados (bloques 1 a 3) y 18 fallidos (los nuevos).
- Validación: contra una implementación desechable en el scratchpad (fuera del repo) pasan los 18, y
  `runner.test.mjs` pasa 17 de 18 (el que falla es por el `Dockerfile`, que no se copió).
- `pnpm typecheck`: sin errores. `pnpm exec eslint replica/limpiador.test.mjs`: código 0.

## RF-73 (`replica/limpiador.test.mjs`)

| Cn | Caso | Falla con |
|---|---|---|
| C1 | C1 · cada secreto conocido queda como [oculto] | `Cannot find module …/replica/limpiador.mjs` |
| C2 | C2 · un secreto que se define después del arranque también se oculta | ídem |
| C3 | C3 · una firma calculada no aparece ni entera ni su v1 | ídem |
| C4 | C4 · oculta la forma codificada y el valor más largo primero | ídem |
| C5 | C5 · los vacíos no se buscan y el nombre de la variable queda | ídem |
| C6 | C6 · la lista de secretos conocidos es la de RNF-02 y RNF-07 | ídem |
| C7 | C7 · la fila de datos sale limpia, con null distinto de vacío y sin tocar el original | ídem |
| C8 | C8 · un mensaje de error y su causa salen limpios | ídem |
| C9 | C9 · la consola y los flujos de salida pasan por el limpiador | ídem |
| C10 | C10 · un error sin capturar sale limpio | ídem |
| C11 | C11 · lo que sale por la red hacia el Supabase de pruebas va limpio y con su clave | ídem |
| C12 | C12 · la imagen del paso se toma con los secretos ya ocultos en la pantalla | ídem |
| C13 | C13 · si no se puede ocultar, la imagen no se toma y capturaLimpia lanza | ídem |
| C14 | C14 · por CDP la pantalla cambia cada valor por [oculto] antes de la imagen | ídem |
| C15 | C15 · si el navegador no confirma que ocultó, no hay imagen | ídem |
| C16 | C16 · importar el runner no instala el limpiador | ídem |
| C17 | C17 · principal protege la consola y la red de la corrida | `ERR_ASSERTION`: el cuerpo llega sin `[oculto]` |
| C18 | C18 · el runner nombra lo que recibió sin mostrar un secreto | `ERR_ASSERTION`: la salida muestra el valor |

## Sin prueba propia

- **C19** (propiedad del texto; la spec lo manda con Grep). Comandos:
  - Grep `crearLimpiador\(`, `protegerConsola\(`, `protegerFetch\(` y `globalThis\.fetch\s*=` en `replica/runner.mjs`:
    al menos una línea cada uno (hoy, ninguna).
  - Grep `^\s*import\b` en `replica/limpiador.mjs`: cada línea contiene `"node:` o `'node:`.

## Formas que las pruebas fijan (para el constructor)

- `principal` recibe `env`, `consola` y `proceso`; el resumen sale por esa consola o ese proceso (C17 no pasa
  `escribir`) y el código queda en `proceso.exitCode`. `escribir`, `salir` y `correrImpl` siguen como hoy.
- `protegerConsola` registra con `proceso.on` (o equivalente de `EventEmitter`) un manejador de cada tipo y
  `restaurar()` los quita.
- **Aviso:** `runner.test.mjs` · C16 llama a `principal` sin `consola` ni `proceso`, así que la protección queda sobre el
  proceso de esa prueba, cuyo `stdout` lleva el protocolo binario de `node --test`. El envoltorio de `write` debe pasar
  el trozo original (mismo `Buffer`) cuando no hay ningún valor que ocultar. Correr también `runner.test.mjs`.
- `capturar()` se llama sin argumentos; `ocultar` rechaza si `enviar` rechaza o trae `exceptionDetails`.

## Candado

- `replica/limpiador.test.mjs`
