# Recepción · tarea #86 · registro de migraciones de Supabase aplicadas en producción

**Interfaz:** `APP` (Embudo iapro, app y base de datos del proyecto; no es transversal).
**Tipo y scope de commit:** `chore(embudo-iapro): …` (tipo `chore` de `commits.tipos`; scope de la interfaz `APP`).

## Qué pide el issue
- Un registro en `docs/brain/` que diga, para cada archivo de `supabase/migrations/`, si está aplicado en producción y desde cuándo, con su fila en `docs/brain/INDICE.md`.
- La regla escrita: toda tanda que agregue una migración deja su línea en el registro, y una promoción `dev` → `main` se revisa contra él antes de salir.
- Estado inicial: las tres migraciones existentes, aplicadas el 16-dic-2026 (dato del pedido; la fábrica no tiene acceso a Supabase y no lo puede comprobar).
- Solo nombres de archivo y fechas. Ningún secreto, credencial ni cadena de conexión.

## Requisitos
- No hay RF ni RN de la Spec que cubra esto: es un cambio de brain (registro y regla), no de producto.
- Referencias de contexto (Spec, solo para no contradecirla): Spec §2.5 (Supabase fuente principal, skill `plataforma-datos`); RF-51 (mapa línea 119, lee 309, §6.1) y RN-23 (mapa línea 156, lee 360, §6.9), que el issue dice pendientes y **no** se tocan aquí.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `docs/brain/migraciones-aplicadas.md` | a crear | registro: una fila por migración con fecha de aplicación en producción |
| `docs/brain/reglas/migraciones.md` | a crear | regla escrita (toda tanda anota su migración; la promoción `dev` → `main` se revisa contra el registro) |
| `docs/brain/INDICE.md` | existe | fila nueva que apunta al registro y a la regla |
| `supabase/migrations/20261128200000_leads.sql` | existe | solo se lee para el nombre (sin cambios) |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | existe | solo se lee para el nombre (sin cambios) |
| `supabase/migrations/20261216120000_lead_por_email.sql` | existe | solo se lee para el nombre (sin cambios) |
| `docs/brain/infra-y-cuentas.md` §3 | existe | opcional: enlazar el registro desde la fila «Tabla y migración» (sin cambio de dato) |

## Riesgo previsible
- Toca `docs/brain/INDICE.md` y `docs/brain/reglas/**`: por el contrato de riesgo son **alto** (nunca auto-merge; lo mergea `<responsable>`).
- No toca ninguna ruta que un agente no pueda escribir (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`). No hay BLOQUEADO por candado.
- No toca `supabase/migrations/`: ninguna migración cambia, solo se leen sus nombres.

## Pedidos hermanos
| # | Qué se le deja | Cita |
|---|---|---|
| sin número | `crm_negocio_id` y `interacciones_purgar()` no existen en ninguna migración; llegan con su tanda (RF-51, RN-23) | issue, «Una aclaración» |

No es alcance de esta pantalla ni de esta tarea: el issue lo excluye expresamente. No bloquea.

## Dudas (no bloquean; van juntas en el informe final)
1. **Aplicación del 16-dic-2026:** la fecha y el estado de las tres migraciones vienen del issue. La fábrica no los verifica (sin acceso a Supabase). Lo confirma `<responsable>` en el panel del proyecto antes de dar el registro por bueno.
2. **Paso de promoción:** `docs/brain/puesta-en-marcha.md` §A describe la promoción `dev` → `main` (PR y merge de Sergio) pero no tiene ningún punto de revisión de migraciones. La regla nueva lo dice; si `<responsable>` quiere también una casilla en la plantilla del PR, es otra tarea.
3. **Dónde anotar cada tanda:** el issue dice «toda tanda que agregue una migración». Propuesta: la línea nueva se escribe en el mismo PR que la migración y la revisa `revisor-riesgo` como parte del juicio de la migración (riesgo alto, según la skill `plataforma-datos`).

## Ambigüedad de la cabecera
Ninguna. El pedido no pide decisión de producto (el issue dice «Decisión ya tomada, no hay que preguntar»).
