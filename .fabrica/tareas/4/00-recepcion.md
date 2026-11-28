# Recepción · tarea #4

**Interfaz:** `APP` (scope `embudo-iapro`) · **Tipo:** `docs`
**Commit previsto:** `docs(embudo-iapro): …` (solo documentación; sin código de la app)

## Requisitos
- Sin RF/RN de la Spec: el pedido es documental (dueño del repo y dónde se aloja el proyecto).
- Decisiones de producto de los documentos: no cambian (el pedido lo dice expresamente).
- Skill `reglas-proyecto` §Producto: el cambio no toca textos de interfaz ni reglas de descarte.

## Archivos probables
| Ruta | Existe | Por qué |
|---|---|---|
| `docs/arquitectura-peldanos.md` (línea 253) | sí | menciona `iapro-cl` como dueño del repo y nombra el workspace `iapro` de Railway y de Supabase; el pedido pide corregir ambos y quitar Supabase de esa línea |
| `docs/decisiones-equipo.md` (línea 24, tabla) | sí | «Repo `iapro-cl/sitio_embudo_venta`» |
| `docs/plan-peldano-1.md` (línea 15 y línea 32) | sí | «Repo en `iapro-cl`» y «org `iapro-cl`» |

Búsqueda exacta (Grep `iapro-cl` en todo el repo): solo esos tres archivos, más el propio `.fabrica/tareas/4/` (no se toca).
El dueño vigente según `factory.config.json` (`repo.github`) es `smorales-ia/sitio_embudo_venta`: coincide con el pedido.

## Riesgo previsible
- `docs/**` no listado en el contrato de riesgo: `docs/_md/**`, `docs/brain/reglas/**`, `docs/brain/decisiones/**` y `docs/brain/INDICE.md` son alto; los tres archivos de `docs/` raíz son **bajo**.
- Ninguna ruta de la lista del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`). No se prevé bloqueo.
- `pnpm brain:check` debe quedar en verde (el issue lo pide).

## Pedidos hermanos
Sin pedidos hermanos: el issue es un solo cambio.

## Adjuntos
No hay `adjuntos/` en esta tarea.

## Dudas
1. **Railway, cuenta:** el pedido dice que el proyecto «va en la cuenta de Railway donde corren los proyectos de la fábrica». No da el nombre de esa cuenta. Propuesta: escribir la línea 253 sin nombre de workspace («en la cuenta de Railway de la fábrica»), salvo que `<responsable>` indique el nombre exacto. No es decisión de producto; lo marco para que lo confirme al revisar el PR.
2. **Supabase en línea 253:** el pedido manda quitarlo porque el embudo usa HubSpot. Se quita la mención de Supabase de esa línea; las menciones de Supabase en el resto de `docs/arquitectura-peldanos.md` (diagramas, tablas de líneas 12, 34, 67, 80, 105, 186, 231) **no** están en el alcance del pedido y quedan tal cual. Lo anoto para que `<responsable>` decida si hay otro pedido.
3. **`docs/plan-peldano-1.md` línea 15 también nombra Supabase y Doppler/Sentry:** el pedido solo habla del dueño del repo; no se toca el resto de esa línea.

## Decisión de producto
Ninguna.
