# Construcción · tarea 162 · bloque 1/6 (RF-67, RF-68) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/package.json | A | RF-67 · `private`, `type: module`, `engines.node >=22`, sin dependencias de ningún tipo y sin lockfile |
| replica/Dockerfile | A | RF-67 · un solo `FROM node:22.24.0-bookworm-slim` (la versión con que corren las pruebas; cumple ≥ 22.18, S5), Chromium y `fonts-liberation` por `apt-get --no-install-recommends`, `COPY replica/ replica/`, `USER node`, `CMD ["node", "replica/runner.mjs"]` |
| replica/topes.mjs | A | RF-67 · `COTA_CORRIDA_MIN = 12`, `TOPE_SERVICIO_MIN = 20`, `cubreCota` (falla cerrada con una cota no numérica), `conTope` (limpia su temporizador al resolver), `minutos()` («1 minuto» / «N minutos») y `sumaCotas` |
| replica/resultado.mjs | A | RF-67 · los tres resultados, `codigoDe` (desconocido → 1), `armarResumen` (una sola línea `RESULTADO: `; una línea de detalle que empiece igual queda con sangría) y `salidaDe` |
| replica/runner.mjs | A | RF-67 · `leerArgumentos`, `crearMarca`, `armarCadena` (nueve claves, `cargarEtapa` envuelto con `conTope` por la cota de cada etapa), `correr` y `principal` (tope de 20 min con `setTimeout`, `process.exitCode`, `salir`). `principal` solo corre si `process.argv[1]` es este archivo: importarlo no escribe ni cambia nada |
| replica/etapas.mjs | A | RF-68 · `ETAPAS` congelada, `resolverEtapas`, `cargarEtapa` por omisión (patrón de nombre + `existsSync`) y `correrCadena` con el contexto de la etapa (`paso`, `saltar`, `antesDeEscribir`) y una imagen por paso ejecutado |
| replica/evidencia.mjs | A | RF-68 · `guardarFoto`: `POST <url>/storage/v1/object/replica/<corrida>/<rotulo>.png` con el `fetchImpl` recibido, clave solo en `apikey`; nunca lanza y su motivo no trae la clave ni el cuerpo de la respuesta |

## Criterios → test que lo cubre
Verde en local con `node --test replica/runner.test.mjs replica/etapas.test.mjs` (36 de 36, Node 22.24.0).

- RF-67 · C1..C18 → `replica/runner.test.mjs` › «C1 · …» a «C18 · …» (los 18 en verde)
- RF-67 · C19 → `pnpm lint`: código 0 (los archivos de `replica/` sin errores ni avisos; los 28 avisos del proyecto son de otros archivos, ya existían)
- RF-67 · C20 → `grep -cE 'railway\.app|supabase\.co|iapro\.cl' replica/runner.test.mjs` imprime `0`
- RF-68 · C1..C18 → `replica/etapas.test.mjs` › «C1 · …» a «C18 · …» (los 18 en verde)
- `pnpm typecheck`: código 0 (los `.mjs` no entran a `tsconfig`).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md`: 0 («SIN PLANTILLAS»).
- Prueba a mano de la línea de comandos: con `BASE` termina en `RESULTADO: NO CORRIÓ` / «no hay cómo abrir el navegador» y sale con 1 (lo esperado hasta que INT-1 ponga el abridor, spec RF-67 §6).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno del alcance. Decisiones dentro de lo que la spec deja abierto:
  - Los valores recibidos se citan con `JSON.stringify` en las causas (un salto de línea queda como `\n` en una sola línea); `armarResumen` además pone sangría a cualquier línea de detalle que empiece con `RESULTADO:` (doble defensa para C10).
  - Una opción cuyo «valor» empieza con `--` cuenta como «viene sin valor».
  - Una etapa que lanza o devuelve sin `paso` se nombra con el paso `correr` (análogo al `cargar` de una etapa sin módulo); si el corte llega con un paso en curso, se nombra ese paso.
  - El error de `abrirNavegador` no se copia al resumen (solo «no se pudo abrir el navegador»): el limpiador de RF-73 todavía no existe.
  - `porEtapa` solo lleva las etapas que corrieron (una etapa sin módulo no entra); cada entrada trae `etapa`, `resultado` y, si no terminó, `paso` y `causa`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para los bloques siguientes (FA-128)
- `pnpm test` no corre `replica/*.test.mjs`: hasta que el bloque 5 agregue `replica:check`, el gate del bloque 1 debe correr `node --test replica/runner.test.mjs replica/etapas.test.mjs` a mano.
- El `Dockerfile` no se construye en el gate; que `node:22.24.0-bookworm-slim` y el paquete `chromium` de bookworm arranquen se ve cuando Sergio cree el servicio `replica`.
