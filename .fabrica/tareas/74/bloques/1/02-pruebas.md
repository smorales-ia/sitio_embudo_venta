# Pruebas · tarea 74 · bloque 1/7 · RF-45

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1–C12 | `src/lib/escritura.test.ts` | `RF-45 · C1` … `RF-45 · C12` (nombres de la spec) | `Cannot find package '@/content/escritura'`: la suite no carga porque la spec crea ese módulo (y `@/lib/enlaces-saas`); al existir fallan por aserción |
| C13 | `src/lib/sitio.test.ts` | caso «cada texto de src/content/sitio.ts está tal cual…» ajustado para excluir el ítem `/escritura` | pasa hoy (13 pasados): solo cambia el filtro; sigue verde con el ítem nuevo |

Nota: los import de módulos aún inexistentes valen porque la spec los crea. Los tipos de `escritura.test.ts` fallan en `pnpm typecheck` por lo mismo (módulos y `"escritura"` en `PaginaSitio` que el constructor crea).

Comando: `pnpm exec vitest run src/lib/escritura.test.ts src/lib/sitio.test.ts` → 1 archivo fallido (escritura, sin cargar), 13 pasados (sitio).

Sin test vitest:
- C14: `grep -nE "pruebaSocial|PruebaSocial" src/app/escritura/page.tsx src/components/escritura/BotonPruebaEscritura.tsx src/content/escritura.ts` debe salir con código 1 (comando de verificación).
- C15: `pnpm build` y la línea `/escritura` de su tabla de rutas.
- La captura a 375 px de C11 la mira el revisor de UI.

## Candado
- `src/lib/escritura.test.ts`
- `src/lib/sitio.test.ts`
