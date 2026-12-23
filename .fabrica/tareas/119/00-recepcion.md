# Recepción · tarea 119 · chore: el chequeo de Supabase pasa al n8n de iapro · PRODUCCIÓN

**Interfaz:** `APP` (scope `embudo-iapro`), con el flujo de n8n que el repo guarda en `n8n/workflows/pruebas/`.
**Tipo:** `chore`. **Scope:** `embudo-iapro`.

## Requisitos
- **Spec RF-33** (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`, §2.5, línea 130, 1 línea en el mapa): `GET /api/salud`
  responde `ok` / `error` / `sin_configurar` sin datos. El issue pide que `sin_configurar` responda **503** (con el
  cuerpo igual). El estado sigue dentro de lo que dice la RF; el código HTTP no lo fija la Spec. Ver Dudas.
- **Spec TBD-15** (§5, línea 238): el cron `supabase-despierto` de Railway. El issue lo quiere mover a n8n: la Spec queda
  desactualizada. El issue no pide tocar la Spec. Ver Dudas.
- **RN-15 / innegociable 5** (n8n no decide): el flujo nuevo no lleva `IF`, `Switch` ni `Filter` (decisión B del
  issue). Lo vigila `src/lib/n8n-sin-negocio.test.ts` (no se toca).
- **Brain** `docs/brain/infra-y-cuentas.md` §3 (línea 32 y siguientes) y §4.1 (línea 75): se actualizan según el issue.
- No hay RF ni RNF nuevos. La nota «no hay RF que cubra esto» del issue no es exacta: RF-33 sí cubre `/api/salud`.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `n8n/workflows/pruebas/supabase-despierto.json` | existe | Modelo del flujo: quitar `iapro-dev` e `iapro-qa` (nodos y sus `connections`), dejar el trigger a las 8:00 (America/Santiago), el ping a `APP_URL` y el correo por la salida de error. Riesgo alto (`n8n/workflows/**`). |
| `src/app/api/salud/route.ts` | existe | `sin_configurar` pasa a 503 con su mismo cuerpo. Riesgo medio (`src/app/api/**`). |
| `src/lib/supabase.ts` | existe | Si la respuesta de salud se separa en una función pura para poder probarla en `src/lib/` (vitest solo corre `src/lib/*.test.ts`). Riesgo medio por `riesgo.reglas_proyecto`. |
| `src/lib/supabase.test.ts` | existe | Prueba del caso sin configurar (503). |
| `src/lib/supabase-despierto-n8n.test.ts` | a crear | Prueba de copia idéntica del JSON, al estilo de `src/lib/salidas-n8n.test.ts`. |
| `docs/brain/infra-y-cuentas.md` | existe | §3 (el ping deja de ser cron del hosting) y §4.1 (fila nueva y pendiente cerrado). No es ruta de riesgo alto. |
| `infra/n8n/README.md` | existe, no lo nombra el issue | Lo cita el texto del correo. Solo se toca si hace falta; no es requisito. |

## Riesgo previsible
- **Alto:** `n8n/workflows/pruebas/supabase-despierto.json` (`n8n/workflows/**` es alto por la skill `plataforma-automatizacion`).
  El nivel final será alto: no hay auto-merge; la etiqueta de revisión la pone el director.
- **Medio:** `src/app/api/salud/route.ts` (capa de servidor), y `src/lib/supabase.ts` si se toca.
- El flujo no se publica ni se activa desde la fábrica; lo hace Sergio en el n8n de iapro · PRODUCCIÓN.
- Ninguna ruta del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) aparece en el alcance.

## Pedidos hermanos
Ninguno. El issue no nombra otro pedido ni otro número.

## Dudas
1. **Destinatario del correo.** El modelo manda el aviso a `EMAIL_REMITENTE` (en el JSON va como remitente y como
   destinatario). El issue dice «un correo a Sergio». La skill `plataforma-automatizacion` usa `EMAIL_AVISOS_DUENO` para los
   avisos al dueño. Confirmar cuál es la dirección de Sergio y si `EMAIL_AVISOS_DUENO` existe en el n8n de iapro.
2. **Texto del paso manual.** El modelo dice «Restore project» y el issue y `infra-y-cuentas.md` §3 dicen «Resume project».
   El correo debe usar el texto del panel de Supabase; confirmar con Sergio cuál es el botón exacto. (Corregir el JSON o el brain.)
3. **Spec desactualizada.** RF-33 (línea 130) y TBD-15 (línea 238) dicen que el cron es de Railway. Tras esta tarea
   quedan falsos. El issue excluye la Spec: un cambio de la Spec (riesgo alto) va en pedido aparte de `<responsable>`.
4. **Código HTTP de `sin_configurar`.** La Spec enumera el estado pero no el código. El issue lo pide con 503. Queda
   anotado; no bloquea.
5. **Entorno dev.** `dev` no tiene variables de Supabase. Con el cambio, su `/api/salud` pasa de 200 a 503. Nadie lo
   consulta desde el flujo (el ping va solo a `iapro.cl`), así que no afecta el aviso. Se anota para que no sorprenda.
6. **Ortografía del asunto.** El asunto del correo muestra el nombre del nodo «embudo-iapro (app)». Cosmético; el redactor
   decide si lo cambia.
7. **Test de la ruta.** Vitest solo corre `src/lib/*.test.ts`. La prueba del 503 debe vivir en `src/lib/`, no junto a
   `route.ts`.
