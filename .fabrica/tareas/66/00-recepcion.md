# Recepción · Tarea 66 · Tanda A · cerebro: Supabase, adaptadores y cola de salida

**Interfaz:** APP (transversal de la app: `src/`, `supabase/`, `n8n/`)
**Tipo:** feat · **scope:** `embudo-iapro`
**Carril estimado:** completo (código de servidor, migración y workflow).

## Requisitos
Spec 0.4.0 (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`), por el mapa `docs/brain/spec-mapa.md`:

| ID | Línea (nº líneas) | Qué pide (resumen) |
|---|---|---|
| RF-42 | 281 (§6.3), 1 línea | Migración `20261214120000_embudo_escritura.sql`: columnas de `leads` (`oferta`, `etapa_venta`, etc.), tablas nuevas con RLS, triggers, `oferta` opcional en `POST /api/lead`. |
| RF-43 | 282 (§6.3), 1 línea | Adaptadores `src/lib/proveedores/` (CRM, correo, social, agenda), elección por variable, adaptador HubSpot de negocios sin crear propiedades. |
| RF-44 | 283 (§6.3), 1 línea | Cola de salida `salidas`: `POST /api/salidas/pendientes` y `POST /api/salidas/hecha` firmados, workflow `embudo-salidas` sin `IF` de negocio. |
| RF-50 | 299 (§6.4), 1 línea | Vista `embudo_metrica` dentro de la migración de RF-42. |
| RN-15 | 287 (§6.3), 1 línea | Decisiones en la app desde Supabase; ningún workflow con condición de negocio. |
| RN-16 | 288 (§6.3), 1 línea | Si un servicio falla, la persona sigue y la salida queda `pendiente`. |

Sin ⚠ en el mapa para estos IDs. Supuestos de diseño: `docs/embudo-escritura/01-diseno-construccion.md` §2 a §6 y §13 a §15 (el issue pide usarlo como supuesto; no hay TBD que bloquee esta tanda: TBD-14 está cerrado en RF-44).

Referencias de la skill `reglas-proyecto`: una RF por tarea no aplica (es tanda); scope `embudo-iapro`; la oferta `diagnostico` no cambia de comportamiento.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | migración y campo oferta | RF-42, RF-50 | sí |
| 2 | adaptadores, batería de contrato y HubSpot con negocios | RF-43 | no |
| 3 | cola de salida, rutas firmadas y workflow embudo-salidas | RF-44, RN-15, RN-16 | no |
| 4 | integración | INT-1 | no |

Cada requisito va en un solo bloque. El orden sugerido del issue separaba RF-43 y RF-44 en dos pasos cada una; se funden para cumplir esa regla (un requisito, un bloque).

## Archivos probables
- `supabase/migrations/20261214120000_embudo_escritura.sql` → a crear (RF-42, RF-50). Migración de producción: riesgo alto (skill `plataforma-datos`).
- `supabase/migrations/20261128200000_leads.sql` → existe; modelo de la prueba de texto y del patrón RLS.
- `src/lib/supabase.ts` → existe; `toLeadRow` suma `oferta` y las columnas de escritura solo si vienen (RF-42).
- `src/lib/supabase.test.ts` → existe; a ampliar («toLeadRow con oferta escritura»).
- `src/lib/lead.ts` → existe; `leadSchema` acepta `oferta` y respuestas (RF-42).
- `src/lib/lead.test.ts` → existe; a ampliar.
- `src/app/api/lead/route.ts` → existe; capa de servidor (riesgo medio).
- `src/lib/registroLead.ts` y `src/lib/registroLead.test.ts` → existen; la cola complementa RF-15 y RN-16 sin cambiar el comportamiento de `diagnostico`.
- `src/lib/hubspot.ts` → existe; se envuelve, no se cambia (RF-43).
- `src/lib/proveedores/` → a crear: interfaces, un archivo por herramienta (`hubspot-crm.ts`, `brevo-correo.ts`, `meta-social.ts`, `calendly-agenda.ts`), `contrato.test-kit.ts`, `hubspot-crm.test.ts`, elección por variable (RF-43).
- `src/lib/salidas.ts`, `src/lib/salidas.test.ts`, `src/lib/salidas-rutas.test.ts` → a crear (RF-44).
- `src/lib/salidas-n8n.test.ts` → a crear (copia idéntica del JSON, RF-44).
- `src/app/api/salidas/pendientes/route.ts` y `src/app/api/salidas/hecha/route.ts` → a crear (capa de servidor, riesgo medio; §6.2 las nombra en `src/app/api/salidas/`).
- `n8n/workflows/pruebas/embudo-salidas.json` → a crear (RF-44, sin credenciales, sin `IF` de negocio).
- Verificador HMAC de §2.4 (`src/lib/firma.ts` o el que use `/api/recordatorios/*`) → existe; reutilizar, no duplicar (FA-125). Confirmar ruta en construcción.

## Riesgo previsible
- **Alto:** `supabase/migrations/**` (la migración se aplica en producción; skill `plataforma-datos`).
- **Medio:** `src/app/api/**` (rutas nuevas de salidas y cambio en `POST /api/lead`).
- Ninguna ruta del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) está en el alcance.
- Escribir en HubSpot: la tanda no crea propiedades ni opciones; el adaptador de negocios usa etiquetas (RF-43). Si el constructor necesita una propiedad nueva, queda BLOQUEADO para el responsable.

## Dudas
- Ninguna decisión de producto abierta en esta tanda: el issue remite al diseño §2 a §6 como supuesto, y el diseño cierra TBD-14 (RF-44) y D3 (sin propiedades nuevas).
- El pipeline «Escritura en un clic» debe existir en HubSpot antes de que el adaptador busque sus etapas. Hoy no se crea desde la fábrica (D10: lo crea el responsable en la última tanda). La prueba con `fetch` simulado no lo necesita; la ejecución real sí. Se anota como paso del responsable, no bloquea.
- Las rutas `/api/crm/etapas`, `/api/publicaciones/*`, `/api/conversion` y `/api/social/meta` quedan fuera de esta tanda (van en las tandas B a E).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número (tanda B) | rutas `/escritura`, `/escritura/empezar`, calificación RN-17 y oferta `escritura` en `src/lib/ofertas/` | Spec §6.2 y §6.4; `docs/embudo-escritura/02-plan-construccion-tandas.md` línea 73 y siguientes |
| sin número (tandas C a E) | CRM etapas RF-52, secuencia SE RF-53, conversión RF-55, publicaciones RF-58, Meta RF-59 | `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda A y siguientes |

El issue no pide esas RF: no son alcance de esta tanda.
