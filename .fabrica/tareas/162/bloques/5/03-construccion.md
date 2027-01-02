# Construcción · tarea 162 · bloque 5/6 · RF-82 · vuelta 1 (bloque reabierto)
Estado: LISTA

El bloque se reabrió con todo construido: C1 a C14 desde el cierre PARCIAL (`bloques/5/03-construccion.md`) y C15
desde el commit `36c5eb9` (una sesión en la rama, con el OK de Sergio según su mensaje). Se midió la premisa (FA-48,
FA-172) antes de tocar nada: **no hay código por escribir en esta vuelta** y no se cambió ningún archivo fuera de este
informe y su captura. El `BLOQUEADO` de C15 del informe anterior ya no rige: `factory.config.json` trae el cambio.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | C1 a C15 ya cumplen en la rama (ver «Verificación»). Los archivos del bloque (`replica/kit.mjs`, `replica/runner.mjs`, el primer kit, `replica/casos/vigente.json`, `replica/ambientes.json`, `package.json` y `factory.config.json`) quedan como los dejaron `bloques/5/03-construccion.md` y `36c5eb9` |

## Criterios → test que lo cubre
Medido hoy en la rama `fabrica/162-replica-b-runner-barreras` (HEAD `ae5e72d`).
- C1 → `replica/kit.test.mjs` › «C1 · el primer kit se carga completo» (verde)
- C2 → «C2 · sin ficha nombra el archivo» (verde)
- C3 → «C3 · sin ficha termina en NO CORRIÓ nombrando el archivo» (verde)
- C4 → «C4 · sin la decisión de cookies nombra el campo» (verde)
- C5 → «C5 · una sección de la ficha o del README que falta se nombra» (verde)
- C6 → «C6 · un texto de la ficha sin su clave de src/content se nombra» (verde)
- C7 → «C7 · null no es lo mismo que vacío» (verde)
- C8 → «C8 · un kit nuevo completo se carga sin ningún cambio de código» (verde) y el `grep -rl --exclude-dir=.fabrica --include='*.mjs' "diagnostico-califica-agenda" replica/ | grep -v '\.test\.mjs$'`: salida vacía
- C9 → «C9 · un nombre de caso inválido no lee ningún archivo» (verde)
- C10 → «C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo» (verde)
- C11 → «C11 · la ficha del primer kit trae los valores que fija la Spec» (verde)
- C12 → «C12 · cada dato del primer kit cita su fuente» (verde)
- C13 → «C13 · ambientes.json trae los dos perfiles y ningún secreto» (verde)
- C14 → `pnpm replica:check`: código 0, 119 pruebas, 119 pasan, 0 fallan; la salida trae `ok 54 - C1 · el primer kit se carga completo` y `ok 66 - C13 · ambientes.json trae los dos perfiles y ningún secreto`; el `node -e …` de la spec sale 0 (`package.json` línea 12: `node --test "replica/**/*.test.mjs"`)
- C15 → `node scripts/fabrica/config.mjs validar` → `OK · factory.config.json válido` (código 0); `… ver --clave gate.completo` → `["typecheck","lint","test","replica:check","test:hooks","brain:check","spec:check","build"]`; `… ver --clave gate.liviano` → `["test:hooks","brain:check","spec:check"]`; `… ver --clave riesgo.reglas_proyecto` → 16 reglas, la última `{"nivel":"medio","patron":"replica/**","motivo":"réplica autónoma del embudo: el runner escribe en el ambiente dev y manda el navegador (Spec §7)","excepto_tests":true}`; `git diff --numstat origin/dev...HEAD -- factory.config.json` → `7 0` (ninguna línea borrada)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1; no hay `06-aprobacion.json` de este bloque reabierto).

## Desvíos
- Ninguno en esta vuelta. Los del informe anterior (lector síncrono y validaciones extra de forma) siguen como están en `bloques/5/03-construccion.md`.

## Verificación
- `node --test replica/kit.test.mjs` → 13 de 13.
- `pnpm replica:check` → código 0, 119 de 119.
- `pnpm typecheck` → código 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` → código 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 162` → CE1, CE2 y CE3 OK; carril `sin-ui`. CE3 muestra un aviso de tamaño en `.claude/agents/revisor-ux.md` (61 líneas, máximo 60): no es error, no es de esta tarea y esa ruta es del candado (nota para el responsable, FA-128).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
