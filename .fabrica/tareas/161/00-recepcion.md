# Recepción · #161 · tanda A (réplica A: la app lista para la réplica y el espejo del CRM)

**Interfaz:** `APP` · **Tipo:** `feat` · **Scope:** `embudo-iapro` · **Modo:** tanda (sin llave de tanda: la cabecera del issue no trae «Llave de tanda»).

## Requisitos (Spec `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`, por el mapa)

| ID | Línea inicial · líneas | Qué pide (resumen) |
|---|---|---|
| RF-92 | 498 · 1 (§7.8, §7.8 = 491–502) | `GET /api/salud` agrega `commit` (variable del hosting, o `desconocido`) |
| RF-93 | 499 · 1 (§7.8) | Adaptador `espejo` del CRM con `CRM_PROVEEDOR=espejo` y `CRM_ESPEJO_URL` (https); pasa la batería de contrato |
| RF-94 | 500 · 1 (§7.8) | `GET /api/salud` agrega `configuracion`: solo booleanos y estados cerrados, sin ningún valor |
| RF-95 | 501 · 1 (§7.8) | Suscripción idempotente del webhook de Calendly al arrancar |
| RNF-08 | 246 · 1 (§4) | Toda herramienta externa pasa por su adaptador y su batería de contrato |
| RN-28 | 507 · 1 (§7.9) | Nada de prueba toca `production` (referencia para el espejo y la migración) |
| RF-33 | 134 · §2.5 | `GET /api/salud` responde 503 en todo lo que no es `ok`: la tanda solo suma campos |

Diseño que la tanda sigue (no es normativo: manda la Spec): `docs/replica-autonoma/01-diseno-construccion.md` §0 (D2, D3, D4),
§2 (piezas), §14 (L-13, L-14, L-15). §10 no lo leyó esta recepción: lo lee el redactor si la spec lo necesita.
Plan de tandas: `docs/replica-autonoma/02-plan-construccion-tandas.md` §4, tanda A (BASE, riesgo alto).

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | espejo del CRM: migración, función y adaptador | RF-93 | sí |
| 2 | commit en GET /api/salud | RF-92 | no |
| 3 | configuración en GET /api/salud | RF-94 | no |
| 4 | suscripción de Calendly al arrancar | RF-95 | no |
| 5 | integración | INT-1 | no |

Nota: el orden sugerido del issue pone migración y adaptador en bloques 1 y 2. Como RF-93 es una sola RF y cada RF va en un solo bloque, se juntan en el bloque 1 (ver Dudas, punto 1).

## Archivos probables

- `src/lib/proveedores/espejo.ts` → a crear (adaptador `espejo`, RF-93).
- `src/lib/proveedores/espejo.test.ts` → a crear (batería de contrato con `fetch` simulado; RF-93).
- `src/lib/proveedores/elegir.ts` → existe; sumar la rama `espejo` (hoy solo `hubspot` y `null`).
- `src/lib/proveedores/crm.ts` → existe (interfaz `ProveedorCrm`).
- `src/lib/proveedores/contrato.test-kit.ts` → existe (batería que debe pasar el espejo).
- `src/lib/hubspot.ts` → existe; **no se toca** (`buildUpsertBody` es la forma del cuerpo que el espejo reproduce).
- `supabase/functions/hubspot-espejo/` → a crear (la carpeta no existe; ubicación supuesta, ver Dudas 2).
- `supabase/migrations/<marca posterior a 20261230120000>_replica.sql` → a crear: `hubspot_espejo`, `replica_corridas`, `replica_configuracion` y bucket `replica`; RLS activo sin políticas; grants a `service_role`.
- `docs/brain/migraciones-aplicadas.md` → existe; sumar la fila de la migración en `pendiente` (RO-02).
- `src/app/api/salud/route.ts` → existe; `commit` (RF-92) y `configuracion` (RF-94). Contrato 503 intacto.
- `src/lib/supabase.ts` y `src/lib/supabase.test.ts` → existen; RF-92 (tests «salud trae el commit…» según la Spec).
- `src/lib/salud.ts` y `src/lib/salud.test.ts` → a crear (RF-94; la prueba de secretos ficticios va aquí).
- `src/lib/calendly-suscripcion.ts` y `src/lib/calendly-suscripcion.test.ts` → a crear (RF-95).
- `scripts/calendly-suscribir.mjs` y `src/lib/calendly-suscribir.test.ts` → existen; su lógica se reutiliza, no se borra el script.
- Punto de arranque del servidor → a crear, supuesto `src/instrumentation.ts` (ver Dudas 3).

## Riesgo previsible

- **Alto:** `supabase/migrations/**` (`riesgo.reglas_proyecto`). La migración **no** se aplica en producción en esta tanda (Spec y diseño D3); su fila queda `pendiente`.
- **Medio por regla:** `src/app/api/**` (la ruta de salud) y `src/lib/supabase.ts` (`riesgo.reglas_proyecto`).
- **Alto por juicio (revisor-seguridad):** RF-94 agrega estados a una ruta pública (L-13). Debe probarse que ningún valor de variable aparece en la respuesta.
- **Alto por juicio (revisor-riesgo):** RF-95 escribe en Calendly de producción al arrancar (L-14). Idempotente y sin borrar, pero es una escritura externa en producción.
- **Medio por juicio:** `src/lib/proveedores/elegir.ts` cambia a qué CRM llega la escritura cuando se define `CRM_PROVEEDOR`; sin la variable no cambia nada.
- **Candado:** ninguna ruta de esta tanda está en `.claude/`, `.github/`, `*.check.mjs` ni en la tabla FIJAS. No bloquea.

## Pedidos hermanos

Ninguno. Las tandas B a F del plan son pedidos propios y no se construyen aquí.

## Dudas (no bloquean; para el redactor y `<responsable>`)

1. **Bloques.** El orden sugerido separa migración y adaptador. Se juntan en el bloque 1 porque RF-93 es una sola RF. Supuesto: el redactor deja la migración y la función primero dentro de ese bloque.
2. **Función de borde `hubspot-espejo`.** La Spec no dice dónde va el código. Supuesto: `supabase/functions/hubspot-espejo/`. Desplegarla en el Supabase de pruebas es paso de `<responsable>`, no de la fábrica (diseño §2). Los tests cubren el adaptador con `fetch` simulado, no la función.
3. **Punto de arranque de RF-95.** La Spec dice «al arrancar» y no dice dónde. Supuesto: `src/instrumentation.ts` (hook de arranque de Next.js). Antes de usarlo, el redactor lo confirma en `node_modules/next/dist/docs/` (AGENTS.md).
4. **Caché en RF-94.** La Spec dice «con caché de un día, `calendly_webhook` y `crm_propiedades`, ambos por lectura». Supuesto: caché de un día para los dos campos.
5. **Alcance de HubSpot (RO-05, `docs/brain/reglas/hubspot.md`).** `crm_propiedades` lee el esquema de propiedades de contactos, un uso que la app no tenía. El alcance que necesita (probablemente `crm.schemas.contacts.read`) no aparece en `plataforma-datos` §Token ni en `docs/guias/tus-pasos.md` §2a. Sin él, el campo dice `no_verificable` y nada se rompe. Paso de `<responsable>`: sumar el alcance a la app privada antes de publicar. Actualizar esos textos lo hace `<responsable>`: la skill vive en `.claude/` (candado).
6. **Variable `CRM_ESPEJO_URL`.** Aparece en RF-93 y no en `plataforma-datos`. Queda para una tanda de documentación o como paso de `<responsable>`.
7. **Estado en la Spec.** RF-92 a RF-95 siguen `pendiente` en la Spec; la fábrica no la edita (candado). Lo marca `<responsable>` al mezclar.

Ninguna decisión de producto está abierta: el diseño §0 ya la resuelve (D1 a D16) y la Spec fija el comportamiento de cada RF.
