# Recepción · tarea #172 · el logo del encabezado lleva a la oferta en que está la persona

**Interfaz:** `APP` (solo la app; no toca brain, CI ni factory).
**Tipo y scope:** `fix(embudo-iapro)` (el logo del embudo lleva a `/empezar` también en `/escritura/*`: es un error de enlace, no una función nueva).

## Requisitos
- **Spec §6.1, fila «El logo lleva a la oferta en que estás» (línea 295 de `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`, dentro de §6.1, líneas 286 a 301).** Regla: en `/escritura/*` el wordmark «iapro» lleva a `/escritura`; en el resto del sitio, a `/empezar`. Estado: sin ID de RF; no hay fila de RF en el mapa. Fuente de la decisión: issue #100 (pregunta 1).
- **Criterios del issue:** C1 `/escritura/empezar` → `/escritura` · C2 `/escritura/gracias` → `/escritura` · C3 `/empezar` y `/gracias` → `/empezar` · C4 prueba co-ubicada sin servicios reales.
- **Nota sobre la regla «cualquier ruta bajo /escritura/*»:** el issue la enuncia en general, pero sus criterios solo nombran `empezar` y `gracias`. Se construye la regla general (incluye `/escritura/videos`, que hoy usa el encabezado del embudo); eso es coherente con la Spec §6.1 («en `/escritura/*`»).
- Sin ⚠ en el mapa para esta fila.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `src/components/SiteHeader.tsx` | existe | Hoy tiene `href="/empezar"` fijo en la rama del embudo (líneas 54-58). Único cambio de código previsto. |
| `src/lib/sitio.ts` | existe | Ya tiene `esRutaDelSitio` y `RUTAS_SITIO` (incluye `/escritura` como página del sitio). Ver Dudas: el sitio sugerido para la decisión pura. |
| prueba co-ubicada de la decisión | a crear | `src/lib/sitio.test.ts` (existe; vitest solo incluye `src/**/*.test.ts`, así que un `SiteHeader.test.tsx` **no correría**). Ver Dudas. |

## Dudas
1. **Dónde va la prueba (C4).** El issue pide «SiteHeader.tsx y su prueba», pero `vitest.config.mts` incluye solo `src/**/*.test.ts`: un `SiteHeader.test.tsx` no corre en el gate, y el componente no tiene prueba hoy. Propuesta para el redactor: sacar la decisión a una función pura (p. ej. `inicioDeLaOferta(pathname)` en `src/lib/sitio.ts`, con su prueba en `sitio.test.ts`) y que `SiteHeader.tsx` la use. Es un detalle de construcción, no de producto; el redactor lo fija en la spec. Si prefiere probar el componente con un `.test.ts`, lo dice en la spec.
2. **`/escritura` exacto.** `/escritura` está en `RUTAS_SITIO` (encabezado del sitio, con menú y logo que va a `/`). Ese encabezado no cambia: el issue habla solo del wordmark del embudo. Se anota para que el redactor no lo toque.

## Pedidos hermanos
Ninguno. El issue no deja nada a «otro pedido».

## Riesgo previsible
Ninguno de nivel alto o medio. `src/components/**` y `src/lib/sitio.ts` son código de pantalla/lib pura (bajo). No toca `src/app/api/**`, `supabase/**`, HubSpot, n8n ni textos de `src/content/`.

## Adjuntos
No hay `adjuntos/INDICE.md`: sin adjuntos.
