# Construcción · tarea 186 · vuelta 1
Estado: LISTA

Tarea de decisión ya resuelta: la respuesta de Sergio y los 5 supuestos entraron a la Spec con el PR #214. Medí de
nuevo la premisa (FA-48) antes de tocar nada y se cumple: no había texto que escribir ni código que construir.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `.fabrica/tareas/186/03-construccion.md` | A | Este informe. §4 de la spec está vacío: ningún archivo fuera de la carpeta de la tarea |
| `.fabrica/tareas/186/aprendizajes/03-constructor-vuelta1.json` | A | Captura del constructor |

## Criterios → cómo se verificó (carril sin código: un comando por criterio, sin vitest)
Búsquedas con la herramienta Grep (texto fijo, los `*` escapados) sobre `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`,
el 2-ene-2027. Cada texto aparece en una sola línea:

| Cn | Texto buscado | Línea de la Spec |
|---|---|---|
| C1 | `respuesta RF-42 · P1 del issue #66` | 323 (RF-42) |
| C2 | `vive **solo en Supabase**: no se agregan opciones a la propiedad de rol de HubSpot` | 324 (RF-43) |
| C2 | `solo **arman** la salida para la cola; el envío real lo hace n8n` | 324 (RF-43) |
| C3 | `las manda la propia app** en esa misma pasada` | 325 (RF-44) |
| C3 | `**horario hábil** de los correos de marketing lo aplica la app en esa ruta, nunca n8n` | 325 (RF-44) |
| C3 | `**de los destinos` | 325 (RF-44) |
| C4 | `RN-15 se lee **«en la app»**` | 329 (RN-15) |
| C5 | `Un lead cuenta en el mes en que **llegó**, no en el que cambió de oferta` | 341 (RF-50) |
| C6 | `respuesta RF-43 · P2 del issue #66` | 351 (RF-51) |
| C6 | `el negocio **no se crea** y la salida queda pendiente para el reintento` | 351 (RF-51) |
| C7 | `con su confirmación en el issue #186` | 9 (cabecera «Precisado en 0.4.0») |

- C8 → `git fetch -q origin dev` y `git diff --name-only origin/dev...HEAD -- . ':(exclude).fabrica'` → salida vacía.
- Tras esta vuelta tampoco cambia nada fuera de `.fabrica/tareas/186/` (`git status --short` muestra solo lo de la carpeta).

Otras comprobaciones:
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/186/01-spec.md` → «SIN PLANTILLAS · la rama no
  toca copias de valores de producción», salida 0.
- `pnpm typecheck` → salida 0.
- Vitest: no hay tests de la tarea (`02-pruebas.md`: C1 a C8 sin test), así que no hay nada que correr.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: es la vuelta 1.

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno: la etapa 2 no creó tests.

## Notas para el director
- Como avisa la spec §6, la tabla §4 sin filas hace que `alcance.mjs` calcule el carril `completo`; en la práctica no
  hay pantalla, servidor ni código que revisar.
