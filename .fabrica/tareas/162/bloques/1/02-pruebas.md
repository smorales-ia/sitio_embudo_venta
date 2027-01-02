# Pruebas · tarea 162 · bloque 1/6 (RF-67, RF-68) · vuelta 0

Estado: ROJO CONFIRMADO

Las pruebas de `replica/` usan `node:test` (spec RF-67 S1 y RF-68 S7), no vitest. **`pnpm test` no las corre**: hasta que
el bloque 5 agregue `replica:check`, el constructor, el gate y el auditor las corren con el comando de abajo.

## Comando y resumen

```
node --test replica/runner.test.mjs replica/etapas.test.mjs
```

36 casos · 0 pasados · 36 fallidos. Causa: no existen `replica/runner.mjs`, `etapas.mjs`, `topes.mjs`, `package.json`
ni `Dockerfile` (los crea la spec). C11 falla porque el proceso de `replica/runner.mjs` no encuentra el archivo.

- Validación de las pruebas: contra una implementación desechable en el scratchpad (fuera del repo) pasan las 36.
- `pnpm exec eslint` sobre los dos archivos: código 0. `pnpm typecheck`: sin errores.
- RF-67 · C20: `grep -cE` sobre `replica/runner.test.mjs` imprime `0`.

## RF-67 (`replica/runner.test.mjs`)

| Cn | Caso | Falla con |
|---|---|---|
| RF-67 · C1 | C1 · sin caso termina en NO CORRIÓ sin abrir el navegador | Cannot find module replica/runner.mjs |
| RF-67 · C2 | C2 · un ambiente que no es dev ni production termina en NO CORRIÓ nombrándolo | Cannot find module replica/runner.mjs |
| RF-67 · C3 | C3 · un argumento inválido termina en NO CORRIÓ nombrándolo | Cannot find module replica/runner.mjs |
| RF-67 · C4 | C4 · una etapa que termina deja ETAPA LISTA con código 0 | Cannot find module replica/runner.mjs |
| RF-67 · C5 | C5 · cortarse después de escribir deja DETENIDO con código 3 | Cannot find module replica/runner.mjs |
| RF-67 · C6 | C6 · cortarse sin haber escrito deja NO CORRIÓ con código 1 | Cannot find module replica/runner.mjs |
| RF-67 · C7 | C7 · el navegador se abre una vez y lo que escribe la página enciende la marca | Cannot find module replica/runner.mjs |
| RF-67 · C8 | C8 · si el navegador no abre termina en NO CORRIÓ sin cargar etapas | Cannot find module replica/runner.mjs |
| RF-67 · C9 | C9 · la cadena recibe las nueve claves fijadas | Cannot find module replica/runner.mjs |
| RF-67 · C10 | C10 · solo la primera línea empieza con RESULTADO: | Cannot find module replica/runner.mjs |
| RF-67 · C11 | C11 · la línea de comandos termina con el código de su resultado | el proceso no encuentra replica/runner.mjs |
| RF-67 · C12 | C12 · una etapa que pasa su cota se corta | Cannot find module replica/runner.mjs |
| RF-67 · C13 | C13 · cada espera tiene tope | Cannot find module replica/topes.mjs |
| RF-67 · C14 | C14 · el tope del servicio cubre la cota de las etapas | Cannot find module replica/topes.mjs |
| RF-67 · C15 | C15 · etapas que no caben en la cota no empiezan | Cannot find module replica/runner.mjs |
| RF-67 · C16 | C16 · el tope del servicio termina una corrida colgada | Cannot find module replica/runner.mjs |
| RF-67 · C17 | C17 · replica no trae dependencias ni importa la app | ENOENT replica/package.json |
| RF-67 · C18 | C18 · el Dockerfile es Node 22 fijo con Chromium y sin dependencias | ENOENT replica/Dockerfile |

## RF-68 (`replica/etapas.test.mjs`)

Los 18 casos fallan hoy con `Cannot find module replica/etapas.mjs`.

| Cn | Caso |
|---|---|
| RF-68 · C1 | C1 · las seis etapas con nombre, orden y cota |
| RF-68 · C2 | C2 · todo da las seis y un nombre da solo esa |
| RF-68 · C3 | C3 · una etapa que no existe termina en NO CORRIÓ nombrándola |
| RF-68 · C4 | C4 · todo corre las seis seguidas con la misma pestaña |
| RF-68 · C5 | C5 · si preguntas se detiene, cita no se ejecuta |
| RF-68 · C6 | C6 · un error después de avisar la escritura deja DETENIDO |
| RF-68 · C7 | C7 · sin escritura avisada es NO CORRIÓ y al retomar es DETENIDO |
| RF-68 · C8 | C8 · solo una escritura que no es del Supabase de pruebas cuenta como escrita |
| RF-68 · C9 | C9 · una etapa sin módulo detiene la cadena nombrándola |
| RF-68 · C10 | C10 · un paso no declarado detiene la etapa |
| RF-68 · C11 | C11 · agregar una etapa no cambia las anteriores |
| RF-68 · C12 | C12 · una imagen por paso ejecutado, numerada y en orden |
| RF-68 · C13 | C13 · un paso saltado no deja imagen y la numeración sigue |
| RF-68 · C14 | C14 · la imagen va al bucket replica con la clave solo en apikey |
| RF-68 · C15 | C15 · si la imagen no se guarda, la cadena sigue y lo anota |
| RF-68 · C16 | C16 · si la foto falla, ese paso no sube imagen y la cadena sigue |
| RF-68 · C17 | C17 · sin configuración completa no sube nada ni usa el fetch global |
| RF-68 · C18 | C18 · el cargador por omisión da null si el módulo no existe |

## Sin prueba propia

- **RF-67 · C19:** es el paso `pnpm lint` del gate (termina con código 0).
- **RF-67 · C20:** es el comando `grep -cE` de la spec sobre el archivo de pruebas (salida `0`).

## Formas que las pruebas fijan y la spec no escribe (para el constructor)

- `armarCadena({ argv, etapas, pestana, reloj, cargarEtapa, fetchImpl, marca })` devuelve las nueve claves.
- `principal({ argv, escribir, salir, correrImpl })`: llama a `correrImpl` una vez con un objeto que trae `marca`; el
  tope de 20 minutos usa `setTimeout` (las pruebas lo simulan, igual que las cotas y `conTope`).
- Importar `runner.mjs` desde `node -e` (sin `process.argv[1]`) no puede fallar ni escribir.
- Cada entrada de `porEtapa` trae el nombre en `etapa` (o `nombre`); `notas` es una lista de textos y `fotos`, de rótulos.

## Candado

- `replica/runner.test.mjs`
- `replica/etapas.test.mjs`
