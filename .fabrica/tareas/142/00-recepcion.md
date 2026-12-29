# Recepción · tanda #142 · escritura E: redes, publicaciones y privacidad

**Interfaz:** APP (`embudo-iapro`). **Tipo de commit:** `feat`. **Scope:** `embudo-iapro`.

## Requisitos

| RF/RN | Qué pide | Fila del mapa (Spec `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`) |
|---|---|---|
| RF-60 | `content/legal/privacidad.md` lista a Meta como proveedor de comentarios y mensajes (la mitad del SaaS ya está) | línea 203 (§3) |
| RF-57 | Guion de video (ya en `01-diseno-construccion.md` §12.9) y tabla de `publicaciones.md` con 8 filas y `utm_content` único | línea 354 (§6.9) |
| RF-58 | `publicaciones` con enlace y `utm_content`; `POST /api/publicaciones/pendientes` y `/hecha` con firma; adaptador `meta-social.ts`; workflow `embudo-publicaciones` (cada hora); `linkedin` → `asistida` + correo | línea 355 (§6.9) |
| RF-59 | `GET|POST /api/social/meta` con reto y `X-Hub-Signature-256`; decisión en la app; textos de `src/content/social.ts` (§12.8); `interacciones` | línea 356 (§6.9) · ⚠ ver Dudas 1 (R7 cambia el criterio) |
| RN-23 | Solo los campos permitidos; purga a 90 días con `interacciones_purgar()`; Meta en `privacidad.md` antes del webhook | línea 360 (§6.9) |

Integración (INT-1): marcar RF-57 a RF-60 y RN-23 como construido en la Spec y regenerar `docs/brain/spec-mapa.md` con `pnpm spec:mapa`. ⚠ `docs/_md/**` es ruta fija del candado (ver Riesgo).

Ya construido, no se rehace (issue, revisado contra `main`): destino `social` de la cola (`src/lib/salidas.ts`, `cargaSocialSchema`), tablas `publicaciones` e `interacciones` (migración `20261214120000_embudo_escritura.sql`, aplicada), interfaz `ProveedorSocial` (`src/lib/proveedores/social.ts`) y su elección en `src/lib/proveedores/elegir.ts`, `docs/embudo-escritura/publicaciones.md` (8 filas), Google/YouTube en `privacidad.md`.

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | privacidad: Meta en la política | RF-60 | no |
| 2 | tabla publicaciones y migración de purga | RF-57 | sí |
| 3 | publicar: rutas y workflow | RF-58 | no |
| 4 | respuesta automática de Meta | RF-59 | no |
| 5 | purga a 90 días y aviso de LinkedIn | RN-23 | no |
| 6 | integración | INT-1 | no |

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `content/legal/privacidad.md` | existe | Meta como proveedor de comentarios y mensajes (RF-60). Riesgo alto |
| `docs/embudo-escritura/publicaciones.md` | existe | §2 dice «responder a cualquier comentario»: corregir a R7. Dominio `https://iapro.cl` (R1) |
| `docs/embudo-escritura/01-diseno-construccion.md` | existe | fuente de `src/content/social.ts` (§12.8); no se reescribe |
| `supabase/migrations/<nueva>.sql` | a crear | `interacciones_purgar()` y grants; riesgo alto |
| `docs/brain/migraciones-aplicadas.md` | existe | fila `pendiente` de la migración nueva (RO-02) |
| `src/lib/proveedores/meta-social.ts` | a crear | adaptador `ProveedorSocial`; pasa `contrato.test-kit.ts` |
| `src/lib/proveedores/social.ts`, `elegir.ts`, `contrato.test-kit.ts` | existen | interfaz y batería, sin cambio previsto |
| `src/lib/publicaciones.ts` y `src/lib/publicaciones.test.ts` | a crear | RF-58 (entrega, `asistida`, `hecha`) |
| `src/app/api/publicaciones/pendientes/route.ts`, `hecha/route.ts` | a crear | RF-58; carpeta `src/app/api/publicaciones/` no existe |
| `src/app/api/social/meta/route.ts` | a crear | RF-59; carpeta no existe |
| `src/lib/social.ts` y `src/lib/social.test.ts` | a crear | decisión de RF-59 y RN-23 |
| `src/content/social.ts` | a crear | textos literales de §12.8 (RO-03) |
| `src/lib/firma.ts` | existe | firma `X-Iapro-Firma` ya construida |
| `src/lib/salidas.ts` | existe | encolar salidas `social` (sin cambio de cola: medio si se toca) |
| `n8n/workflows/pruebas/embudo-publicaciones.json`, `n8n/codigo/publicaciones.mjs` | a crear | workflow cada hora; prueba de copia idéntica; sin IF de negocio (RN-15) |
| `docs/brain/spec-mapa.md` | existe | regenerar con `pnpm spec:mapa` |
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | existe | marcar RF-57..60 y RN-23 en INT-1 (ruta fija del candado) |

## Riesgo previsible

- **Alto:** `content/legal/**` (sin auto-merge, lo mezcla el responsable); `supabase/migrations/**`; `n8n/workflows/**` y `n8n/codigo/**`; `docs/brain/migraciones-aplicadas.md` no es alto, pero el registro de RO-02 se revisa antes de `main`.
- **Medio:** `src/app/api/**` (ya sube por ruta); `src/lib/salidas.ts` si se toca.
- **Ruta que ningún agente puede escribir:** `docs/_md/**` está en `FIJAS` de `.claude/hooks/candado.mjs` («la Spec y las fuentes canónicas»), y `docs/brain/INDICE.md` dice que la fábrica no edita la Spec. El paso INT-1 (marcar RF-57..60 y RN-23 como construidos) quedará BLOQUEADO más adelante salvo que `<responsable>` lo haga a mano. Se avisa ahora.
- Operaciones que no se deshacen (RO-04): publicar el video y responder en público o por DM. Cada salida necesita `clave` idempotente y cerrarse con `id_externo` aunque falle guardar el dato.
- RO-06: si el webhook de Meta encola antes de escribir `interacciones`, el reintento tiene que volver a pedir el efecto que falte.

## Dudas

1. **Choque RF-59 vs R7 (resuelta por Sergio, 29-dic).** La Spec (RF-59) y `publicaciones.md` §2 dicen responder a cualquier comentario. R7 dice solo a los que contienen ESCRITURA; los DM siguen con enlace. Sigo R7 (la respuesta del responsable manda). El redactor debe reescribir el criterio de RF-59 en su spec y corregir §2 en esta tanda. Cita: issue «Respuestas» R7.
2. **Dominio de los enlaces (R1) frente a la skill `reglas-proyecto`.** La skill dice que hoy se lanza con el dominio de Railway y que `iapro.cl` llega cuando salga el DNS. R1 dice que `iapro.cl` responde desde el 29-dic. Por la regla de skill gana la skill, pero R1 es decisión explícita del responsable. Propongo usar `https://iapro.cl` como indica R1 y que `<responsable>` confirme. Lo reporto.
3. **Texto de Meta en `privacidad.md`.** La fila actual dice «Medición de anuncios y contenidos, solo con tu consentimiento». Comentarios y mensajes no son por consentimiento. Hay que redactar la fila y Sergio la aprueba (legal, riesgo alto).
4. **Purga (R2).** La llama `embudo-salidas` una vez al día, no `pg_cron`. Hoy `docs/decisiones-equipo.md` y Spec §6 dicen otra cosa; R2 manda. Se anota en la integración.
5. **RF-57, criterio de UTM.** El criterio pide `utm_medium` en cada enlace. La tabla de `publicaciones.md` no lo muestra en las filas de DM. El redactor lo revisa al cargar la tabla.
6. **Sin decisión de producto pendiente.** Todas las respuestas del issue están dadas; no hay `BLOQUEADO: decisión de producto`.

## Pedidos hermanos

Ninguno. El issue no nombra otros pedidos.

## Adjuntos

No hay `adjuntos/` en esta tarea.
