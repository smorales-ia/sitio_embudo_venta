# Pruebas · tarea 186 · vuelta 0

Resultado: sin tests nuevos y sin rojo. La spec no cambia ningún archivo fuera de la carpeta de la tarea (§4 vacío):
lo que piden C1..C8 ya está hecho (premisa de §1, medida de nuevo aquí).

## Cn → test
| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 a C8 | ninguno | ninguno | no falla: se verifica con comando y ya se cumple |

## Comandos corridos (2-ene-2027) y resumen
No corrí vitest: no hay tests míos que correr.

C1 a C7, sobre `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`. Los corrí con la herramienta Grep en modo `count`
(mismo texto que el `grep -cF` de la spec, con los `*` escapados), para no nombrar en Bash una ruta que no puedo escribir (FA-135).

| Cn | Texto buscado | Líneas |
|---|---|---|
| C1 | `respuesta RF-42 · P1 del issue #66` | 1 |
| C2 | `vive **solo en Supabase**: no se agregan opciones a la propiedad de rol de HubSpot` | 1 |
| C2 | `solo **arman** la salida para la cola; el envío real lo hace n8n` | 1 |
| C3 | `las manda la propia app** en esa misma pasada` | 1 |
| C3 | `**horario hábil** de los correos de marketing lo aplica la app en esa ruta, nunca n8n` | 1 |
| C3 | `**de los destinos` | 1 |
| C4 | `RN-15 se lee **«en la app»**` | 1 |
| C5 | `Un lead cuenta en el mes en que **llegó**, no en el que cambió de oferta` | 1 |
| C6 | `respuesta RF-43 · P2 del issue #66` | 1 |
| C6 | `el negocio **no se crea** y la salida queda pendiente para el reintento` | 1 |
| C7 | `con su confirmación en el issue #186` | 1 |

C8: `git fetch -q origin dev; git diff --name-only origin/dev...HEAD -- . ':(exclude).fabrica'` → salida vacía.

`pnpm typecheck` → salida 0; `git status` sin cambios después.

## Cn sin test y por qué
- C1 a C7: comprueban texto que ya está en la Spec; carril sin código, la spec fija un comando por criterio. Un test
  vitest quedaría fuera de §4 y rompería CE1 y C8, y nacería en verde.
- C8: comprueba el diff de la rama, no una conducta de la app.

## Candado
Ningún archivo de test creado ni tocado.
