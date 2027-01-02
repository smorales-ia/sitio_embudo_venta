# Pruebas en rojo · tarea 162 · bloque 5/6 · RF-82 (vuelta 0)

## Cn → test
Todos los casos están en `replica/kit.test.mjs` (`node:test`, no vitest: `vitest.config.mts` no incluye `replica/`).

| Cn | Caso | Falla con |
|---|---|---|
| C1 | C1 · el primer kit se carga completo | `Cannot find module …/replica/kit.mjs` |
| C2 | C2 · sin ficha nombra el archivo | `Cannot find module …/replica/kit.mjs` |
| C3 | C3 · sin ficha termina en NO CORRIÓ nombrando el archivo | el resumen no nombra `caso-que-no-existe/kit/ficha.json`: dice `Causa: la etapa entrada no tiene un módulo válido` |
| C4 | C4 · sin la decisión de cookies nombra el campo | `Cannot find module …/replica/kit.mjs` |
| C5 | C5 · una sección de la ficha o del README que falta se nombra | `Cannot find module …/replica/kit.mjs` |
| C6 | C6 · un texto de la ficha sin su clave de src/content se nombra | `Cannot find module …/replica/kit.mjs` |
| C7 | C7 · null no es lo mismo que vacío | `Cannot find module …/replica/kit.mjs` |
| C8 | C8 · un kit nuevo completo se carga sin ningún cambio de código | `Cannot find module …/replica/kit.mjs` |
| C9 | C9 · un nombre de caso inválido no lee ningún archivo | `Cannot find module …/replica/kit.mjs` |
| C10 | C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo | `Cannot find module …/replica/kit.mjs` |
| C11 | C11 · la ficha del primer kit trae los valores que fija la Spec | `Cannot find module …/replica/kit.mjs` |
| C12 | C12 · cada dato del primer kit cita su fuente | `Cannot find module …/replica/kit.mjs` |
| C13 | C13 · ambientes.json trae los dos perfiles y ningún secreto | `ENOENT … replica/ambientes.json` |

## Comandos corridos
- `node --test replica/kit.test.mjs` → 13 pruebas, 0 pasan, 13 fallan.
- `node --test "replica/**/*.test.mjs"` → 105 pruebas, 92 pasan (las de los bloques 1 a 4), 13 fallan (las de este bloque).
- `pnpm typecheck` → sin errores. `pnpm exec eslint replica/kit.test.mjs` → sin errores.

## Cn sin test (se verifican con comando)
- **C14** (`pnpm replica:check`): un test que lo corra se llamaría a sí mismo. Verifica: `pnpm replica:check` (código 0) y
  `node -e "const s=require('./package.json').scripts['replica:check']; process.exit(/^node --test /.test(s) && !/vitest|install/.test(s) ? 0 : 1)"`.
  Hoy el script no existe.
- **C15** (configuración de la fábrica): `node scripts/fabrica/config.mjs validar`,
  `node scripts/fabrica/config.mjs ver --clave gate.completo`, `… ver --clave riesgo.reglas_proyecto` y
  `git diff origin/dev...HEAD -- factory.config.json ':(exclude).fabrica'`. Hoy `validar` pasa y `gate.completo` no trae
  `replica:check`.
- La parte de **C8** que pide `grep` (salida vacía) está además dentro del test C8.

## Lo que las pruebas suponen (para el constructor)
- `faltantes` puede traer textos u objetos: la prueba busca dentro de una misma entrada la ruta y el campo.
- C6 exige que la primera pantalla de la ficha traiga al menos 2 textos y 1 botón.
- C7 exige `supabase.contacto` y `hubspot.contacto` en la ficha.
- Las claves de `src/content` tienen la forma `src/content/<archivo>.ts#<export>.<ruta>`.

## Sin verificar
No se pudo probar los tests contra una implementación desechable: el candado bloqueó copiar la réplica al scratchpad.
Están comprobados el rojo, los tipos y el lint; no, que las 13 pasen con el código terminado.

## Candado
- `replica/kit.test.mjs` (creado)
