# Construcción · tarea 162 · bloque 5/6 · RF-82 · vuelta 1
Estado: LISTA

BLOQUEADO: C15 pide cambiar `factory.config.json` (sumar `replica:check` a `gate.completo` y la regla `replica/**` a `riesgo.reglas_proyecto`), que es ruta fija del candado del constructor («solo con el OK del responsable del proyecto», ADR-028) y esta tanda no tiene llave (`.fabrica/llave.json` no existe en `origin/dev`). No se tocó ni se rodeó; el cambio exacto está abajo, en «Lo que queda para el responsable». El resto del bloque (C1 a C14) está construido y en verde.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/kit.mjs | A | `cargarKit(caso, { raiz })` y `leerVigente({ raiz })` (§3 SÍ). Valida el nombre del caso antes de leer (`^[a-z0-9]+(-[a-z0-9]+)*$`; vacío se nombra «vacío»); lee `recorrido.json`, `ficha.json` y `README.md` y junta una entrada de `faltantes` por archivo o campo, con la ruta relativa a la raíz (`<caso>/kit/<archivo> · <campo>: <qué pasa>`). Recorrido: los 8 campos presentes y no `null`, `cookies` ∈ {aceptar, rechazar}, `bot` booleano. Ficha: las 6 secciones, `pantallas` lista no vacía, cada `textos[]`/`botones[]` con `clave` que empieza con `src/content/`, etapas de `supabase`/`hubspot` solo de RF-68 (reutiliza `ETAPAS` de `etapas.mjs`, FA-125), `pixel` y `recordatorios` listas, `correos` objeto. README: encabezados `## Pistas` y `## Diferencias esperadas`. `null` y `""` se conservan (`JSON.parse` sin normalizar; no se revisan los valores de las filas). Lectura síncrona (`readFileSync`): así el runner no suma esperas de E/S antes de abrir el navegador y las pruebas con relojes simulados de bloques anteriores no cambian. Solo `node:fs`, `node:path`, `node:url` y el módulo local de etapas. No nombra ningún caso (C8) |
| replica/runner.mjs | M | `correr` llama a `cargarKit(args.caso)` justo después de `leerArgumentos` y antes de las cotas, del navegador y de la red (orden de `01-spec-INT-1.md` línea 56); con `ok: false` devuelve `NO CORRIÓ` (1) con la causa «el kit del caso "<caso>" no está completo» y cada faltante en su línea. Comentario de `correr` al día |
| replica/casos/diagnostico-califica-agenda/kit/recorrido.json | A | Diseño §16.3 más `contacto.celular: "+56900000000"` (Respuesta RF-82 · P2, S6) |
| replica/casos/diagnostico-califica-agenda/kit/ficha.json | A | 5 pantallas (entrada, contacto, preguntas, celular, agenda) con claves de `src/content/landing.ts`; `supabase.contacto` (RF-76, con `telefono`, `utm_campaign` y `utm_content` en `null`: la fila es nueva y esas columnas no se envían, `src/lib/supabase.ts` `toLeadRow`) y `supabase.preguntas` (RF-77; `paso_embudo: "agenda"` porque `pasoTrasPreguntas("califica")` da `agenda`, `src/lib/calificacion.ts:24`); `hubspot.contacto` (RF-76; `iapro_consentimiento_marketing: "false"` en texto, como lo arma `toHubSpotProperties`); `pixel` con los 3 eventos intentados; 2 recordatorios con `asunto_clave` de `src/content/recordatorios.ts`; `correos: { segmento: "ninguna", en_cola: false }` |
| replica/casos/diagnostico-califica-agenda/kit/README.md | A | `## Pistas` y `## Diferencias esperadas` (la lista cerrada de diseño §9.4 sin la fila de `/escritura`, TBD-21) |
| replica/casos/vigente.json | A | `{ "caso": "diagnostico-califica-agenda" }` |
| replica/ambientes.json | A | Perfiles `dev` y `production` de diseño §4.1 con `replica.invalid` y `centinela@replica.invalid` (Respuesta RF-82 · P1); los dos enlaces de Calendly copiados de `src/config/publico.ts`; sin secretos ni la dirección del Supabase de pruebas |
| package.json | M | Script `"replica:check": "node --test \"replica/**/*.test.mjs\""` (S5), después de `test` |
| factory.config.json | — | **No escrito: candado** (ruta fija, sin llave). Ver abajo |

## Criterios → test que lo cubre
Todos en verde con `node --test replica/kit.test.mjs` (13 de 13).
- C1 → `replica/kit.test.mjs` › «C1 · el primer kit se carga completo»
- C2 → «C2 · sin ficha nombra el archivo»
- C3 → «C3 · sin ficha termina en NO CORRIÓ nombrando el archivo» (y su gemelo: con el kit completo el navegador se abre)
- C4 → «C4 · sin la decisión de cookies nombra el campo»
- C5 → «C5 · una sección de la ficha o del README que falta se nombra»
- C6 → «C6 · un texto de la ficha sin su clave de src/content se nombra»
- C7 → «C7 · null no es lo mismo que vacío»
- C8 → «C8 · un kit nuevo completo se carga sin ningún cambio de código»; el `grep -rl --exclude-dir=.fabrica --include='*.mjs' "diagnostico-califica-agenda" replica/ | grep -v '\.test\.mjs$'` no imprime nada
- C9 → «C9 · un nombre de caso inválido no lee ningún archivo»
- C10 → «C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo»
- C11 → «C11 · la ficha del primer kit trae los valores que fija la Spec»
- C12 → «C12 · cada dato del primer kit cita su fuente»
- C13 → «C13 · ambientes.json trae los dos perfiles y ningún secreto»
- C14 → `pnpm replica:check`: código 0, 105 pruebas, 105 pasan, 0 fallan (incluye «C1 · el primer kit se carga completo» y «C13 · ambientes.json trae los dos perfiles y ningún secreto»); el `node -e …` de la spec sale 0
- C15 → **no cumplido: BLOQUEADO** por el candado. Hoy `config.mjs ver --clave gate.completo` imprime `["typecheck","lint","test","test:hooks","brain:check","spec:check","build"]` y `riesgo.reglas_proyecto` tiene 15 reglas

## Lo que queda para el responsable (C15)
En `factory.config.json`, dos agregados y ningún borrado:
1. `gate.completo`: una línea `"replica:check",` entre `"test",` y `"test:hooks",` (hoy líneas 243 y 244).
2. `riesgo.reglas_proyecto`: después de la regla de `src/lib/salidas.ts` (hoy termina en la línea 236), una regla más:
   `{ "nivel": "medio", "patron": "replica/**", "motivo": "réplica autónoma del embudo: el runner escribe en el ambiente dev y manda el navegador (Spec §7)", "excepto_tests": true }`
   (el texto del `motivo` es una propuesta; C15 solo pide que no esté vacío).
Después: `node scripts/fabrica/config.mjs validar` (código 0) y `node scripts/fabrica/config.mjs ver --clave gate.completo`.
Mientras no entre, el script `replica:check` existe pero el gate no lo corre.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- C15 sin hacer por el candado (arriba). Nada se rodeó con un script, un heredoc ni `sed -i`.
- `cargarKit` y `leerVigente` son síncronas (devuelven el objeto, no una promesa). Las pruebas usan `await`, que vale igual; la causa es no agregar esperas de E/S antes de abrir el navegador en `correr`, que tiene pruebas con `setTimeout` simulado (runner C12, C16). Si INT-1 prefiere promesas, basta con `async`.
- Validaciones extra, dentro de lo que pide «lo que falte o no sirva»: un JSON ilegible o que no sea objeto, `textos`/`botones` que no son lista, una etapa de `supabase`/`hubspot` que no es objeto, `pixel`/`recordatorios` que no son lista y `correos` que no es objeto también se nombran.

## Verificación
- `node --test replica/kit.test.mjs` → 13 de 13.
- `pnpm replica:check` → 105 de 105, código 0.
- `pnpm typecheck` → 0. `pnpm exec eslint replica/kit.mjs replica/runner.mjs` → 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` → 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 162` → CE1, CE2 y CE3 OK; carril `sin-ui`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
