# Recepción · tarea #148

**Interfaz:** `APP` (id de `interfaces`; scope `embudo-iapro`).
**Tipo de commit:** `test` (`commits.tipos`). Mensaje sugerido: `test(embudo-iapro): normaliza el fin de línea al leer el código fuente en los tests`.

## Requisitos
- **RF-56 · C8** (test «el iframe es de youtube-nocookie y solo tras el clic», `src/lib/escritura.test.ts:408-418`): el requisito de la Spec es la página `/escritura/videos` (mapa: RF-56, línea 344, §6.8). El test no cambia el requisito: solo debe leer el código fuente de forma independiente del fin de línea.
- **RN-22** (mapa: línea 348, §6.8): ningún script de Google se carga sin acción. Solo referencia; no se toca.
- Esta tarea es de infraestructura de pruebas (lección del pedido). No agrega ni cambia RF de la Spec. Sin ⚠ en el mapa para estos IDs.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `src/lib/escritura.test.ts` | existe | Helper `leer` (línea 16) sin normalizar `\r\n`; el `indexOf("\n  }\n", rama)` de la línea 416 falla en CRLF. Es el caso del pedido. |
| `src/components/escritura/VideoYoutube.tsx` | existe | Archivo que el test lee. No se modifica. |
| Tests que leen fuente con literales `\n` **sin** normalizar (revisar, no todos cambian): `src/lib/migracion-crm-negocio.test.ts` (línea 13), `src/lib/migracion-lead-correo.test.ts` (línea 10), `src/lib/migracion-lead-por-email.test.ts` (línea 9), `src/lib/migracion-escritura.test.ts` (línea 10), `src/lib/embudo-oferta.test.ts` (línea 121), `src/lib/email/rutas.test.ts` (líneas 704 y 708), `src/lib/avisos.test.ts` (línea 89), `src/lib/ofertas/escritura.test.ts` (línea 120), `src/lib/sitio.test.ts` | existen | El pedido pide «revisar si hay otros tests». Solo cambian los que compararan literales con `\n` contra el archivo; el redactor decide cuáles. |

## Dudas
1. **Alcance de la regla para el brain.** El pedido propone, además del arreglo del helper, escribir «la regla práctica» en el brain (`docs/brain/reglas/**`, riesgo alto según `contrato de riesgo`). Esa parte no es de código: propongo que quede fuera de este PR salvo que `<responsable>` lo pida en las respuestas. Lo anoto para el redactor (alcance NO).
2. **Barrido de otros tests.** ¿Arreglar solo `escritura.test.ts` (lo que muestra el síntoma) o todos los de la lista de arriba? El pedido dice «arreglarlos todos de una vez»; propongo arreglar los que comparan literales con `\n` y dejar sin tocar los que solo cuentan líneas o usan regex tolerante. Lo decide el redactor con la prueba de cada uno.
3. **Pedido sin RF.** La tarea no trae RF nuevas; es una mejora de prueba. Sin problema para la fábrica, pero el redactor no tiene RF que citar más que la de RF-56 C8.

## Pedidos hermanos
Ninguno. El pedido no cita otro número ni otro pedido.

## Adjuntos
No hay `<T>/adjuntos/`.
