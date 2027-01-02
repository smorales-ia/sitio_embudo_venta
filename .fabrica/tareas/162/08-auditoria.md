VEREDICTO: FALLA

INTEGRACIÓN: PASA

# Auditoría ciega · tarea 162 · tanda B (réplica autónoma: runner, barreras, navegador, limpiador, kit e integración) · vuelta 2

Modo tanda (DF-041 · DF-043). Medido el 2-ene-2027 sobre la cabeza de la rama `fabrica/162-replica-b-runner-barreras`
(commit `7903558`) contra `origin/dev` (`d7960b2`, que es también el merge-base). Leí solo las siete specs
(`01-spec-RF-67/68/69/73/74/82.md`, `01-spec-INT-1.md`), el diff, el código y las skills; ningún informe de otro agente.

**Por qué FALLA:** un solo criterio, **RF-82 · C15**: `factory.config.json` no cambió respecto de `origin/dev` (su
diff es vacío), así que `gate.completo` sigue sin `replica:check` y `riesgo.reglas_proyecto` sigue con 15 reglas, sin la
de `replica/**`. Consecuencia concreta: el gate de CI (`.github/workflows/gate.yml` corre los pasos de `gate.completo`)
**no ejecuta las 119 pruebas de `replica/`**; hoy solo las corre quien escribe `pnpm replica:check` a mano. Todo lo demás
(los 125 criterios restantes, el alcance, las reglas duras, el gate completo medido por mí y las cuatro clases de
integración) está OK.

## Comandos que corrí (todos sobre `7903558`, en la nube, con `node_modules` presente)

| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'` | 24 archivos, 6257 líneas agregadas, 0 borradas: `package.json` + 23 bajo `replica/` |
| `node scripts/fabrica/alcance.mjs verificar 162` | `CE1 OK · 137 archivos` · `CE2 OK` · `CE3 OK` · `Carril según el diff: sin-ui` · `Criterios estándar: CUMPLE` |
| `pnpm replica:check` (= `node --test "replica/**/*.test.mjs"`) | `# tests 119 · # pass 119 · # fail 0` |
| `TZ=UTC pnpm test` | `Test Files 73 passed (73) · Tests 928 passed (928)` |
| `pnpm typecheck` | `✓ Types generated successfully` · tsc sin errores · exit 0 |
| `pnpm lint` | `28 problems (0 errors, 28 warnings)` · exit 0 (los avisos son de `src/lib/*.test.ts` que la tanda no toca) |
| `pnpm build` | exit 0 (rutas generadas; ninguna página nueva) |
| `pnpm test:hooks` | `# tests 1055 · pass 1027 · fail 0 · skipped 28` |
| `pnpm brain:check` | exit 0 (imprime avisos `[tamano]` de 8 archivos `.claude/agents/*.md` que ya están así en `origin/dev`; no los toca este diff) |
| `pnpm spec:check` | `spec-mapa.md al día` · `118 archivos revisados · 0 errores · 0 avisos` |
| `node scripts/fabrica/config.mjs validar` | `OK · factory.config.json válido` |
| `node scripts/fabrica/config.mjs ver --clave gate.completo` | `["typecheck","lint","test","test:hooks","brain:check","spec:check","build"]` (**sin** `replica:check`) |
| `node -e` sobre `factory.config.json` → `reglas_proyecto.length`, `some(patron === "replica/**")` | `15 false` |
| `git diff origin/dev...HEAD -- factory.config.json ':(exclude).fabrica' \| wc -l` | `0` |

## Criterios estándar

| Criterio | OK / FAIL | Evidencia |
|---|---|---|
| CE1 solo archivos de las tablas §4 de las seis specs + carpeta de la tarea | OK | `alcance.mjs verificar 162`: `CE1 OK · 137 archivos, todos en la spec o en .fabrica/tareas/162/` |
| CE2 sin secretos en las líneas agregadas | OK | `CE2 OK · ninguna línea agregada calza con un patrón de secreto`; los valores de prueba son de baja entropía (`hmac-del-transporte`, `base-secreta-ejemplo`…) |
| CE3 `brain:check` sin errores | OK | `CE3 OK`; `pnpm brain:check` exit 0 |
| CE4 plantillas de producción | No aplica | el diff no toca `plantillas/produccion/**` |

## Criterios por RF

Convención: «prueba verde» = el caso con ese nombre exacto existe en el archivo citado y `pnpm replica:check` terminó
`fail 0`. Donde el criterio es un comando, copio su salida.

### RF-67 · runner, línea de comandos, tres resultados y topes (`replica/runner.test.mjs`, 18 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-67 · C1 | OK | prueba verde «C1 · sin caso termina en NO CORRIÓ sin abrir el navegador»; `runner.mjs:57-59` (`falta la opción --caso` antes de abrir nada) |
| RF-67 · C2 | OK | prueba verde «C2 · un ambiente que no es dev ni production…»; `runner.mjs:63-65` compara exacto contra `["dev","production"]` |
| RF-67 · C3 | OK | prueba verde «C3 · un argumento inválido termina en NO CORRIÓ nombrándolo»; `runner.mjs:47-67` (opción desconocida, repetida, sin valor, `--caso` fuera de `^[a-z0-9]+(-[a-z0-9]+)*$`) |
| RF-67 · C4 | OK | prueba verde «C4 · una etapa que termina deja ETAPA LISTA con código 0»; `runner.mjs:219-224` |
| RF-67 · C5 | OK | prueba verde «C5 · cortarse después de escribir deja DETENIDO con código 3»; `runner.mjs:225-227` (catch → `marca.encendida ? DETENIDO : NO_CORRIO`) |
| RF-67 · C6 | OK | prueba verde «C6 · cortarse sin haber escrito deja NO CORRIÓ con código 1» |
| RF-67 · C7 | OK | prueba verde «C7 · el navegador se abre una vez…»; `runner.mjs:213` `abrirNavegador({ origen: null, alEscribir: () => marca.encender() })` |
| RF-67 · C8 | OK | prueba verde «C8 · si el navegador no abre termina en NO CORRIÓ sin cargar etapas»; `runner.mjs:214-216` |
| RF-67 · C9 | OK | prueba verde «C9 · la cadena recibe las nueve claves fijadas»; `runner.mjs:129-139` devuelve exactamente `etapa, etapas, pestana, email, corrida, supabase, cargarEtapa, fetchImpl, marca` |
| RF-67 · C10 | OK | prueba verde «C10 · solo la primera línea empieza con RESULTADO:»; `resultado.mjs:22-29` sangra toda línea que empiece con el prefijo |
| RF-67 · C11 | OK | prueba verde «C11 · la línea de comandos termina con el código de su resultado» (dos `spawnSync` con status 1 + importación sin efectos, `runner.test.mjs:262-294`); `runner.mjs:475-476` solo llama `principal()` si es el programa principal |
| RF-67 · C12 | OK | prueba verde «C12 · una etapa que pasa su cota se corta»; `runner.mjs:76-115` (`cargadorConCota` con `conTope(cota × 60 000)`) |
| RF-67 · C13 | OK | prueba verde «C13 · cada espera tiene tope»; `topes.mjs:35-41` |
| RF-67 · C14 | OK | prueba verde «C14 · el tope del servicio cubre la cota de las etapas»; `topes.mjs:4,7`; `etapas.mjs:16-23` suman 12 |
| RF-67 · C15 | OK | prueba verde «C15 · etapas que no caben en la cota no empiezan»; `runner.mjs:172-183` antes de abrir el navegador |
| RF-67 · C16 | OK | prueba verde «C16 · el tope del servicio termina una corrida colgada»; `runner.mjs:449-459` |
| RF-67 · C17 | OK | prueba verde «C17 · replica no trae dependencias ni importa la app»; `replica/package.json` sin `dependencies`/`devDependencies`/`optionalDependencies`/`peerDependencies`; `ls replica/{pnpm-lock.yaml,package-lock.json,yarn.lock}` → no existen; INT-1 · C15 (a) vacío |
| RF-67 · C18 | OK | prueba verde «C18 · el Dockerfile es Node 22 fijo…»; medido: `grep -cE '^FROM ' replica/Dockerfile` → `1`, la línea `FROM node:22.24.0-bookworm-slim` calza el patrón; `grep -ciE 'secret\|token\|password\|_key'` → `0`; `grep -cE '^COPY \.\s'` → `0`; `USER node` y `CMD ["node", "replica/runner.mjs"]` en líneas 15-16 |
| RF-67 · C19 | OK | `pnpm lint` exit 0 (revisa los `.mjs` de `replica/`; 0 errores) |
| RF-67 · C20 | OK | `grep -cE 'railway\.app\|supabase\.co\|iapro\.cl' replica/runner.test.mjs` → `0` |

### RF-68 · etapas encadenadas con una imagen por paso (`replica/etapas.test.mjs`, 18 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-68 · C1 | OK | prueba verde «C1 · las seis etapas con nombre, orden y cota»; `etapas.mjs:13-23` (`Object.freeze` en lista y elementos) |
| RF-68 · C2 | OK | prueba verde «C2 · todo da las seis y un nombre da solo esa»; `etapas.mjs:26-31` |
| RF-68 · C3 | OK | prueba verde «C3 · una etapa que no existe termina en NO CORRIÓ nombrándola»; `etapas.mjs:107-110` |
| RF-68 · C4 | OK | prueba verde «C4 · todo corre las seis seguidas con la misma pestaña»; `etapas.mjs:171-176` (`pestana` compartida en el contexto) |
| RF-68 · C5 | OK | prueba verde «C5 · si preguntas se detiene, cita no se ejecuta»; `etapas.mjs:240-248` |
| RF-68 · C6 | OK | prueba verde «C6 · un error después de avisar la escritura deja DETENIDO»; `etapas.mjs:127-131` enciende la marca, `:230-238` detiene con el paso fallido |
| RF-68 · C7 | OK | prueba verde «C7 · sin escritura avisada es NO CORRIÓ y al retomar es DETENIDO»; `etapas.mjs:102-105` (`email !== undefined` → DETENIDO) |
| RF-68 · C8 | OK | prueba verde «C8 · solo una escritura que no es del Supabase de pruebas cuenta como escrita»; `barreras.mjs:126-128` `esEscrituraDelLead` (falla cerrada: solo `desde === "supabase"` no cuenta) · **Respuesta RF-74 · nota cumplida** |
| RF-68 · C9 | OK | prueba verde «C9 · una etapa sin módulo detiene la cadena nombrándola»; `etapas.mjs:41-50,162-164` (`paso: "cargar"`) |
| RF-68 · C10 | OK | prueba verde «C10 · un paso no declarado detiene la etapa»; `etapas.mjs:183-186,223-228` |
| RF-68 · C11 | OK | prueba verde «C11 · agregar una etapa no cambia las anteriores» |
| RF-68 · C12 | OK | prueba verde «C12 · una imagen por paso ejecutado, numerada y en orden»; `etapas.mjs:187-188` (`NN` correlativo global) |
| RF-68 · C13 | OK | prueba verde «C13 · un paso saltado no deja imagen y la numeración sigue»; `etapas.mjs:178-180` |
| RF-68 · C14 | OK | prueba verde «C14 · la imagen va al bucket replica con la clave solo en apikey»; `evidencia.mjs:23,36-40` (clave solo en `headers.apikey`) |
| RF-68 · C15 | OK | prueba verde «C15 · si la imagen no se guarda, la cadena sigue y lo anota»; `evidencia.mjs:41,44` (motivo sin cuerpo ni clave), `etapas.mjs:151` |
| RF-68 · C16 | OK | prueba verde «C16 · si la foto falla, ese paso no sube imagen y la cadena sigue»; `etapas.mjs:134-141` · **Respuesta RF-73 · P1 cumplida** |
| RF-68 · C17 | OK | prueba verde «C17 · sin configuración completa no sube nada ni usa el fetch global»; `evidencia.mjs:15-21`; `grep -n globalThis.fetch replica/evidencia.mjs` → nada |
| RF-68 · C18 | OK | prueba verde «C18 · el cargador por omisión da null si el módulo no existe»; `etapas.mjs:34-39`; `ls replica/etapas` → no existe (Respuesta RF-68 · P2) |

### RF-69 · navegador a 375 px con filtro de red (`replica/navegador.test.mjs`, 17 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-69 · C1 | OK | prueba verde «C1 · solo escribe en el origen exacto del ambiente»; `navegador.mjs:58-83` (`url.origin === delAmbiente`) |
| RF-69 · C2 | OK | prueba verde «C2 · Meta se bloquea siempre y solo Meta»; `navegador.mjs:29-36` (`connect.facebook.net` exacto, `facebook.com` y subdominios) |
| RF-69 · C3 | OK | prueba verde «C3 · todo POST a calendly.com se bloquea»; `navegador.mjs:73` |
| RF-69 · C4 | OK | prueba verde «C4 · lo que no se puede leer se bloquea»; `navegador.mjs:62-68,76-82` (`no_reconocida`, nunca lanza) |
| RF-69 · C5 | OK | prueba verde «C5 · el filtro y los 375 px están puestos antes de navegar»; `navegador.mjs:224-231` (`Fetch.enable`, `Emulation.setDeviceMetricsOverride width 375 mobile true`, `Target.setAutoAttach`) antes de exponer `navegar` |
| RF-69 · C6 | OK | prueba verde «C6 · bloquea y anota la escritura fuera del origen»; `navegador.mjs:86-95` (sin query ni cuerpo) |
| RF-69 · C7 | OK | prueba verde «C7 · el Pixel queda intentado, nunca enviado»; `navegador.mjs:166-168` |
| RF-69 · C8 | OK | prueba verde «C8 · ningún POST llega a calendly.com»; `navegador.mjs:186-199` (filtro en cada destino adjunto antes de `Runtime.runIfWaitingForDebugger`) |
| RF-69 · C9 | OK | prueba verde «C9 · sin filtro o sin 375 px no navega»; `navegador.mjs:128-129,232-237` |
| RF-69 · C10 | OK | prueba verde «C10 · una petición o un destino que no se puede filtrar no corre»; `navegador.mjs:193-197` (`Target.detachFromTarget`) |
| RF-69 · C11 | OK | prueba verde «C11 · más de 375 px queda como hallazgo…»; `navegador.mjs:270-288` |
| RF-69 · C12 | OK | prueba verde «C12 · una página que no carga corta en su tope»; `navegador.mjs:241-267` (el error nombra solo la ruta) |
| RF-69 · C13 | OK | prueba verde «C13 · la foto es la imagen de la pantalla y cerrar cierra la pestaña»; `navegador.mjs:291-295` `foto()` sin argumento · **Respuesta RF-69 · P2 cumplida** |
| RF-69 · C14 | OK | prueba verde «C14 · el transporte CDP empareja respuestas, errores y eventos»; `navegador.mjs:341-437` |
| RF-69 · C15 | OK | prueba verde «C15 · lanzar Chromium entrega su dirección o corta en el tope»; `navegador.mjs:444-525` |
| RF-69 · C16 | OK | prueba verde «C16 · cada escritura que pasa avisa antes de seguir» (`navegador.test.mjs:525-568`: espera la promesa, corta si rechaza, sin query); `navegador.mjs:171-178` |
| RF-69 · C17 | OK | medido: `grep -oE "from ['\"][^'\"]+['\"]" replica/navegador.mjs \| grep -v "['\"]node:"` → vacío; `grep -cE "require\(\|import\(" replica/navegador.mjs` → `0`; `grep -cE "node:child_process\|node:net\|node:http\|fetch\(\|new WebSocket\(" replica/navegador.test.mjs` → `0`; `node --test replica/navegador.test.mjs` en verde dentro de `replica:check` |

### RF-73 · limpiador de secretos (`replica/limpiador.test.mjs`, 18 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-73 · C1 | OK | prueba verde «C1 · cada secreto conocido queda como [oculto]»; `limpiador.mjs:62-69` |
| RF-73 · C2 | OK | prueba verde «C2 · un secreto que se define después del arranque también se oculta»; `limpiador.mjs:47-53` lee `env` en cada limpieza |
| RF-73 · C3 | OK | prueba verde «C3 · una firma calculada no aparece ni entera ni su v1»; `limpiador.mjs:76-84` |
| RF-73 · C4 | OK | prueba verde «C4 · oculta la forma codificada y el valor más largo primero»; `limpiador.mjs:55-59` |
| RF-73 · C5 | OK | prueba verde «C5 · los vacíos no se buscan y el nombre de la variable queda»; `limpiador.mjs:28,51` |
| RF-73 · C6 | OK | prueba verde «C6 · la lista de secretos conocidos es la de RNF-02 y RNF-07»; `limpiador.mjs:11-23` (11 nombres en el orden de la spec, congelada), `:8` `OCULTO` |
| RF-73 · C7 | OK | prueba verde «C7 · la fila de datos sale limpia…»; `limpiador.mjs:97-115` |
| RF-73 · C8 | OK | prueba verde «C8 · un mensaje de error y su causa salen limpios»; `limpiador.mjs:86-95` |
| RF-73 · C9 | OK | prueba verde «C9 · la consola y los flujos de salida pasan por el limpiador»; `limpiador.mjs:125-178` |
| RF-73 · C10 | OK | prueba verde «C10 · un error sin capturar sale limpio»; `limpiador.mjs:158-167` |
| RF-73 · C11 | OK | prueba verde «C11 · lo que sale por la red… va limpio y con su clave»; `limpiador.mjs:184-194` (encabezados y binarios intactos) |
| RF-73 · C12 | OK | prueba verde «C12 · la imagen del paso se toma con los secretos ya ocultos…»; `limpiador.mjs:200-211` devuelve los bytes · **Respuesta RF-73 · P1 cumplida** |
| RF-73 · C13 | OK | prueba verde «C13 · si no se puede ocultar, la imagen no se toma y capturaLimpia lanza»; `limpiador.mjs:25,201-205` (mensaje exacto, sin `cause`) |
| RF-73 · C14 | OK | prueba verde «C14 · por CDP la pantalla cambia cada valor…»; `limpiador.mjs:217-238` (`createTreeWalker` + `querySelectorAll("input, textarea")`, valores como literales JSON) |
| RF-73 · C15 | OK | prueba verde «C15 · si el navegador no confirma que ocultó, no hay imagen»; `limpiador.mjs:239-246` |
| RF-73 · C16 | OK | prueba verde «C16 · importar el runner no instala el limpiador» (`limpiador.test.mjs:446-464`); `runner.mjs:431-434` solo dentro de `principal()` · **Respuesta RF-73 · nota cumplida** |
| RF-73 · C17 | OK | prueba verde «C17 · principal protege la consola y la red de la corrida» (`limpiador.test.mjs:466-505`); `runner.mjs:422-434` (`env`, `consola`, `proceso` inyectables, protección antes de leer argumentos) |
| RF-73 · C18 | OK | prueba verde «C18 · el runner nombra lo que recibió sin mostrar un secreto» (`limpiador.test.mjs:507-517`, `spawnSync` con `N8N_HMAC_SECRET` ficticio) |
| RF-73 · C19 | OK | medido: en `replica/runner.mjs` hay `crearLimpiador(` (líneas 322, 432), `protegerConsola(` (433), `protegerFetch(` (383, 434) y `globalThis.fetch =` (434); `grep -nE '^\s*import\b' replica/limpiador.mjs` → solo `node:buffer` y `node:util` |

### RF-74 · las diez barreras (`replica/barreras.test.mjs`, 21 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-74 · C1 | OK | prueba verde «C1 · las diez barreras con su nombre»; `barreras.mjs:6-22` (`BARRERAS` congelada con los diez nombres de la Spec, `PERFIL_PRODUCTION = "solo_lectura"`) |
| RF-74 · C2 | OK | prueba verde «C2 · ambiente válido e inválido»; `barreras.mjs:90-99,131-142` |
| RF-74 · C3 | OK | prueba verde «C3 · la dirección no cambia en tiempo de ejecución»; `barreras.mjs:333-347,355` (`structuredClone` congelado al crear la guardia) |
| RF-74 · C4 | OK | prueba verde «C4 · origen efectivo válido e inválido»; `barreras.mjs:145-163` (sin `desde` → falla) |
| RF-74 · C5 | OK | prueba verde «C5 · base correcta con salud ok y centinela»; `barreras.mjs:176-199` (dos `GET`, clave solo en `apikey`) |
| RF-74 · C6 | OK | prueba verde «C6 · base dudosa falla cerrada»; `barreras.mjs:181-186,196-202` (causas fijas, sin mensaje de excepción) |
| RF-74 · C7 | OK | prueba verde «C7 · perfil del ambiente»; `barreras.mjs:207-221` |
| RF-74 · C8 | OK | pruebas verdes «C8 · production solo admite el perfil solo_lectura» y «C8 · con el ambiente production, cualquier POST termina en NO CORRIÓ» (`barreras.test.mjs:309-350`, `fetchImpl` con 0 pedidos); `barreras.mjs:211-214` · **Respuesta RF-74 · P1 cumplida** |
| RF-74 · C9 | OK | prueba verde «C9 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»; `barreras.mjs:224-238` (dominio sin mayúsculas, nombre «Réplica» en NFC) |
| RF-74 · C10 | OK | prueba verde «C10 · red fuera del ambiente»; `barreras.mjs:241-261` (Meta siempre, `POST` a Calendly, memoria solo en `/rest/v1/replica_` y `/storage/v1/object/replica/`) |
| RF-74 · C11 | OK | prueba verde «C11 · sin correos ni rutas no declaradas»; `barreras.mjs:37-45,264-278` |
| RF-74 · C12 | OK | prueba verde «C12 · estado del lead que la etapa acepta»; `barreras.mjs:280-303` |
| RF-74 · C13 | OK | prueba verde «C13 · secretos del ambiente, incluido uno que aparece después del arranque»; `barreras.mjs:306-322,361` (`env` se relee en cada llamada) |
| RF-74 · C14 | OK | prueba verde «C14 · nada se borra»; `barreras.mjs:325-330` |
| RF-74 · C15 | OK | prueba verde «C15 · una barrera que falla antes del primer POST deja NO CORRIÓ»; `barreras.mjs:363-376` (la primera falla queda fija) |
| RF-74 · C16 | OK | prueba verde «C16 · después de escribir el lead, DETENIDO y ninguna escritura más»; `barreras.mjs:396-414` (`escribioLead` solo con `ok` y `esEscrituraDelLead`) · **Respuesta RF-74 · nota cumplida** |
| RF-74 · C17 | OK | prueba verde «C17 · la base se comprueba antes de cada escritura»; `barreras.mjs:409` (B-03 al final de cada `antesDeEscribir` en `dev`) |
| RF-74 · C18 | OK | prueba verde «C18 · las causas no traen secretos»; todas las causas de `barreras.mjs` son literales o nombran variables/etapas (`:315,319` solo nombres; `:117-120` etapa saneada) |
| RF-74 · C19 | OK | prueba verde «C19 · barreras.mjs solo usa módulos de Node»; `barreras.mjs` no tiene ningún `import` (solo nativos) |
| RF-74 · C20 | OK | prueba verde «C20 · qué cuenta como escritura del lead»; `barreras.mjs:126-128` |

### RF-82 · kit, ambientes y `replica:check` (`replica/kit.test.mjs`, 13 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-82 · C1 | OK | prueba verde «C1 · el primer kit se carga completo»; `replica/casos/diagnostico-califica-agenda/kit/recorrido.json` igual al literal de la spec, `celular: "+56900000000"` · **Respuesta RF-82 · P2 cumplida** |
| RF-82 · C2 | OK | prueba verde «C2 · sin ficha nombra el archivo»; `kit.mjs:41-49,165-169` |
| RF-82 · C3 | OK | prueba verde «C3 · sin ficha termina en NO CORRIÓ nombrando el archivo»; `runner.mjs:159-170,204-206` (`cargarKit` antes del navegador, faltantes en el resumen) |
| RF-82 · C4 | OK | prueba verde «C4 · sin la decisión de cookies nombra el campo»; `kit.mjs:65-79` |
| RF-82 · C5 | OK | prueba verde «C5 · una sección de la ficha o del README que falta se nombra»; `kit.mjs:102-151` |
| RF-82 · C6 | OK | prueba verde «C6 · un texto de la ficha sin su clave de src/content se nombra»; `kit.mjs:82-99` |
| RF-82 · C7 | OK | prueba verde «C7 · null no es lo mismo que vacío»; `kit.mjs:51-63` (`JSON.parse` sin normalizar) |
| RF-82 · C8 | OK | prueba verde «C8 · un kit nuevo completo se carga sin ningún cambio de código»; medido: `grep -rl --exclude-dir=.fabrica --include='*.mjs' "diagnostico-califica-agenda" replica/ \| grep -v '\.test\.mjs$'` → vacío |
| RF-82 · C9 | OK | prueba verde «C9 · un nombre de caso inválido no lee ningún archivo»; `kit.mjs:158-163` («viene vacío») |
| RF-82 · C10 | OK | prueba verde «C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo»; `kit.mjs:192-200`; `replica/casos/vigente.json` = `{ "caso": "diagnostico-califica-agenda" }` |
| RF-82 · C11 | OK | prueba verde «C11 · la ficha del primer kit trae los valores que fija la Spec»; `ficha.json:50-103` (paso_embudo/calificación de RF-76 y RF-77, `lifecyclestage: lead`, tres eventos del Pixel `intentado`, recordatorios 24h/1h con `asunto_clave` de `src/content/recordatorios.ts#…`, `correos: { segmento: "ninguna", en_cola: false }`) |
| RF-82 · C12 | OK | prueba verde «C12 · cada dato del primer kit cita su fuente»; README con `## Pistas` (5 viñetas) y `## Diferencias esperadas` (menciona `guardadoEnHubSpot`, `hubspot_intento_en`, `Calendly`, `intentados`, `TBD-08`, `D10`; sin `TBD-21`) |
| RF-82 · C13 | OK | prueba verde «C13 · ambientes.json trae los dos perfiles y ningún secreto» (`kit.test.mjs:393-423` compara `calendly_url` con `src/config/publico.ts` leído como texto); medido: `grep -cE 'supabase\.co\|sb_secret_\|sb_publishable_\|_TOKEN\|_SECRET\|_KEY' replica/ambientes.json` → `0` · **Respuesta RF-82 · P1 cumplida** (`replica.invalid`, `centinela@replica.invalid`) |
| RF-82 · C14 | OK | `pnpm replica:check` exit 0 con `# fail 0` y los nombres «C1 · el primer kit se carga completo» y «C13 · ambientes.json…» en la salida; el script es `node --test "replica/**/*.test.mjs"` (empieza con `node --test`, sin `vitest` ni `install`) |
| RF-82 · C15 | **FAIL** | `node scripts/fabrica/config.mjs validar` → OK, pero `ver --clave gate.completo` → `["typecheck","lint","test","test:hooks","brain:check","spec:check","build"]` (falta `replica:check` tras `test`); `riesgo.reglas_proyecto` tiene 15 reglas y ninguna con `patron: "replica/**"`; `git diff origin/dev...HEAD -- factory.config.json ':(exclude).fabrica'` → vacío (0 líneas). El archivo que §4 de la spec marca «modificar» no cambió |

### INT-1 · integración (`replica/integracion.test.mjs`, 14 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| INT-1 · C1 | OK | prueba verde «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta» (`integracion.test.mjs:237-254`: 2 `GET` antes del abridor, `origen === D`, `Target.closeTarget`); `runner.mjs:334-365` |
| INT-1 · C2 | OK | prueba verde «INT-1 · C2 · kit y guardia cortan antes del navegador» (`:256-276`); orden `leerArgumentos` → `revisarAntesDeAbrir` (kit, cotas) → `crearGuardia`/`arrancar` en `runner.mjs:335-349` |
| INT-1 · C3 | OK | prueba verde «INT-1 · C3 · un email de otro dominio…» (`:278-308`: B-05 sin red ni abridor; email `<caso>-20270102-1200@<marca>` y `20270101-2330` con hora de Chile); `runner.mjs:273-286,343-345` · **Respuesta INT-1 · P2 cumplida** |
| INT-1 · C4 | OK | prueba verde «INT-1 · C4 · con el ambiente production, la corrida termina en NO CORRIÓ sin navegador ni red» (`:310-339`: abridor 0, red 0, `cargarEtapa` 0, `fetch` global 0, sin `valor-ficticio-hubspot`); `runner.mjs:351-355`; en `production` la guardia no usa red (`barreras.mjs:392-393`) · **Respuesta INT-1 · P1 y RF-74 · P1 cumplidas** |
| INT-1 · C5 | OK | prueba verde «INT-1 · C5 · después de escribir el lead, DETENIDO y ninguna escritura más» (`:341-377`: ningún `POST` tras el 503); `runner.mjs:398-404` |
| INT-1 · C6 | OK | prueba verde «INT-1 · C6 · una barrera que falla antes del primer POST deja NO CORRIÓ» (`:379-414`, incluye retomar con `--email` y `antesDeEscribir()` sin descripción; las dos imágenes previas no cuentan); `etapas.mjs:112-132,215-221` · **Respuesta RF-74 · nota cumplida** |
| INT-1 · C7 | OK | prueba verde «INT-1 · C7 · una escritura que el filtro deja pasar enciende la marca» (`:416-442`); `runner.mjs:362` (`alEscribir: () => marca.encender()`) |
| INT-1 · C8 | OK | prueba verde «INT-1 · C8 · la cota de cada etapa sale del registro de etapas» (`:444-476`, 59 999 ms sigue, 60 000 ms `NO CORRIÓ` con `1 minuto`) |
| INT-1 · C9 | OK | prueba verde «INT-1 · C9 · una imagen limpia por paso, en orden y tras la guardia» (`:478-506`: 23 pedidos, 7 `POST` con `apikey` e `image/png`, `Runtime.evaluate` antes de cada `captureScreenshot`, salud+centinela antes de cada `POST`) |
| INT-1 · C10 | OK | prueba verde «INT-1 · C10 · sin ocultar los secretos no se sube la imagen y la cadena sigue» (`:508-524`) |
| INT-1 · C11 | OK | prueba verde «INT-1 · C11 · ningún secreto sale en el resumen, las notas ni las URL» (`:526-556`); `runner.mjs:322-330` limpia resumen y `cadena` |
| INT-1 · C12 | OK | prueba verde «INT-1 · C12 · el navegador por omisión une Chromium, CDP y la pestaña filtrada» (`:613-683`: `--headless=new`, `ws://…/abc`, órdenes previas a `Page.navigate`, `enviar`, `kill`, ruta por omisión `/usr/bin/chromium`); `runner.mjs:235-259`, `navegador.mjs:302-306` |
| INT-1 · C13 | OK | prueba verde «INT-1 · C13 · ninguna prueba sale a la red real» (`:705-711`, al final del archivo); medido: `grep -cE 'railway\.app\|supabase\.co\|iapro\.cl\|node:net\|node:http' replica/integracion.test.mjs` → `0` |
| INT-1 · C14 | OK | `pnpm replica:check` → `# tests 119 · # pass 119 · # fail 0`; la salida trae los siete nombres pedidos (uno por archivo de prueba) |
| INT-1 · C15 | OK | medido: (a) `grep -rlE --exclude-dir=.fabrica --include='*.mjs' "from ['\"][^'\"]*src/\|import\(['\"][^'\"]*src/" replica/ \| grep -v '\.test\.mjs$'` → vacío; (b) `grep -rlF --exclude-dir=.fabrica "https://iapro.cl" replica/ \| grep -v '\.test\.mjs$'` → solo `replica/ambientes.json`; (c) `git diff origin/dev...HEAD --name-only -- src supabase docs/_md vitest.config.mts tsconfig.json eslint.config.mjs next.config.ts ':(exclude).fabrica'` → vacío |
| INT-1 · C16 | OK | prueba verde «INT-1 · C16 · la línea de comandos corre la réplica completa» (`:685-702`, dos `spawnSync` con `env = { PATH }`, status 1, `production` y `B-05` en la salida) |

## Integración · las cuatro clases (DF-043), medidas por mí sobre el diff completo

| Clase | Criterio | OK / FAIL | Evidencia |
|---|---|---|---|
| navegación | — | No aplica | la spec lo declara con motivo y cita (`01-spec-INT-1.md` §5: «No aplica: navegación — la tanda no crea ni cambia ninguna pantalla ni enlace de la app… skill `stack-app`, fila "Réplica autónoma"»); lo medí: el diff no toca `src/` (INT-1 · C15 (c) vacío) y `pnpm build` no muestra ninguna ruta nueva |
| permisos | INT-1 · C3, C4, C16 | OK | la app no tiene sesión ni roles (skill `stack-app`) y la tanda no agrega ningún Route Handler ni página; los «permisos» de la réplica son las barreras: `production` solo lectura codificado (`barreras.mjs:22` constante, `:211-214` B-04 rechaza perfil distinto y toda escritura) y la marca del lead (`:224-238` B-05); la corrida real corta antes de red y navegador (pruebas C4 y C16 verdes) |
| estados | INT-1 · C1, C2, C5, C6, C7, C8, C12 | OK | la tanda no toca la máquina de estados del lead (`paso_embudo`, `calificacion`: ningún archivo de `src/` ni `supabase/` en el diff); sus propios estados (`ETAPA LISTA` 0 · `DETENIDO` 3 · `NO CORRIÓ` 1) los decide el runner, no una pantalla (`runner.mjs:398-404` y `etapas.mjs:102-105`), y el recorrido de punta a punta tiene su prueba (`integracion.test.mjs`, 14 casos verdes) |
| documentos | INT-1 · C9, C10, C11, C13 | OK | la única salida escrita es la imagen PNG de cada paso al bucket `replica`, siempre con `fetch` simulado y datos inventados (`integracion.test.mjs:54-83`); ningún correo ni PDF; C13 prueba que ningún pedido sale a `calendly.com`, `facebook.com`, `connect.facebook.net`, `brevo.com`, `api.hubapi.com` ni al host de `production`; `globalThis.fetch` con 0 llamadas |

Las cuatro clases pasan, el alcance pasa y el gate está verde: **INTEGRACIÓN: PASA**. El FAIL de RF-82 · C15 es de un
bloque (configuración del gate), no de la integración entre bloques; lo decide `<responsable>` (DF-003).

## Alcance (archivo del diff → dentro / fuera)

| Archivo | Spec que lo nombra | Dentro / fuera |
|---|---|---|
| `package.json` | RF-82 §4 (`replica:check`) | dentro |
| `replica/Dockerfile`, `replica/package.json`, `replica/runner.mjs`, `replica/resultado.mjs`, `replica/topes.mjs`, `replica/runner.test.mjs` | RF-67 §4 | dentro |
| `replica/etapas.mjs`, `replica/evidencia.mjs`, `replica/etapas.test.mjs` | RF-68 §4 | dentro |
| `replica/barreras.mjs`, `replica/barreras.test.mjs` | RF-74 §4 | dentro |
| `replica/navegador.mjs`, `replica/navegador.test.mjs` | RF-69 §4 | dentro |
| `replica/limpiador.mjs`, `replica/limpiador.test.mjs` | RF-73 §4 | dentro |
| `replica/kit.mjs`, `replica/kit.test.mjs`, `replica/casos/diagnostico-califica-agenda/kit/{ficha.json,recorrido.json,README.md}`, `replica/casos/vigente.json`, `replica/ambientes.json` | RF-82 §4 | dentro |
| `replica/integracion.test.mjs` | INT-1 §4 | dentro |
| `factory.config.json` | RF-82 §4 «modificar» | **ausente** del diff (es el FAIL de C15; no es un archivo fuera de alcance) |

Nada fuera de alcance. El diff no toca `src/`, `supabase/`, `docs/_md/` (la Spec), `content/legal/`,
`docs/decisiones-equipo.md`, ningún `CLAUDE.md`, `.claude/`, `.github/`, `scripts/` ni `n8n/`
(`git diff --stat origin/dev...HEAD -- docs/_md content/legal docs/decisiones-equipo.md CLAUDE.md .claude .github scripts src supabase n8n ':(exclude).fabrica'` → vacío).

## Reglas duras (parte «auditor» de las skills de proyecto)

| Regla | OK / FAIL | Evidencia |
|---|---|---|
| `reglas-proyecto`: `docs/decisiones-equipo.md` y `content/legal/` sin cambios | OK | diff vacío en esas rutas (arriba) |
| Spec (`rutas.spec`) intacta (R4) | OK | `git diff … -- docs/_md` vacío; `pnpm spec:check` al día |
| `plataforma-datos`: clave de Supabase solo en `apikey`, nunca en la URL; nunca `NEXT_PUBLIC_SUPABASE_*`; la fábrica no habla con `<ref>.supabase.co` | OK | `evidencia.mjs:38`, `barreras.mjs:193`; `grep supabase.co` → 0 en `ambientes.json`, `runner.test.mjs`, `integracion.test.mjs`; ningún `NEXT_PUBLIC_` en el diff |
| `plataforma-datos`: la réplica no escribe en el portal de HubSpot ni en el proyecto de producción | OK | B-06/B-07 rechazan todo destino que no sea la app del ambiente o `replica_*`/bucket (`barreras.mjs:241-278`); B-09 rechaza `HUBSPOT_TOKEN` en el `env` (`:311-316`); `api.hubapi.com` no aparece en `replica/` |
| `plataforma-automatizacion`: ninguna llamada real a n8n, Calendly, Brevo ni Meta desde un test; ningún secreto en repo/test/log | OK | todos los tests con `fetch`, CDP, `WebSocket` y `spawn` simulados; INT-1 · C13 verde; CE2 OK; `Dockerfile` sin `secret|token|password|_key` |
| `plataforma-automatizacion`: el runner nunca reserva en Calendly ni llama a Meta (RN-29) | OK | `navegador.mjs:72-73` (filtro) y `barreras.mjs:247-252` (B-06), con pruebas RF-69 · C2, C3, C7, C8 y RF-74 · C10 |
| `stack-app`: `replica/` fuera de `src/`, sin importar la app salvo `src/lib/firma.ts` y catálogos; sin dependencias nuevas | OK | INT-1 · C15 (a) vacío (no importa nada de `src/`); `replica/package.json` sin dependencias; `package.json` raíz solo suma el script |
| `stack-app`: `pnpm build` si toca configuración o dependencias | OK | `pnpm build` exit 0 |
| Textos de interfaz solo en `src/content/` | No aplica | la tanda no tiene pantalla; las causas son salida del runner (RF-74 §3 NO lo fija) |

## FAIL

- **RF-82 · C15 · `factory.config.json` no fue modificado.** La spec (`01-spec-RF-82.md` §3 SÍ y §4) pide que
  `replica:check` entre en `gate.completo` justo después de `test` y que `riesgo.reglas_proyecto` sume la regla
  `replica/**` (`medio`, `excepto_tests: true`). Medido: `git diff origin/dev...HEAD -- factory.config.json ':(exclude).fabrica'`
  → vacío; `node scripts/fabrica/config.mjs ver --clave gate.completo` →
  `["typecheck","lint","test","test:hooks","brain:check","spec:check","build"]`; 15 reglas, ninguna `replica/**`.
  Efecto: el workflow `gate.yml` corre los pasos de `gate.completo`, así que las 119 pruebas de `replica/` **no corren en
  CI**; y los archivos de `replica/` (salvo `Dockerfile`, alto por `**/Dockerfile`) quedan en riesgo `bajo` para el
  script, en vez del `medio` que pide el pedido. Archivo: `factory.config.json`. Causa probable (hipótesis, sin leer los
  informes de los demás): `factory.config.json` es riesgo alto y «se cambia solo con el OK del responsable»
  (`factory.config.json` `_leeme`); si el candado del constructor no lo abre, la spec debió dejarlo como paso de
  `<responsable>` o `BLOQUEADO`, no como criterio C15.

## Avisos que no cambian el veredicto

- `pnpm brain:check` termina en 0 pero imprime ocho avisos `[tamano]` sobre `.claude/agents/*.md` (61-78 líneas, máximo
  60). Ya están así en `origin/dev`; este diff no toca `.claude/`. Para quien mantiene la fábrica.
- `pnpm lint` deja 28 avisos (`no-unused-vars`) en `src/lib/*.test.ts` y `src/lib/correos/secuencia-escritura.ts`, todos
  fuera del diff; 0 errores.
- `replica/kit.mjs` importa `./etapas.mjs` (para los nombres de etapa de RF-68) además de `node:fs|path|url`; la fila §4
  de RF-82 dice «solo `node:fs`, `node:path` y `node:url`». Es una importación relativa dentro de `replica/`, permitida
  por RF-67 §3 SÍ, y no viola RNF-10 ni ningún Cn; lo anoto por exactitud.
- `replica/navegador.mjs` limita `pestana.enviar` a `Runtime.evaluate` (`ORDENES_DE_LA_PESTANA`); INT-1 §3 lo describe
  sin esa lista. Es más cerrado que la spec (falla cerrada, RNF-09) y la prueba INT-1 · C12 pasa.
