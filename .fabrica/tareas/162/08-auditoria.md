VEREDICTO: PASA

INTEGRACIÓN: PASA

# Auditoría ciega · tarea 162 · tanda B (réplica autónoma: runner, barreras, navegador, limpiador, kit e integración)

Modo tanda (DF-041 · DF-043). Medido el 2-ene-2027 sobre la cabeza de la rama `fabrica/162-replica-b-runner-barreras`
(commit `9494108`) contra `origin/dev` (`d7960b2`, que es también el merge-base). Leí solo las siete specs
(`01-spec-RF-67/68/69/73/74/82.md`, `01-spec-INT-1.md`), el diff, el código, las skills y mi auditoría anterior
(`08-*`); ningún informe de otro agente.

**Qué cambió desde mi FALLA anterior** (commit `7903558`, un solo FAIL: RF-82 · C15): `git diff --stat 7903558..HEAD -- . ':(exclude).fabrica'`
→ `factory.config.json | 7 +++++++` y nada más. Los 23 archivos de `replica/` y `package.json` son byte a byte los
mismos que ya medí; igual volví a correr todos los comandos sobre `9494108` y contrasté con el disco las líneas que cito
(FA-111). Con `factory.config.json` ahora modificado, RF-82 · C15 pasa y no queda ningún FAIL.

## Comandos que corrí (todos sobre `9494108`, en la nube, Node 22.24.0, pnpm 9.15.9, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff --shortstat origin/dev...HEAD -- . ':(exclude).fabrica'` | `25 files changed, 6264 insertions(+)` (0 borradas): `factory.config.json`, `package.json` + 23 bajo `replica/` |
| `node scripts/fabrica/alcance.mjs verificar 162` | `CE1 OK · 152 archivos, todos en la spec o en .fabrica/tareas/162/` · `CE2 OK · ninguna línea agregada calza con un patrón de secreto` · `CE3 OK · brain:check sin errores` · `Carril según el diff: sin-ui (revisores: seguridad, codigo)` · `Criterios estándar: CUMPLE` |
| `pnpm replica:check` (= `node --test "replica/**/*.test.mjs"`) | `# tests 119 · # pass 119 · # fail 0` |
| `TZ=UTC pnpm test` | `Test Files 73 passed (73) · Tests 928 passed (928)` |
| `pnpm typecheck` | `✓ Types generated successfully` · tsc sin errores · exit 0 |
| `pnpm lint` | `28 problems (0 errors, 28 warnings)` · exit 0 (avisos en `src/lib/*.test.ts`, fuera del diff); `pnpm exec eslint replica/` → exit 0 sin salida (sí revisa los `.mjs` de `replica/`) |
| `pnpm build` | exit 0 (rutas generadas; ninguna página nueva) |
| `pnpm test:hooks` | `# tests 1055 · # pass 1027 · # fail 0 · # skipped 28` |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` de `.claude/agents/*.md` y `[excepcion-nucleo]` de `respondedor-ciego.md`, ya así en `origin/dev`; este diff no toca `.claude/`) |
| `pnpm spec:check` | `✔ docs/brain/spec-mapa.md al día` · `118 archivos revisados · 0 errores · 0 avisos` |
| `node scripts/fabrica/config.mjs validar` | `OK · factory.config.json válido` |
| `node scripts/fabrica/config.mjs ver --clave gate.completo` | `["typecheck","lint","test","replica:check","test:hooks","brain:check","spec:check","build"]` |
| `node scripts/fabrica/config.mjs ver --clave gate.liviano` | `["test:hooks","brain:check","spec:check"]` (sin cambios) |
| `git diff origin/dev...HEAD -- factory.config.json ':(exclude).fabrica'` | solo líneas `+`: la regla `{ "nivel": "medio", "patron": "replica/**", "motivo": "réplica autónoma …", "excepto_tests": true }` al final de `riesgo.reglas_proyecto` y `"replica:check",` tras `"test",` en `gate.completo`; ninguna línea `-` |
| `git diff origin/dev...HEAD -- docs/_md content/legal docs/decisiones-equipo.md CLAUDE.md .claude .github scripts src supabase n8n plantillas ':(exclude).fabrica'` | vacío |

## Criterios estándar

| Criterio | OK / FAIL | Evidencia |
|---|---|---|
| CE1 solo archivos de las tablas §4 de las seis specs + carpeta de la tarea | OK | `alcance.mjs verificar 162`: `CE1 OK · 152 archivos, todos en la spec o en .fabrica/tareas/162/` |
| CE2 sin secretos en las líneas agregadas | OK | `CE2 OK`; `git diff … \| grep -c '^+.*NEXT_PUBLIC_'` → `0`; los valores de prueba son de baja entropía (`hmac-del-transporte`, `base-secreta-ejemplo`…) |
| CE3 `brain:check` sin errores | OK | `CE3 OK`; `pnpm brain:check` exit 0 |
| CE4 plantillas de producción | No aplica | el diff no toca `plantillas/produccion/**` |

## Criterios por RF

Convención: «prueba verde» = el caso con ese nombre exacto existe en el archivo citado (listado con
`grep -oE '^(test|it)\("[^"]+"'` sobre cada `replica/*.test.mjs`, salida literal revisada) y `pnpm replica:check`
terminó `# fail 0`. Donde el criterio es un comando, copio su salida.

### RF-67 · runner, línea de comandos, tres resultados y topes (`replica/runner.test.mjs`, 18 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-67 · C1 | OK | prueba verde «C1 · sin caso termina en NO CORRIÓ sin abrir el navegador»; `runner.mjs:57-59` (`falta la opción --caso`) antes de `abrirNavegador` (`:213`) |
| RF-67 · C2 | OK | prueba verde «C2 · un ambiente que no es dev ni production termina en NO CORRIÓ nombrándolo»; `runner.mjs:17,63-65` compara exacto contra `["dev","production"]` y cita el valor |
| RF-67 · C3 | OK | prueba verde «C3 · un argumento inválido termina en NO CORRIÓ nombrándolo»; `runner.mjs:47-67` (opción desconocida, repetida, sin valor, `--etapa` inexistente, `--caso` fuera de `^[a-z0-9]+(-[a-z0-9]+)*$`) |
| RF-67 · C4 | OK | prueba verde «C4 · una etapa que termina deja ETAPA LISTA con código 0»; `runner.mjs:219-224` |
| RF-67 · C5 | OK | prueba verde «C5 · cortarse después de escribir deja DETENIDO con código 3»; `runner.mjs:225-227` (`catch` → `marca.encendida ? DETENIDO : NO_CORRIO`) |
| RF-67 · C6 | OK | prueba verde «C6 · cortarse sin haber escrito deja NO CORRIÓ con código 1»; mismas líneas |
| RF-67 · C7 | OK | prueba verde «C7 · el navegador se abre una vez y lo que escribe la página enciende la marca»; `runner.mjs:213` `abrirNavegador({ origen: null, alEscribir: () => marca.encender() })` |
| RF-67 · C8 | OK | prueba verde «C8 · si el navegador no abre termina en NO CORRIÓ sin cargar etapas»; `runner.mjs:214-216` |
| RF-67 · C9 | OK | prueba verde «C9 · la cadena recibe las nueve claves fijadas»; `runner.mjs:129-139` devuelve exactamente `etapa, etapas, pestana, email, corrida, supabase, cargarEtapa, fetchImpl, marca` · Respuesta RF-68 · P1 cumplida |
| RF-67 · C10 | OK | prueba verde «C10 · solo la primera línea empieza con RESULTADO:»; `resultado.mjs:22-29` sangra toda línea que empiece con el prefijo |
| RF-67 · C11 | OK | prueba verde «C11 · la línea de comandos termina con el código de su resultado»; `runner.mjs:475-476` solo llama `principal()` si es el programa principal · Respuesta RF-73 · nota cumplida |
| RF-67 · C12 | OK | prueba verde «C12 · una etapa que pasa su cota se corta»; `runner.mjs:76-115` (`cargadorConCota` con `conTope(cota × MS_POR_MINUTO)` y `minutos(cota)`) |
| RF-67 · C13 | OK | prueba verde «C13 · cada espera tiene tope»; `topes.mjs:35-41` |
| RF-67 · C14 | OK | prueba verde «C14 · el tope del servicio cubre la cota de las etapas»; `topes.mjs:4,7` (12 y 20); las cotas de `etapas.mjs` suman 12 |
| RF-67 · C15 | OK | prueba verde «C15 · etapas que no caben en la cota no empiezan»; `runner.mjs:172-183` antes de abrir el navegador |
| RF-67 · C16 | OK | prueba verde «C16 · el tope del servicio termina una corrida colgada»; `runner.mjs:449-459` |
| RF-67 · C17 | OK | prueba verde «C17 · replica no trae dependencias ni importa la app»; `replica/package.json` leído: `private: true`, `type: module`, `engines.node ">=22"`, sin `dependencies`/`devDependencies`/`optionalDependencies`/`peerDependencies`; `ls replica/pnpm-lock.yaml replica/package-lock.json replica/yarn.lock` → los tres «No such file»; INT-1 · C15 (a) vacío |
| RF-67 · C18 | OK | prueba verde «C18 · el Dockerfile es Node 22 fijo con Chromium y sin dependencias»; medido: `grep -cE '^FROM ' replica/Dockerfile` → `1`; la línea `FROM node:22.24.0-bookworm-slim` calza el patrón; `grep -ciE 'secret\|token\|password\|_key'` → `0`; `grep -cE '^COPY \.\s'` → `0`; `COPY replica/ replica/` (l. 13), `USER node` (l. 15), `CMD ["node", "replica/runner.mjs"]` (l. 16); `chromium` y `--no-install-recommends` en l. 8 |
| RF-67 · C19 | OK | `pnpm lint` exit 0 con 0 errores; `pnpm exec eslint replica/` exit 0 |
| RF-67 · C20 | OK | `grep -cE 'railway\.app\|supabase\.co\|iapro\.cl' replica/runner.test.mjs` → `0` |

### RF-68 · etapas encadenadas con una imagen por paso (`replica/etapas.test.mjs`, 18 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-68 · C1 | OK | prueba verde «C1 · las seis etapas con nombre, orden y cota» |
| RF-68 · C2 | OK | prueba verde «C2 · todo da las seis y un nombre da solo esa» |
| RF-68 · C3 | OK | prueba verde «C3 · una etapa que no existe termina en NO CORRIÓ nombrándola»; `etapas.mjs:107-110` |
| RF-68 · C4 | OK | prueba verde «C4 · todo corre las seis seguidas con la misma pestaña»; `etapas.mjs:171-176` (`pestana` compartida en el contexto) · Respuesta RF-68 · P1 cumplida (`pestana`) |
| RF-68 · C5 | OK | prueba verde «C5 · si preguntas se detiene, cita no se ejecuta»; `etapas.mjs:240-248` |
| RF-68 · C6 | OK | prueba verde «C6 · un error después de avisar la escritura deja DETENIDO»; `etapas.mjs:127-131` enciende la marca, `:230-238` detiene con el paso fallido |
| RF-68 · C7 | OK | prueba verde «C7 · sin escritura avisada es NO CORRIÓ y al retomar es DETENIDO»; `etapas.mjs:102-105` (`email !== undefined` → DETENIDO) |
| RF-68 · C8 | OK | prueba verde «C8 · solo una escritura que no es del Supabase de pruebas cuenta como escrita»; `barreras.mjs:126-128` `esEscrituraDelLead` (solo `desde === "supabase"` no cuenta) · Respuesta RF-74 · nota cumplida |
| RF-68 · C9 | OK | prueba verde «C9 · una etapa sin módulo detiene la cadena nombrándola»; `etapas.mjs:157-164` (`paso: "cargar"`) |
| RF-68 · C10 | OK | prueba verde «C10 · un paso no declarado detiene la etapa»; `etapas.mjs:183-186,223-228` |
| RF-68 · C11 | OK | prueba verde «C11 · agregar una etapa no cambia las anteriores» |
| RF-68 · C12 | OK | prueba verde «C12 · una imagen por paso ejecutado, numerada y en orden»; `etapas.mjs:187-188` (`NN` correlativo global) |
| RF-68 · C13 | OK | prueba verde «C13 · un paso saltado no deja imagen y la numeración sigue»; `etapas.mjs:178-180` |
| RF-68 · C14 | OK | prueba verde «C14 · la imagen va al bucket replica con la clave solo en apikey»; `evidencia.mjs:23,36-40` |
| RF-68 · C15 | OK | prueba verde «C15 · si la imagen no se guarda, la cadena sigue y lo anota»; `evidencia.mjs:41,44` (motivo sin cuerpo ni clave), `etapas.mjs:151` |
| RF-68 · C16 | OK | prueba verde «C16 · si la foto falla, ese paso no sube imagen y la cadena sigue»; `etapas.mjs:134-141` · Respuesta RF-73 · P1 cumplida |
| RF-68 · C17 | OK | prueba verde «C17 · sin configuración completa no sube nada ni usa el fetch global»; `evidencia.mjs:15-21`; `globalThis.fetch` no aparece en `evidencia.mjs` |
| RF-68 · C18 | OK | prueba verde «C18 · el cargador por omisión da null si el módulo no existe»; `ls -d replica/etapas` → «No such file» (Respuesta RF-68 · P2) |

### RF-69 · navegador a 375 px con filtro de red (`replica/navegador.test.mjs`, 17 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-69 · C1 | OK | prueba verde «C1 · solo escribe en el origen exacto del ambiente»; `navegador.mjs:58-83` (`url.origin === delAmbiente`) |
| RF-69 · C2 | OK | prueba verde «C2 · Meta se bloquea siempre y solo Meta»; `navegador.mjs:29-36,72` |
| RF-69 · C3 | OK | prueba verde «C3 · todo POST a calendly.com se bloquea»; `navegador.mjs:73` |
| RF-69 · C4 | OK | prueba verde «C4 · lo que no se puede leer se bloquea»; `navegador.mjs:62-68,76-82` (`no_reconocida`, nunca lanza) |
| RF-69 · C5 | OK | prueba verde «C5 · el filtro y los 375 px están puestos antes de navegar»; `navegador.mjs:224-231` antes de exponer `navegar` |
| RF-69 · C6 | OK | prueba verde «C6 · bloquea y anota la escritura fuera del origen»; `navegador.mjs:86-95` (sin query ni cuerpo) |
| RF-69 · C7 | OK | prueba verde «C7 · el Pixel queda intentado, nunca enviado»; `navegador.mjs:166-168` |
| RF-69 · C8 | OK | prueba verde «C8 · ningún POST llega a calendly.com»; `navegador.mjs:186-199` (filtro en cada destino adjunto antes de `Runtime.runIfWaitingForDebugger`) |
| RF-69 · C9 | OK | prueba verde «C9 · sin filtro o sin 375 px no navega»; `navegador.mjs:232-237` |
| RF-69 · C10 | OK | prueba verde «C10 · una petición o un destino que no se puede filtrar no corre»; `navegador.mjs:193-197` (`Target.detachFromTarget`) |
| RF-69 · C11 | OK | prueba verde «C11 · más de 375 px queda como hallazgo con la pantalla y el ancho»; `navegador.mjs:270-288` |
| RF-69 · C12 | OK | prueba verde «C12 · una página que no carga corta en su tope»; `navegador.mjs:241-267` (el error nombra solo la ruta) |
| RF-69 · C13 | OK | prueba verde «C13 · la foto es la imagen de la pantalla y cerrar cierra la pestaña»; `navegador.mjs:291-295` `foto()` sin argumento · Respuesta RF-69 · P2 cumplida |
| RF-69 · C14 | OK | prueba verde «C14 · el transporte CDP empareja respuestas, errores y eventos» |
| RF-69 · C15 | OK | prueba verde «C15 · lanzar Chromium entrega su dirección o corta en el tope» |
| RF-69 · C16 | OK | prueba verde «C16 · cada escritura que pasa avisa antes de seguir»; `navegador.mjs:171-178` (espera la promesa; si rechaza, corta y anota `no_reconocida`) |
| RF-69 · C17 | OK | medido: `grep -oE "from ['\"][^'\"]+['\"]" replica/navegador.mjs \| grep -v "['\"]node:"` → vacío; `grep -cE "require\(\|import\(" replica/navegador.mjs` → `0`; `grep -cE "node:child_process\|node:net\|node:http\|fetch\(\|new WebSocket\(" replica/navegador.test.mjs` → `0`; `node --test replica/navegador.test.mjs` verde dentro de `replica:check` |

### RF-73 · limpiador de secretos (`replica/limpiador.test.mjs`, 18 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-73 · C1 | OK | prueba verde «C1 · cada secreto conocido queda como [oculto]» |
| RF-73 · C2 | OK | prueba verde «C2 · un secreto que se define después del arranque también se oculta»; `limpiador.mjs:47-53` lee `env` en cada limpieza |
| RF-73 · C3 | OK | prueba verde «C3 · una firma calculada no aparece ni entera ni su v1» |
| RF-73 · C4 | OK | prueba verde «C4 · oculta la forma codificada y el valor más largo primero»; `limpiador.mjs:55-59` |
| RF-73 · C5 | OK | prueba verde «C5 · los vacíos no se buscan y el nombre de la variable queda»; `limpiador.mjs:28,51` |
| RF-73 · C6 | OK | prueba verde «C6 · la lista de secretos conocidos es la de RNF-02 y RNF-07»; `limpiador.mjs:11-23` (11 nombres en el orden de la spec, congelada), `:8` `OCULTO` |
| RF-73 · C7 | OK | prueba verde «C7 · la fila de datos sale limpia, con null distinto de vacío y sin tocar el original» |
| RF-73 · C8 | OK | prueba verde «C8 · un mensaje de error y su causa salen limpios» |
| RF-73 · C9 | OK | prueba verde «C9 · la consola y los flujos de salida pasan por el limpiador» |
| RF-73 · C10 | OK | prueba verde «C10 · un error sin capturar sale limpio» |
| RF-73 · C11 | OK | prueba verde «C11 · lo que sale por la red hacia el Supabase de pruebas va limpio y con su clave»; `limpiador.mjs:184-194` (encabezados y binarios intactos) |
| RF-73 · C12 | OK | prueba verde «C12 · la imagen del paso se toma con los secretos ya ocultos en la pantalla»; `limpiador.mjs:200-211` devuelve los bytes · Respuesta RF-73 · P1 cumplida |
| RF-73 · C13 | OK | prueba verde «C13 · si no se puede ocultar, la imagen no se toma y capturaLimpia lanza»; `limpiador.mjs:25,201-205` (mensaje exacto, sin `cause`) |
| RF-73 · C14 | OK | prueba verde «C14 · por CDP la pantalla cambia cada valor por [oculto] antes de la imagen»; `limpiador.mjs:217-238` |
| RF-73 · C15 | OK | prueba verde «C15 · si el navegador no confirma que ocultó, no hay imagen»; `limpiador.mjs:239-246` |
| RF-73 · C16 | OK | prueba verde «C16 · importar el runner no instala el limpiador»; `runner.mjs:431-434` solo dentro de `principal()` · Respuesta RF-73 · nota cumplida |
| RF-73 · C17 | OK | prueba verde «C17 · principal protege la consola y la red de la corrida»; `runner.mjs:422-434` (`env`, `consola`, `proceso` inyectables; protección antes de leer argumentos) |
| RF-73 · C18 | OK | prueba verde «C18 · el runner nombra lo que recibió sin mostrar un secreto» |
| RF-73 · C19 | OK | medido: `grep -nE 'crearLimpiador\(\|protegerConsola\(\|protegerFetch\(\|globalThis\.fetch\s*=' replica/runner.mjs` → líneas 322, 383, 432, 433, 434 (los cuatro patrones); `grep -nE '^\s*import\b' replica/limpiador.mjs` → solo `node:buffer` y `node:util` |

### RF-74 · las diez barreras (`replica/barreras.test.mjs`, 21 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-74 · C1 | OK | prueba verde «C1 · las diez barreras con su nombre»; `barreras.mjs:6-22` (`BARRERAS` congelada, `PERFIL_PRODUCTION = "solo_lectura"`) |
| RF-74 · C2 | OK | prueba verde «C2 · ambiente válido e inválido»; `barreras.mjs:131-142` |
| RF-74 · C3 | OK | prueba verde «C3 · la dirección no cambia en tiempo de ejecución»; `barreras.mjs:333-347,355` (`structuredClone` congelado al crear la guardia) |
| RF-74 · C4 | OK | prueba verde «C4 · origen efectivo válido e inválido»; `barreras.mjs:145-163` (sin `desde` → falla) · Respuesta RF-74 · nota cumplida |
| RF-74 · C5 | OK | prueba verde «C5 · base correcta con salud ok y centinela»; `barreras.mjs:176-199` (dos `GET`, clave solo en `apikey`, email codificado en la URL) |
| RF-74 · C6 | OK | prueba verde «C6 · base dudosa falla cerrada»; `barreras.mjs:181-186,196-202` (causas fijas, sin el mensaje de la excepción) |
| RF-74 · C7 | OK | prueba verde «C7 · perfil del ambiente»; `barreras.mjs:207-221` |
| RF-74 · C8 | OK | pruebas verdes «C8 · production solo admite el perfil solo_lectura» y «C8 · con el ambiente production, cualquier POST termina en NO CORRIÓ»; `barreras.mjs:211-214`; en `production` la guardia no evalúa B-03 ni B-05 (`:392-393,403,409`) · Respuesta RF-74 · P1 cumplida |
| RF-74 · C9 | OK | prueba verde «C9 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»; `barreras.mjs:224-238` (dominio sin mayúsculas, nombre «Réplica» en NFC) |
| RF-74 · C10 | OK | prueba verde «C10 · red fuera del ambiente»; `barreras.mjs:241-259` (Meta siempre, `POST` a Calendly, memoria solo en `/rest/v1/replica_` y `/storage/v1/object/replica/`) |
| RF-74 · C11 | OK | prueba verde «C11 · sin correos ni rutas no declaradas»; `barreras.mjs:37-45` (lista cerrada) |
| RF-74 · C12 | OK | prueba verde «C12 · estado del lead que la etapa acepta»; `barreras.mjs:300` (la causa nombra la etapa) |
| RF-74 · C13 | OK | prueba verde «C13 · secretos del ambiente, incluido uno que aparece después del arranque»; `barreras.mjs:306-322,361` (`env` se relee en cada llamada) |
| RF-74 · C14 | OK | prueba verde «C14 · nada se borra»; `barreras.mjs:325-330` |
| RF-74 · C15 | OK | prueba verde «C15 · una barrera que falla antes del primer POST deja NO CORRIÓ»; `barreras.mjs:363-376` (la primera falla queda fija) · Respuesta RF-74 · nota cumplida |
| RF-74 · C16 | OK | prueba verde «C16 · después de escribir el lead, DETENIDO y ninguna escritura más»; `barreras.mjs:398,412` (`escribioLead` solo con `ok` y `esEscrituraDelLead`) · Respuesta RF-74 · nota cumplida |
| RF-74 · C17 | OK | prueba verde «C17 · la base se comprueba antes de cada escritura»; `barreras.mjs:409` (B-03 al final de cada `antesDeEscribir` en `dev`) |
| RF-74 · C18 | OK | prueba verde «C18 · las causas no traen secretos»; todas las causas de `barreras.mjs` son literales o nombran variables/etapas (`:315,319` solo nombres) |
| RF-74 · C19 | OK | prueba verde «C19 · barreras.mjs solo usa módulos de Node»; `grep -cE '^\s*import\b' replica/barreras.mjs` → `0` (solo nativos) |
| RF-74 · C20 | OK | prueba verde «C20 · qué cuenta como escritura del lead»; `barreras.mjs:126-128` · Respuesta RF-74 · nota cumplida |

### RF-82 · kit, ambientes y `replica:check` (`replica/kit.test.mjs`, 13 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| RF-82 · C1 | OK | prueba verde «C1 · el primer kit se carga completo»; `recorrido.json` con `celular: "+56900000000"` · Respuesta RF-82 · P2 cumplida |
| RF-82 · C2 | OK | prueba verde «C2 · sin ficha nombra el archivo» |
| RF-82 · C3 | OK | prueba verde «C3 · sin ficha termina en NO CORRIÓ nombrando el archivo»; `runner.mjs:159-170,204-206` (`cargarKit` antes del navegador, faltantes en el resumen) · Respuesta RF-69 · P2 cumplida (firma de `correr`) |
| RF-82 · C4 | OK | prueba verde «C4 · sin la decisión de cookies nombra el campo»; `kit.mjs:17-26` (los ocho campos) |
| RF-82 · C5 | OK | prueba verde «C5 · una sección de la ficha o del README que falta se nombra»; `kit.mjs:29` (las seis secciones) |
| RF-82 · C6 | OK | prueba verde «C6 · un texto de la ficha sin su clave de src/content se nombra» |
| RF-82 · C7 | OK | prueba verde «C7 · null no es lo mismo que vacío» |
| RF-82 · C8 | OK | prueba verde «C8 · un kit nuevo completo se carga sin ningún cambio de código»; medido: `grep -rl --exclude-dir=.fabrica --include='*.mjs' "diagnostico-califica-agenda" replica/ \| grep -v '\.test\.mjs$'` → vacío |
| RF-82 · C9 | OK | prueba verde «C9 · un nombre de caso inválido no lee ningún archivo»; `kit.mjs:14` |
| RF-82 · C10 | OK | prueba verde «C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo»; `replica/casos/vigente.json` = `{ "caso": "diagnostico-califica-agenda" }` |
| RF-82 · C11 | OK | prueba verde «C11 · la ficha del primer kit trae los valores que fija la Spec» |
| RF-82 · C12 | OK | prueba verde «C12 · cada dato del primer kit cita su fuente»; README leído: `## Pistas` con 5 viñetas `- `; `## Diferencias esperadas` nombra `guardadoEnHubSpot`, `hubspot_intento_en`, `Calendly`, `intentados`, `TBD-08`, `D10` y no `TBD-21` |
| RF-82 · C13 | OK | prueba verde «C13 · ambientes.json trae los dos perfiles y ningún secreto»; `ambientes.json` leído: `dev` con `direccion https://sitioembudoventa-dev.up.railway.app`, `perfil escribe`, `centinela { email: centinela@replica.invalid, supabase: ok }`, `marca replica.invalid`, `topes { corridas_por_dia: 6 }`, `freno REPLICA_PAUSA`, `calendly_url` igual a `calendlyUrl`/`calendlyUrlEscritura` de `src/config/publico.ts:10,21`, `correos false`; `production` con `https://iapro.cl` y `solo_lectura`; `grep -cE 'supabase\.co\|sb_secret_\|sb_publishable_\|_TOKEN\|_SECRET\|_KEY' replica/ambientes.json` → `0` · Respuesta RF-82 · P1 cumplida |
| RF-82 · C14 | OK | `pnpm replica:check` exit 0 con `# fail 0` y los nombres «C1 · el primer kit se carga completo» y «C13 · ambientes.json trae los dos perfiles y ningún secreto» en la salida; el script (`package.json` l. 12) es `node --test "replica/**/*.test.mjs"`: empieza con `node --test`, sin `vitest` ni `install` |
| RF-82 · C15 | OK | `node scripts/fabrica/config.mjs validar` → `OK · factory.config.json válido`; `ver --clave gate.completo` → `["typecheck","lint","test","replica:check","test:hooks","brain:check","spec:check","build"]` (en ese orden); `gate.liviano` → `["test:hooks","brain:check","spec:check"]`; `riesgo.reglas_proyecto` leído: 16 reglas, la 16.ª `{ nivel: "medio", patron: "replica/**", excepto_tests: true, motivo: "réplica autónoma del embudo: el runner escribe en el ambiente dev y manda el navegador (Spec §7)" }` (`factory.config.json:237-242`); `git diff origin/dev...HEAD -- factory.config.json ':(exclude).fabrica'` → solo líneas `+` en `riesgo.reglas_proyecto` y `gate.completo`, ninguna `-` (las 15 de antes sin cambios) |

### INT-1 · integración (`replica/integracion.test.mjs`, 14 casos)

| RF · criterio | OK / FAIL | Evidencia |
|---|---|---|
| INT-1 · C1 | OK | prueba verde «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta»; `runner.mjs:334-365` (guardia con sus 2 `GET` antes del abridor; `origen: perfil.direccion`) y `:395` (`cerrarSinFallar`) |
| INT-1 · C2 | OK | prueba verde «INT-1 · C2 · kit y guardia cortan antes del navegador»; orden `leerArgumentos` (`:335`) → `revisarAntesDeAbrir` (kit, cotas; `:338`) → `crearGuardia`/`arrancar` (`:347-349`) → navegador (`:362`) |
| INT-1 · C3 | OK | prueba verde «INT-1 · C3 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»; `runner.mjs:273-286,343-345` (`<caso>-AAAAMMDD-HHMM@<marca>` en `America/Santiago`, `hourCycle: h23`) · Respuesta INT-1 · P2 cumplida |
| INT-1 · C4 | OK | prueba verde «INT-1 · C4 · con el ambiente production, la corrida termina en NO CORRIÓ sin navegador ni red»; `runner.mjs:351-355`; en `production` la guardia no usa red (`barreras.mjs:392-393`) · Respuestas INT-1 · P1 y RF-74 · P1 cumplidas |
| INT-1 · C5 | OK | prueba verde «INT-1 · C5 · después de escribir el lead, DETENIDO y ninguna escritura más»; `runner.mjs:399-404` (orden (1)–(4) de la spec, literal) |
| INT-1 · C6 | OK | prueba verde «INT-1 · C6 · una barrera que falla antes del primer POST deja NO CORRIÓ»; `etapas.mjs:112-132,215-221` (el rechazo de la guardia manda aunque la etapa lo atrape; la marca solo tras `ok: true` y `esEscrituraDelLead`) · Respuesta RF-74 · nota cumplida |
| INT-1 · C7 | OK | prueba verde «INT-1 · C7 · una escritura que el filtro deja pasar enciende la marca»; `runner.mjs:362` (`alEscribir: () => marca.encender()`) |
| INT-1 · C8 | OK | prueba verde «INT-1 · C8 · la cota de cada etapa sale del registro de etapas» |
| INT-1 · C9 | OK | prueba verde «INT-1 · C9 · una imagen limpia por paso, en orden y tras la guardia»; `runner.mjs:378-379` (`tomarFoto` = `capturaLimpia` + `ocultarPorCdp(pestana.enviar)`), `evidencia.mjs:24-34` (`autorizar` con la URL exacta antes de subir) |
| INT-1 · C10 | OK | prueba verde «INT-1 · C10 · sin ocultar los secretos no se sube la imagen y la cadena sigue»; `etapas.mjs:134-141` · Respuesta RF-73 · P1 cumplida |
| INT-1 · C11 | OK | prueba verde «INT-1 · C11 · ningún secreto sale en el resumen, las notas ni las URL»; `runner.mjs:322-330` limpia resumen y `cadena`; `:383` `protegerFetch` |
| INT-1 · C12 | OK | prueba verde «INT-1 · C12 · el navegador por omisión une Chromium, CDP y la pestaña filtrada»; `runner.mjs:235-259` (`crearAbridor`, ruta por omisión `/usr/bin/chromium` l. 21, cierra Chromium si `crearPestana` falla), `navegador.mjs:302-306` (`enviar`) · Respuesta RF-69 · P2 cumplida |
| INT-1 · C13 | OK | prueba verde «INT-1 · C13 · ninguna prueba sale a la red real»; medido: `grep -cE 'railway\.app\|supabase\.co\|iapro\.cl\|node:net\|node:http' replica/integracion.test.mjs` → `0` |
| INT-1 · C14 | OK | `pnpm replica:check` → `# tests 119 · # pass 119 · # fail 0`; la salida trae los siete nombres pedidos, uno por archivo de prueba |
| INT-1 · C15 | OK | medido: (a) `grep -rlE --exclude-dir=.fabrica --include='*.mjs' "from ['\"][^'\"]*src/\|import\(['\"][^'\"]*src/" replica/ \| grep -v '\.test\.mjs$'` → vacío; (b) `grep -rlF --exclude-dir=.fabrica "https://iapro.cl" replica/ \| grep -v '\.test\.mjs$'` → solo `replica/ambientes.json`; (c) `git diff origin/dev...HEAD --name-only -- src supabase docs/_md vitest.config.mts tsconfig.json eslint.config.mjs next.config.ts ':(exclude).fabrica'` → vacío |
| INT-1 · C16 | OK | prueba verde «INT-1 · C16 · la línea de comandos corre la réplica completa»; `runner.mjs:429,464` (`principal` usa `correrReplica` con el `env` recibido) · Respuesta INT-1 · P1 cumplida |

## Integración · las cuatro clases (DF-043), medidas por mí sobre el diff completo

| Clase | Criterio | OK / FAIL | Evidencia |
|---|---|---|---|
| navegación | — | No aplica | la spec lo declara con motivo y cita (`01-spec-INT-1.md` §5: «No aplica: navegación — la tanda no crea ni cambia ninguna pantalla ni enlace de la app… skill `stack-app`, fila "Réplica autónoma"»); lo medí: el diff no toca `src/` (INT-1 · C15 (c) vacío) y `pnpm build` no muestra ninguna ruta nueva |
| permisos | INT-1 · C3, C4, C16 | OK | la app no tiene sesión ni roles (skill `stack-app`) y la tanda no agrega ningún Route Handler ni página; los «permisos» de la réplica son las barreras: `production` solo lectura codificado (`barreras.mjs:22` constante, `:211-214` B-04 rechaza perfil distinto y toda escritura) y la marca del lead (`:224-238` B-05); la corrida real corta antes de red y navegador (`runner.mjs:349,351-355`; pruebas C4 y C16 verdes) |
| estados | INT-1 · C1, C2, C5, C6, C7, C8, C12 | OK | la tanda no toca la máquina de estados del lead (`paso_embudo`, `calificacion`: ningún archivo de `src/` ni `supabase/` en el diff); sus propios estados (`ETAPA LISTA` 0 · `DETENIDO` 3 · `NO CORRIÓ` 1) los decide el runner, no una pantalla (`runner.mjs:399-404`, `etapas.mjs:102-105`, `barreras.mjs:363-376`), y el recorrido de punta a punta tiene su prueba (`integracion.test.mjs`, 14 casos verdes) |
| documentos | INT-1 · C9, C10, C11, C13 | OK | la única salida escrita es la imagen PNG de cada paso al bucket `replica`, siempre con `fetch` simulado y datos inventados; ningún correo ni PDF; C13 prueba que ningún pedido sale a `calendly.com`, `facebook.com`, `connect.facebook.net`, `brevo.com`, `api.hubapi.com` ni al host de `production`, y `globalThis.fetch` queda con 0 llamadas |

Las cuatro clases pasan, el alcance pasa y el gate (medido por mí una sola vez sobre la cabeza de la tanda) está verde:
**INTEGRACIÓN: PASA**.

## Alcance (archivo del diff → dentro / fuera)

| Archivo | Spec que lo nombra | Dentro / fuera |
|---|---|---|
| `factory.config.json` | RF-82 §4 «modificar» | dentro (solo `gate.completo` y `riesgo.reglas_proyecto`, como pide C15) |
| `package.json` | RF-82 §4 (`replica:check`) | dentro (una línea agregada) |
| `replica/Dockerfile`, `replica/package.json`, `replica/runner.mjs`, `replica/resultado.mjs`, `replica/topes.mjs`, `replica/runner.test.mjs` | RF-67 §4 | dentro |
| `replica/etapas.mjs`, `replica/evidencia.mjs`, `replica/etapas.test.mjs` | RF-68 §4 | dentro |
| `replica/barreras.mjs`, `replica/barreras.test.mjs` | RF-74 §4 | dentro |
| `replica/navegador.mjs`, `replica/navegador.test.mjs` | RF-69 §4 | dentro |
| `replica/limpiador.mjs`, `replica/limpiador.test.mjs` | RF-73 §4 | dentro |
| `replica/kit.mjs`, `replica/kit.test.mjs`, `replica/casos/diagnostico-califica-agenda/kit/{ficha.json,recorrido.json,README.md}`, `replica/casos/vigente.json`, `replica/ambientes.json` | RF-82 §4 | dentro |
| `replica/integracion.test.mjs` | INT-1 §4 | dentro |

Nada fuera de alcance. El diff no toca `src/`, `supabase/`, `docs/_md/` (la Spec), `content/legal/`,
`docs/decisiones-equipo.md`, ningún `CLAUDE.md`, `.claude/`, `.github/`, `scripts/`, `n8n/` ni `plantillas/`
(`git diff --stat origin/dev...HEAD -- docs/_md content/legal docs/decisiones-equipo.md CLAUDE.md .claude .github scripts src supabase n8n plantillas ':(exclude).fabrica'` → vacío).
Los 23 archivos de `replica/` y `package.json` son idénticos a los que medí en `7903558` (`git diff --stat 7903558..HEAD -- . ':(exclude).fabrica'` → solo `factory.config.json`).

## Reglas duras (parte «auditor» de las skills de proyecto)

| Regla | OK / FAIL | Evidencia |
|---|---|---|
| `reglas-proyecto`: `docs/decisiones-equipo.md` y `content/legal/` sin cambios | OK | diff vacío en esas rutas (arriba) |
| Spec (`rutas.spec`) intacta (R4) | OK | `git diff … -- docs/_md` vacío; `pnpm spec:check` al día |
| `plataforma-datos`: clave de Supabase solo en `apikey`, nunca en la URL; nunca `NEXT_PUBLIC_SUPABASE_*`; la fábrica no habla con `<ref>.supabase.co` | OK | `evidencia.mjs:38`, `barreras.mjs:193`; `grep -rnE 'supabase\.co\|ymoppdobhtffxoojkskt\|NEXT_PUBLIC_' replica/` → solo la propia prueba de prohibición en `kit.test.mjs:419` y accesos a la sección `ficha.supabase` (ningún host real); 0 líneas `+` con `NEXT_PUBLIC_` en el diff |
| `plataforma-datos`: la réplica no escribe en el portal de HubSpot ni en el proyecto de producción | OK | B-06/B-07 rechazan todo destino que no sea la app del ambiente o `replica_*`/bucket (`barreras.mjs:241-278`); B-09 rechaza `HUBSPOT_TOKEN` en el `env` (`:311-316`); `grep -rl "api.hubapi.com" replica/` → vacío |
| `plataforma-automatizacion`: ninguna llamada real a n8n, Calendly, Brevo ni Meta desde un test; ningún secreto en repo/test/log | OK | todos los tests con `fetch`, CDP, `WebSocket` y `spawn` simulados; INT-1 · C13 verde; CE2 OK; `Dockerfile` sin `secret\|token\|password\|_key` |
| `plataforma-automatizacion`: el runner nunca reserva en Calendly ni llama a Meta (RN-29) | OK | `navegador.mjs:72-73` (filtro) y `barreras.mjs:247-252` (B-06), con pruebas RF-69 · C2, C3, C7, C8 y RF-74 · C10 |
| `stack-app`: `replica/` fuera de `src/`, sin importar la app salvo `src/lib/firma.ts` y catálogos; sin dependencias nuevas | OK | INT-1 · C15 (a) vacío (no importa nada de `src/`); `replica/package.json` sin dependencias; `package.json` raíz solo suma el script; lockfile de la raíz sin cambios |
| `stack-app`: `pnpm build` si toca configuración o dependencias | OK | `pnpm build` exit 0 |
| `stack-app` / `fabrica`: el gate completo corre los `.mjs` nuevos | OK | `gate.completo` ahora incluye `replica:check` (C15); `pnpm lint` los revisa (`pnpm exec eslint replica/` exit 0) |
| Textos de interfaz solo en `src/content/` | No aplica | la tanda no tiene pantalla; las causas son salida del runner (RF-74 §3 NO lo fija) |

## FAIL

Ninguno. El único FAIL de mi auditoría anterior (RF-82 · C15, `factory.config.json` sin modificar en `7903558`) quedó
resuelto en `9494108`: el diff trae exactamente las dos adiciones que pide la spec y `config.mjs validar` está en OK.

## Avisos que no cambian el veredicto

- `pnpm brain:check` termina en 0 pero imprime avisos `[tamano]` sobre `.claude/agents/*.md` (61-78 líneas, máximo
  60) y un `[excepcion-nucleo]` en `respondedor-ciego.md:3` (cita ADR-011, que no existe). Ya están así en
  `origin/dev`; este diff no toca `.claude/`. Para quien mantiene la fábrica.
- `pnpm lint` deja 28 avisos (`no-unused-vars`) en `src/lib/*.test.ts` y `src/lib/correos/secuencia-escritura.ts`, todos
  fuera del diff; 0 errores.
- `replica/kit.mjs:9` importa `./etapas.mjs` (para los nombres de etapa de RF-68) además de `node:fs|path|url`; la fila §4
  de RF-82 dice «solo `node:fs`, `node:path` y `node:url`». Es una importación relativa dentro de `replica/`, permitida
  por RF-67 §3 SÍ y C17, y no viola RNF-10 ni ningún Cn; lo anoto por exactitud.
- `replica/navegador.mjs:302-306` limita `pestana.enviar` a `ORDENES_DE_LA_PESTANA` (solo `Runtime.evaluate`); INT-1 §3 lo
  describe sin esa lista. Es más cerrado que la spec (falla cerrada, RNF-09) y la prueba INT-1 · C12 pasa.
- `barreras.mjs:247` bloquea en B-06 todo `facebook.net` (no solo el host exacto `connect.facebook.net` que nombra
  RF-74 §3). Más cerrado que la spec, sin efecto en ningún Cn.
- Con la regla `replica/**` en medio, un PR futuro que solo agregue un kit sale `medio` y no `bajo` (lo anticipa
  `01-spec-RF-82.md` §6). Es lo que pidió el issue; lo decide `<responsable>`.
