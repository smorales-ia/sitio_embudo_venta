# Pruebas en rojo · tarea 152 · bloque 1/4 (RF-64)

## Criterio → test
Todos los casos están en `src/content/email-campana.test.ts` y se llaman como pide la spec. Hoy fallan juntos, al
cargar el archivo, porque `src/content/email-campana.ts` no existe (la spec §4 lo crea):

`Error: Cannot find package '@/content/email-campana' imported from …/src/content/email-campana.test.ts`

| Cn | Caso | Falla con |
|---|---|---|
| C1 | «RF-64 · C1 · cada texto de email-campana.ts está tal cual en el diseño §6» | módulo que falta |
| C2 | «RF-64 · C2 · s2-e1 asistió: resumen sin botón de agenda» | módulo que falta |
| C3 | «RF-64 · C3 · s2-e1 solo lleva la frase por proceso que el diseño escribe» | módulo que falta |
| C4 | «RF-64 · C4 · s2-e2 no asistió: reagendar con el botón» | módulo que falta |
| C5 | «RF-64 · C5 · s2-e3 no asistió: el error común de su proceso y el último botón» | módulo que falta y `ERRORES_CORREO_3` sin exportar |
| C6 | «RF-64 · C6 · sin nombre ni empresa los textos siguen bien escritos» | módulo que falta |
| C7 | «RF-64 · C7 · los tres correos llevan el pie legal con la baja» | módulo que falta |
| C8 | «RF-64 · C8 · escapa lo que viene del lead en el HTML» | módulo que falta |
| C9 | «RF-64 · C9 · sin exclamaciones ni marcadores, y solo tres correos» | módulo que falta |
| C10 | «RF-64 · C10 · el aviso de asistencia lleva los datos, los dos botones y no lleva baja» | módulo que falta |
| C11 | «RF-64 · C11 · las pantallas de /cita/asistencia y los botones comparten el texto» | módulo que falta |

## Comando corrido
`pnpm exec vitest run src/content/email-campana.test.ts` → 1 archivo fallido · 0 casos ejecutados (no resuelve el
módulo nuevo).

`pnpm exec vitest run src/content/email-s1.test.ts` → 8 pasados · 0 fallidos (línea base para C12).

`pnpm typecheck` → en rojo solo por mi archivo: `TS2307` (módulo que falta), `TS2459` (`ERRORES_CORREO_3` sin
exportar) y los `TS18046`, `TS7006` y `TS2488` que salen de esos dos. `pnpm exec eslint` del test: sin avisos.

**No verificado:** que el test se ponga en verde con una implementación. El intento de probarlo con una copia
desechable fuera del repo lo bloqueó el candado y no se reintentó.

## Lo que el test fija y el constructor debe saber
- Exporta `TOTAL_CORREOS_S2`, `armarCorreoS2(numero: number, datos: DatosCorreo)`, `codigoCorreoS2(numero)`,
  `armarAvisoAsistencia(datos)` y `pantallaAsistencia` (claves `antes`, `asistio`, `noLlego`, `yaMarcada`, `invalido`).
- En el aviso, `proceso` es opcional (C9 lo arma sin proceso).
- Texto del aviso: una línea «Rótulo: valor» (`Nombre`, `Empresa`, `Email`, `Proceso principal`, `Tamaño`,
  `Hora de la cita`), `«<botón>: <enlace>»` y la línea final al último.
- C11: el aviso lee `pantallaAsistencia.antes.botones` al armarse (no lo copia al cargar el módulo ni lo congela).
- El botón de los correos va en el texto como `<rótulo>: <enlaceAgenda>` (igual que `bloqueTexto` de S1).

## Desvío de la spec
- C8 pide que **todos** los HTML contengan `&lt;b&gt;Hack&lt;/b&gt;`, pero `s2-e3` no nombra la empresa (diseño §6.3) y
  C1 impide agregar texto. El test exige la empresa escapada en `s2-e1`, `s2-e2` y el aviso; en los tres correos y el
  aviso exige el nombre escapado (`&lt;img src=x`) y la ausencia de ambos sin escapar.

## Criterios sin test
- C12 · `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'` (cada línea `+`/`-` contiene
  `ERRORES_CORREO_3`) y `pnpm vitest run src/content/email-s1.test.ts` en verde · vitest no mira un diff.

## Candado (el constructor no puede editarlos)
- src/content/email-campana.test.ts
