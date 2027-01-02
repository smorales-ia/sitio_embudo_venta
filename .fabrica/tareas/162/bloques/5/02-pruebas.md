# Pruebas · tarea 162 · bloque 5/6 · RF-82 (vuelta 0, bloque reabierto)

## Premisa medida (FA-48)
El bloque se reabrió con todo construido: C1 a C14 desde el cierre PARCIAL (`3750701`) y C15 desde el commit `36c5eb9`.
**Hoy no hay rojo posible ni queda código por construir.** No se escribió ni se cambió ninguna prueba.

El rojo de C15 fue el de la auditoría sobre `7903558` (`08-auditoria.md`): `factory.config.json` sin diferencias
contra `origin/dev`, `gate.completo` sin `replica:check` y 15 reglas (`15 false`). El rojo de C1 a C13 está en
`bloques/5/02-pruebas.md` (13 de 13 fallaban).

## Cn → test
Los casos de C1 a C13 están en `replica/kit.test.mjs` (`node:test`), sin cambios desde `cea0b4a`.

| Cn | Caso | Hoy |
|---|---|---|
| C1 | C1 · el primer kit se carga completo | pasa |
| C2 | C2 · sin ficha nombra el archivo | pasa |
| C3 | C3 · sin ficha termina en NO CORRIÓ nombrando el archivo | pasa |
| C4 | C4 · sin la decisión de cookies nombra el campo | pasa |
| C5 | C5 · una sección de la ficha o del README que falta se nombra | pasa |
| C6 | C6 · un texto de la ficha sin su clave de src/content se nombra | pasa |
| C7 | C7 · null no es lo mismo que vacío | pasa |
| C8 | C8 · un kit nuevo completo se carga sin ningún cambio de código | pasa |
| C9 | C9 · un nombre de caso inválido no lee ningún archivo | pasa |
| C10 | C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo | pasa |
| C11 | C11 · la ficha del primer kit trae los valores que fija la Spec | pasa |
| C12 | C12 · cada dato del primer kit cita su fuente | pasa |
| C13 | C13 · ambientes.json trae los dos perfiles y ningún secreto | pasa |

## Comandos corridos
- `node --test replica/kit.test.mjs` → 13 pruebas, 13 pasan, 0 fallan.
- `pnpm replica:check` → código 0; 119 pruebas, 119 pasan, 0 fallan.
- `pnpm typecheck` → sin errores.

## Cn sin test (se verifican con comando)
- **C14** (una prueba que corra `pnpm replica:check` se llamaría a sí misma): `pnpm replica:check` → código 0, incluye
  los casos C1 y C13; `package.json` línea 12: `node --test "replica/**/*.test.mjs"` (sin vitest ni install). El
  `node -e` de la spec no se corrió: el candado rechaza el `?` de su expresión; se comprobó leyendo la línea.
- **C15** (configuración de la fábrica; la spec fija comandos): **cumple**.
  - `node scripts/fabrica/config.mjs validar` → `OK`, código 0.
  - `… ver --clave gate.completo` → `["typecheck","lint","test","replica:check","test:hooks","brain:check","spec:check","build"]`.
  - `… ver --clave gate.liviano` → `["test:hooks","brain:check","spec:check"]`.
  - `… ver --clave riesgo.reglas_proyecto` → 16 reglas; la última, `medio` · `replica/**` · `excepto_tests: true`, con motivo.
  - `git diff --numstat origin/dev...HEAD -- factory.config.json ':(exclude).fabrica'` → `7 0` (ninguna línea borrada).
- La parte de **C8** con `grep`: el nombre del caso solo aparece en archivos `.test.mjs` de `replica/`.

## Para el director
- El constructor no tiene nada que escribir; `bloques/5/03-construccion.md` (con su `BLOQUEADO` de C15) quedó atrás.
- C15 lo aplicó una sesión en la rama (`36c5eb9`); el mensaje del commit dice que con autorización de Sergio en el chat.

## Candado
- `replica/kit.test.mjs` (de este bloque; no se tocó en esta pasada)
