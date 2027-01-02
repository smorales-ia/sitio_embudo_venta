# Construcción · tarea 162 · bloque 6/6 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/runner.mjs | M | `correrReplica` (la corrida completa: argumentos → kit → cotas → `crearGuardia` + `arrancar(lead)` → `production` en `NO CORRIÓ` → navegador en la `direccion` del perfil → `correrCadena` con `supabase` de `env`, `fetchImpl` con `protegerFetch`, `autorizar`, `lead` y `tomarFoto` = `capturaLimpia` + `ocultarPorCdp(pestana.enviar)` → resultado en el orden de §3 → resumen y `cadena` limpios → pestaña cerrada siempre). `crearAbridor` (`lanzarChromium` → `conectarCdp` → `crearPestana`; la pestaña cierra también Chromium; si la pestaña falla, mata Chromium y rechaza; ruta por omisión `/usr/bin/chromium`). Email `<caso>-<AAAAMMDD>-<HHMM>@<marca>` en hora de Chile con `Intl` (`America/Santiago`, `h23`). `principal` usa `correrReplica` por omisión y le pasa `env`. `correr` solo cambia su abridor por omisión a `crearAbridor()` |
| replica/etapas.mjs | M | Enganches opcionales en `correrCadena`: `contexto.lead`; con `autorizar`, `antesDeEscribir` espera el permiso y, si no llega `ok: true`, anota el rechazo (paso en curso) y lanza; desde ahí `paso` y `antesDeEscribir` lanzan sin ejecutar nada y, al volver la etapa, el rechazo manda sobre lo que ella haya hecho (aunque lo atrape). La marca solo se enciende tras `ok: true` y con `esEscrituraDelLead`, que ahora se importa de `barreras.mjs` (se quitó la copia local, con el mismo sentido). Con `tomarFoto(pestana, rotulo)` la imagen sale de ahí. Sin esas claves, igual que RF-68 |
| replica/evidencia.mjs | M | `guardarFoto` con `autorizar`: pide `{ metodo: "POST", url: <URL exacta>, desde: "supabase" }` antes del `fetch`; sin `ok: true` no sube y devuelve `rechazo` (la cadena se detiene) |
| replica/navegador.mjs | M | La pestaña expone `enviar(metodo, params)`: manda la orden CDP en su sesión con el mismo tope; cerrada, rechaza |

## Criterios → test que lo cubre
Todos en `replica/integracion.test.mjs` (`node --test replica/integracion.test.mjs` → 14/14 en verde).
- C1 → «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta»
- C2 → «INT-1 · C2 · kit y guardia cortan antes del navegador»
- C3 → «INT-1 · C3 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»
- C4 → «INT-1 · C4 · con el ambiente production, la corrida termina en NO CORRIÓ sin navegador ni red»
- C5 → «INT-1 · C5 · después de escribir el lead, DETENIDO y ninguna escritura más»
- C6 → «INT-1 · C6 · una barrera que falla antes del primer POST deja NO CORRIÓ»
- C7 → «INT-1 · C7 · una escritura que el filtro deja pasar enciende la marca»
- C8 → «INT-1 · C8 · la cota de cada etapa sale del registro de etapas»
- C9 → «INT-1 · C9 · una imagen limpia por paso, en orden y tras la guardia»
- C10 → «INT-1 · C10 · sin ocultar los secretos no se sube la imagen y la cadena sigue»
- C11 → «INT-1 · C11 · ningún secreto sale en el resumen, las notas ni las URL»
- C12 → «INT-1 · C12 · el navegador por omisión une Chromium, CDP y la pestaña filtrada»
- C13 → «INT-1 · C13 · ninguna prueba sale a la red real» y `grep -cE 'railway\.app|supabase\.co|iapro\.cl|node:net|node:http' replica/integracion.test.mjs` → `0`
- C14 → `pnpm replica:check`: código 0, `# tests 119`, `# pass 119`, `# fail 0`; están los siete nombres que pide el criterio
- C15 → (a) sin salida · (b) solo `replica/ambientes.json` · (c) sin salida (corridos tal como están escritos, tras `git fetch origin dev`)
- C16 → «INT-1 · C16 · la línea de comandos corre la réplica completa»

Además: `pnpm typecheck` sin errores; `pnpm exec eslint replica/` sin errores; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` → 0 («SIN PLANTILLAS»); `node scripts/fabrica/alcance.mjs verificar 162` → CE1, CE2 y CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de comportamiento. Dos decisiones que la spec deja al constructor (S2): `correrReplica` es una función aparte que reutiliza `leerArgumentos`, `armarCadena`, `cargadorConCota` y `lineasDeCadena`, sin tocar lo que fijan los criterios de `correr`; y en los cortes antes del navegador el resumen dice `Etapa: ninguna (la corrida se cortó antes de abrir el navegador)` y `Paso: argumentos|kit|cotas|guardia|ambiente|navegador`, para cumplir «nombra siempre la etapa y el paso» de §3.
- `etapas.mjs` usa ahora `esEscrituraDelLead` de `barreras.mjs` en vez de su copia local (§3 pide la de RF-74); `barreras.mjs` no se tocó.

## Notas fuera de alcance (FA-128, no aplicadas)
- `pestana.enviar` deja pasar cualquier orden CDP. Una etapa de #163 o #164 podría mandar `Fetch.disable` o `Target.*` y saltarse el filtro de RF-69. Propuesta para la tanda C: que `enviar` rechace los dominios `Fetch.` y `Target.` (solo los usa la propia pestaña).
- La guardia lee `GET /api/salud` y la fila centinela antes de cada subida de imagen (C9 lo exige): son dos lecturas por paso en `dev`. No es un problema con seis etapas, pero conviene tenerlo en cuenta si #163 y #164 suman muchos pasos.
- `correr` (sin guardia) sigue existiendo porque lo fijan las pruebas de los bloques 1 y 5. Con su nuevo abridor por omisión y `origen: null`, lanzaría Chromium, fallaría al crear la pestaña y lo cerraría. Nadie lo llama así: `principal` usa `correrReplica`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
