# Construcción · tarea 152 · bloque 1/4 (RF-64) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/content/email-campana.ts | A | Textos literales del diseño §6.1, §6.2, §6.3, §6.7 y §6.8: `armarCorreoS2(numero, datos)` (1 a 3; otro número lanza), `codigoCorreoS2`, `TOTAL_CORREOS_S2`, `armarAvisoAsistencia(datos)` con su tipo `DatosAvisoAsistencia`, el objeto `avisoAsistencia` (asunto, rótulos, línea final) y `pantallaAsistencia` (cinco casos). Reutiliza de `email-s1.ts` el saludo, la firma, los bloques, el escape, el pie legal y `ERRORES_CORREO_3`, igual que hace `email-escritura.ts`. Las etiquetas del proceso y del tamaño del aviso salen de `preguntas` de `landing.ts` |
| src/content/email-s1.ts | M | Solo `const ERRORES_CORREO_3` → `export const ERRORES_CORREO_3` (una línea; ningún texto cambia). Se exporta en su propia línea y no en la lista de `export { … }` del final para que C12 se cumpla: así la única línea `-` y la única `+` del diff nombran `ERRORES_CORREO_3` |

`src/content/email-campana.test.ts` (candado) no se tocó.

## Criterios → test que lo cubre
Todo verde en local: `pnpm exec vitest run src/content/email-campana.test.ts src/content/email-s1.test.ts` → 2 archivos, 19 casos pasados. `pnpm typecheck` en verde, `pnpm exec eslint` de los dos archivos sin avisos y `pnpm test` completo: 60 archivos, 716 casos pasados.

- RF-64 · C1 → `src/content/email-campana.test.ts` › «RF-64 · C1 · cada texto de email-campana.ts está tal cual en el diseño §6»
- RF-64 · C2 → › «RF-64 · C2 · s2-e1 asistió: resumen sin botón de agenda»
- RF-64 · C3 → › «RF-64 · C3 · s2-e1 solo lleva la frase por proceso que el diseño escribe» (`PRIMER_PASO` solo tiene `documentos`, supuesto S1)
- RF-64 · C4 → › «RF-64 · C4 · s2-e2 no asistió: reagendar con el botón»
- RF-64 · C5 → › «RF-64 · C5 · s2-e3 no asistió: el error común de su proceso y el último botón» (sin proceso, el de `otro`, supuesto S2)
- RF-64 · C6 → › «RF-64 · C6 · sin nombre ni empresa los textos siguen bien escritos»
- RF-64 · C7 → › «RF-64 · C7 · los tres correos llevan el pie legal con la baja»
- RF-64 · C8 → › «RF-64 · C8 · escapa lo que viene del lead en el HTML»
- RF-64 · C9 → › «RF-64 · C9 · sin exclamaciones ni marcadores, y solo tres correos»
- RF-64 · C10 → › «RF-64 · C10 · el aviso de asistencia lleva los datos, los dos botones y no lleva baja»
- RF-64 · C11 → › «RF-64 · C11 · las pantallas de /cita/asistencia y los botones comparten el texto» (el aviso lee `pantallaAsistencia.antes.botones` cada vez que se arma)
- RF-64 · C12 → sin vitest. `git diff -- src/content/email-s1.ts` (cambio aún sin commitear; tras el commit lo mismo sale de `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'`) muestra una sola línea `-` y una sola `+`, las dos con `ERRORES_CORREO_3`; `pnpm exec vitest run src/content/email-s1.test.ts` en verde (8 casos).

Además: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/152/01-spec.md` → «SIN PLANTILLAS · la rama no toca copias de valores de producción», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Aviso sin nombre** (la spec no lo trae): si el nombre viene vacío, el asunto usa el email en su lugar («¿Asistió prueba@ejemplo.cl de Empresa Prueba?»), para que Sergio sepa de quién es el aviso y el asunto no quede «¿Asistió  de …?». Sigue el precedente de `estudioDe` en `email-escritura.ts`. En el cuerpo la línea «Nombre:» se omite si no hay valor, igual que los otros datos vacíos (como `lineasDueno` de `email-escritura.ts`). Ningún test lo fija; si el aprobador o Sergio prefiere otra cosa, es una línea.
- **Aviso sin firma ni pie**: el diseño §6.7 no trae firma, así que el aviso termina en la línea «Si no aprietas nada, no se le manda ningún correo.». El HTML usa el mismo marco y el mismo estilo de botón de la S1 (reutiliza `bloqueHtml` con el enlace de cada botón, como `email-escritura.ts` hace con el del SaaS).
- **La hora del aviso** se muestra tal como llega (supuesto S4: la formatea el bloque 2 en hora de Chile); no se le agrega «(hora de Chile)».
- **«contacto@iapro.cl»** de la pantalla «Este enlace ya no sirve» va literal del diseño §6.8, como en `landing.ts` (pantalla de baja). Coincide hoy con `empresa.emailPrivacidad`, pero no se arma desde ahí porque C1 exige el texto tal cual.
- El desvío de C8 que anotó el probador (`s2-e3` no nombra la empresa) se mantiene: el código no agrega la empresa a `s2-e3`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para los bloques siguientes (FA-128, no aplicadas)
- Bloque 2 recibe `armarAvisoAsistencia` y `pantallaAsistencia` listos; tiene que pasar `proceso` y `tamano` con los valores internos de `src/lib/lead.ts` y la `hora` ya escrita en hora de Chile.
- Bloque 3 usa `codigoCorreoS2(n)` como `utm_content` y etiqueta, y arma `enlaceAgenda` con su token y sus UTM.
- P1 de la spec sigue abierta: `s2-e1` solo trae la frase del primer paso para `documentos`; las demás se agregan en `PRIMER_PASO` cuando Sergio las escriba en el diseño §6.1.
