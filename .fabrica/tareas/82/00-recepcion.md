# Recepción · tarea #82 · fix: /empezar declara oferta «diagnostico»

**Interfaz:** `APP` (scope `embudo-iapro`) · **Tipo:** `fix` · **Commit:** `fix(embudo-iapro): …`

## Requisitos
- **RF-46** (Spec, línea 295, §6.4): «`/empezar` no cambia», y `Funnel` usa los textos y calificación por oferta; sin oferta, los de `landing.ts`. El issue pide que `/empezar` mande `oferta: "diagnostico"` explícito en sus cuatro llamadas a `POST /api/lead`, sin cambio visible para la persona.
- **RF-42** (Spec, línea 281, §6.3): `POST /api/lead` acepta `oferta` opcional; `toLeadRow` la escribe solo si viene. Con `diagnostico` explícito la regla queda igual para el lead que no trae oferta.
- **Decisión de producto ya tomada** (no bloquea): el issue cita la respuesta de `<responsable>` en #74 («Respuestas», RF-46 · P1): sí, `/empezar` manda `oferta: "diagnostico"`. Vale la regla de #66 (manda la oferta más reciente).

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `src/lib/embudo.ts` | existe | `flujoDiagnostico` (línea 54) no tiene `oferta`; `conOferta(undefined)` devuelve `{}`. Es donde se fija `oferta: "diagnostico"`. |
| `src/components/funnel/Funnel.tsx` | existe | Las 4 llamadas (líneas 79, 95, 104, 111) usan `flujo.oferta` o `flujoDe(oferta).oferta`; deberían recibir el valor sin cambios de lógica. Revisar si hace falta tocarlo. |
| `src/lib/embudo-oferta.test.ts` | existe | Línea 25 afirma `flujoDiagnostico.oferta` `toBeUndefined()`: choca con el cambio y hay que actualizarla. |
| `src/lib/lead.test.ts` | existe | Línea 390, «RF-46 · C9 · sin oferta los 4 cuerpos son los de hoy»: el caso C9 del issue. Se actualiza. |
| `src/lib/embudo.test.ts` | existe | Debe seguir en verde (RF-46). |
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | existe | Solo si se agrega la línea aclaratoria de RF-46 que pide el issue. **Riesgo alto** (ver Dudas). |
| `docs/brain/spec-mapa.md` | existe | Solo si cambia la Spec: regenerar con `pnpm spec:mapa` en el mismo PR. |

No hay textos ni pantallas nuevas: `src/content/` no se toca.

## Riesgo previsible
- Código (`src/lib/embudo.ts`, `Funnel.tsx`, tests): **bajo**. Ninguna ruta de la lista de `alto` ni `app/api/**` (medio).
- Si se edita la Spec (`docs/_md/**`) y el mapa: **alto**, siempre con `<responsable>`. No se bloquea por eso; el redactor lo deja escrito en su spec.
- Ninguna ruta del candado por agente (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos
Ninguno. El issue es una sola RF (RF-46) y no nombra otro pedido.

## Dudas
1. **Spec vs. issue:** la Spec dice «`/empezar` no cambia» y el issue pide agregar la aclaración en el mismo commit. Es un cambio a la Spec (alto). El redactor decide si lo hace en el mismo PR (con `pnpm spec:mapa`) o si queda solo en el código con el supuesto escrito. Sugerencia: aclarar en la Spec, porque el issue lo pide explícito.
2. **Tests que cambian de comportamiento:** `embudo-oferta.test.ts:25` (afirma que `flujoDiagnostico.oferta` es `undefined`) y `lead.test.ts:390` (C9, cuerpos sin oferta). El issue solo nombra el segundo; el primero también hay que actualizarlo, o `embudo.test.ts` y el resto quedan en rojo.
3. Confirmar en `src/lib/lead.ts` que `OFERTAS` incluye `diagnostico` (RF-42 lo define como default; el redactor lo mide antes de escribir).
4. Adjuntos: no hay `<T>/adjuntos/`.
