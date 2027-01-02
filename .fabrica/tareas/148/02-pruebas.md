# Pruebas en rojo · tarea 148

## Aviso al director: la spec quedó vieja tras la mezcla de `dev` (actualizar antes de construir)
La spec midió 12 lecturas sin normalizar. En el árbol actual (`e33a783`) son **15**. Con la spec tal como está, C1
(`[]`) no se puede cumplir sin romper CE1 (solo §4) ni C4 («exactamente 12»).

| Dónde en la spec | Dice | Hoy es |
|---|---|---|
| §2, §3, C1, C4 | 12 lecturas | 15 |
| §4 | 9 tests a modificar | 12: faltan `src/lib/correos/segmentos.test.ts`, `src/lib/migracion-campana-segmentos.test.ts`, `src/lib/sitio.test.ts` |
| C1 (lista) | `email/rutas.test.ts` 704 y 708 | 655 y 659 |
| C1 (lista) | sin las tres nuevas | `correos/segmentos.test.ts:422`, `migracion-campana-segmentos.test.ts:10`, `sitio.test.ts:78` |
| C1 y C2 | `sitio.test.ts:102` y `:106` cumplen | son las de `:139` y `:143` |

No es una decisión de producto: el arreglo es el mismo en las tres nuevas. En C2 el test ubica las dos lecturas de
`sitio.test.ts` por su variable (`const doc`, `const diseno`) y no por número de línea; `conversion.test.ts:13` sigue
igual.

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | `src/lib/fin-de-linea.test.ts` | «C1 · toda lectura de texto de un test normaliza el fin de línea» | `expected [ 'src/lib/avisos.test.ts:89', …(14) ] to deeply equal []` |
| C2 | `src/lib/fin-de-linea.test.ts` | «C2 · el barrido encuentra las lecturas y el detector distingue» | Pasa desde ya: prueba el detector, que vive en el mismo test (gemelo de presencia de C1) |

Las 15 de C1: `avisos.test.ts:89` · `correos/segmentos.test.ts:422` · `email/rutas.test.ts:655` y `:659` ·
`embudo-oferta.test.ts:71`, `:81` y `:121` · `escritura.test.ts:16` · `migracion-campana-segmentos.test.ts:10` ·
`migracion-crm-negocio.test.ts:13` · `migracion-escritura.test.ts:10` · `migracion-lead-correo.test.ts:10` ·
`migracion-lead-por-email.test.ts:9` · `ofertas/escritura.test.ts:120` · `sitio.test.ts:78` (todas en `src/lib/`).

## Comando corrido
`pnpm exec vitest run src/lib/fin-de-linea.test.ts` → 1 pasado · 1 fallido (C1, por la aserción).
`pnpm typecheck` → sin errores.

## Criterios sin test
- **C3** · los dos comandos de la spec · necesita archivos en CRLF en el disco. **No lo corrí:** el candado del
  probador-rojo bloqueó el comando de copia («`src` es una carpeta con archivos que probador-rojo no puede escribir»)
  y no lo rodeé. S4 de la spec esperaba que lo corriera esta etapa; queda sin salida medida (lo corre quien pueda, p.
  ej. el auditor).
- **C4** · `git diff -U0 origin/dev...HEAD -- src ':(exclude).fabrica'` · mira el diff, no un comportamiento. Las líneas
  quitadas serán 15, no 12.

## Candado (el constructor no puede editarlos)
- `src/lib/fin-de-linea.test.ts`
