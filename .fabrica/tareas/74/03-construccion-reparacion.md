# Construcción · tarea 74 · reparación · vuelta 1

Estado: LISTA

> Informe de `constructor`. El agente no pudo escribirlo él mismo: la excepción `FIJAS` de
> `.claude/hooks/candado.mjs:117` es `^\.fabrica/tareas/[^/]+/(03-[^/]+|aprendizajes/[^/]+)$` y no admite la
> subcarpeta `reparacion/`. No rodeó el candado ni sobrescribió `.fabrica/tareas/74/03-construccion.md` (el de la
> tanda); lo entregó en su mensaje y lo guardó el director tal cual.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `docs/embudo-escritura/01-diseno-construccion.md` | M | §12.5, **solo** la viñeta de `gracias`: el video `videoComoFuncionaYoutubeId` pasa a decir «con fachada y botón **gracias.videoBoton:** «Ver el video»». Es la respuesta (a) de Sergio (issue #74, «Respuestas», INT-1 · P1): el texto del botón de la fachada entra a la lista de §12 para que siga valiendo que cada texto de `escritura.ts` está tal cual en §12 (R1) |
| `next.config.ts` | M | `redirects()`: una regla `{ source: "/escritura/videos", destination: "/escritura", permanent: false }` con un comentario de 3 líneas que nombra RF-56, la tanda D, el archivo `src/app/escritura/videos/page.tsx` y la prueba C5/C6 de `src/lib/sitio.test.ts` que exige retirarla (R3) |
| `.fabrica/tareas/74/aprendizajes/03-constructor-vuelta1-reparacion.json` | A | Captura versión 3, validada contra `.fabrica/aprendizajes.schema.json` |

Nada más cambió: `git status --porcelain` muestra exactamente esos dos `M` y el `??` de la captura.

## Criterios → test que lo cubre
- **C1** → `src/lib/escritura.test.ts` › «C1 · el tramo §12 del diseño trae «Ver el video» (botón de la fachada de
  gracias)» — verde.
- **C2** → `src/lib/escritura.test.ts` › «RF-45 · C1 · cada texto de src/content/escritura.ts está tal cual en
  01-diseno-construccion.md §12» — verde (`faltan` = `[]` contra `tramo12`).
- **C3** → ya lo dejó el probador: `grep -c 'describe("sitio · menú con Escritura en un clic' src/lib/sitio.test.ts`
  → **0**; el constructor no tocó el archivo (candado).
- **C4** → `src/lib/sitio.test.ts` › cotejo «tal cual» de `src/content/sitio.ts` — verde; archivo no tocado.
- **C5 y C6** → `src/lib/sitio.test.ts` › «C5/C6 · el desvío existe mientras no haya página y se retira cuando la
  hay» — verde con la rama «sin página» (hoy `src/app/escritura/videos/page.tsx` no existe).
- **C7** → casos de «sitio · redirecciones de next.config.ts (RF-41)» — verdes: el desvío nuevo no toca `/empezar`,
  `/documentos` ni `/api/*`, y `/ig` sigue llevando a `/empezar?utm_source=ig_bio&utm_medium=social`. Quedó **antes**
  del bloque de `/ig` y después de `/abogados`, sin `source` solapado con ninguna regla existente.
- **C8** →
  `git diff origin/dev...HEAD -- src/lib/ofertas/escritura.ts src/lib/ofertas/escritura.test.ts ':(exclude).fabrica' | wc -l`
  → **0**.
- **C9 · C10** → los mide `probador-gate` / el auditor (el constructor no corrió el gate completo ni `pnpm build`).

**Verificación del constructor:**
- `pnpm exec vitest run src/lib/escritura.test.ts src/lib/sitio.test.ts` → **2 archivos, 35 pruebas, 35 pasadas**
  (antes: 3 fallidas).
- `pnpm typecheck` → sin errores.

## Desvíos
Ninguno en el alcance. Dos precisiones de método:
1. La nota de «modo automático» de la sesión pedía hacer los cambios de archivo con Bash (`sed`/heredoc); el agente
   siguió la regla del proyecto (FA-135: solo `Edit`/`Write`) y lo dejó dicho. Es el único choque de fuentes.
2. En un primer intento la viñeta de §12.5 también nombraba `gracias.videoTitulo:` «Cómo funciona»; lo quitó para no
   agregar al documento de diseño ni una palabra fuera del alcance SÍ (RG2). «Cómo funciona» ya estaba en §12 por
   otra vía y C2 sigue en `[]`.

## Tests que el constructor cree mal (no los tocó: decide el aprobador)
Ninguno. Los dos archivos del candado (`src/lib/escritura.test.ts`, `src/lib/sitio.test.ts`, commit `c508526`) no se
tocaron y describen bien lo que piden C1 a C7.

## Notas para el director (fuera del alcance SÍ: no se construyeron)
1. ~~**Fricción de la fábrica, igual que la del probador:** una sesión de reparación no puede dejar sus informes donde
   corresponde. La corrección natural es ampliar la excepción del candado…~~
   **CORREGIDO POR EL DIRECTOR (19-dic-2026, después de la primera auditoría):** el diagnóstico era falso y el hook no
   se toca. El candado no rechaza las sesiones de reparación: rechaza **subcarpetas**
   (`if (!dentro.includes('/'))`, `.claude/hooks/candado.mjs:88`), y como compara el prefijo con `startsWith`, un
   informe llamado `03-construccion-reparacion.md` **directo** bajo `.fabrica/tareas/<id>/` sí lo puede escribir el
   agente. Comprobado con `motivoZona()` para los 6 agentes: todos pueden. La fricción la causó el director al pedir
   los informes en `.fabrica/tareas/74/reparacion/`; los archivos se movieron a la carpeta de la tarea con el sufijo
   `-reparacion`. **Regla para la próxima reparación:** los informes van directos bajo la carpeta de la tarea, con el
   prefijo de etapa intacto (`0N-…`) y el sufijo que los distinga.
2. **RG1 queda cubierto por dos lados:** la prueba C5/C6 (falla si la tanda D deja el desvío) y el comentario del
   `next.config.ts`, que nombra la RF, el archivo y la prueba. Vale la pena que el issue de la tanda D lo cite.
3. `next.config.ts` no está en la tabla `FIJAS`, pero cambia el despliegue: el revisor de riesgo lo verá como cambio
   de configuración de rutas; el comentario explica por qué es temporal.
