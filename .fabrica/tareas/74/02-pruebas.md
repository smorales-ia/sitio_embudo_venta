# Pruebas en rojo · tarea 74 · bloque 6/7 · RF-49

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/calendly.test.ts` | `C1 · con oferta escritura la ruta de gracias es /escritura/gracias` | `TypeError: rutaGracias is not a function` |
| C3 | `src/lib/escritura.test.ts` | `C3 · los textos de gracias están tal cual en el diseño` | la suite no carga: falta `@/components/escritura/VideoYoutube` (y `gracias`, `escritura-gracias`, que crea la spec) |
| C4 | `src/lib/escritura.test.ts` | `C4 · gracias sin ID de video no muestra la sección` | ídem |
| C5 | `src/lib/escritura.test.ts` | `C5 · con ID válido aparece la sección Cómo funciona` | ídem |
| C6 | `src/lib/escritura.test.ts` | `C6 · el botón de prueba va a la URL del SaaS` | ídem |
| C7 | `src/lib/escritura.test.ts` | `C7 · sin URL del SaaS no hay botón de prueba` | ídem |
| C8 | `src/lib/escritura.test.ts` | `C8 · antes del clic la fachada no carga YouTube` | ídem |
| C11 | `src/lib/sitio.test.ts` | `C11 · el menú suma Escritura en un clic hacia /escritura` | ya en verde: el bloque 1 dejó el ítem en el menú |
| C12 | `src/lib/sitio.test.ts` | `C12 · la etiqueta Escritura en un clic está tal cual en el diseño` | ya en verde (ídem); además el cotejo del copy v3 ahora excluye solo esa etiqueta |

Ajuste (spec S8): en `escritura.test.ts` la prueba «RF-45 · C1» compara ahora contra el documento entero
`01-diseno-construccion.md` (no solo §12), porque «Ver el video» es de §10. No se quitó ningún texto de la comparación.

Nota: C3 a C8 comparten archivo con las pruebas del bloque 1; mientras falten los módulos nuevos toda la suite
`escritura.test.ts` no carga (import de lo que la spec crea). El constructor las verá volver a verde al crearlos.
La fachada se importa con `import * as` y se toma `default` o `VideoYoutube`, así vale cualquiera de las dos formas de exportar.

Sin test (verificación por comando):
- C2: `grep -c 'router.push("/gracias")' src/components/funnel/Funnel.tsx` → 0 y `grep -c "rutaGracias(" ...` → ≥ 1 (componente cliente, vitest en node no lo monta).
- C9: `pnpm build` con `/escritura/gracias` en su tabla de rutas y `grep -c "armarGracias" src/app/escritura/gracias/page.tsx` ≥ 1.
- C10: `grep -c 'videoComoFuncionaYoutubeId: ""' src/config/publico.ts` y `grep -c "NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID" src/app/escritura/gracias/page.tsx` ≥ 1.

## Comando y resumen
`pnpm exec vitest run src/lib/calendly.test.ts src/lib/escritura.test.ts src/lib/sitio.test.ts`
→ 1 test fallido, 20 pasados; 1 suite (`escritura.test.ts`) sin cargar por el módulo que crea la spec.
`pnpm typecheck`: solo 4 errores en mis archivos, todos por símbolos que crea la spec (`rutaGracias`, `gracias`,
`VideoYoutube`, `escritura-gracias`).

## Candado
- `src/lib/calendly.test.ts`
- `src/lib/escritura.test.ts`
- `src/lib/sitio.test.ts`
