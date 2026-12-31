# Contexto · tarea #117 (solo punteros)

## Fuentes del proyecto
- `CLAUDE.md` raíz (innegociables 2, 3 y 5: secretos, pruebas sin servicios reales, n8n nunca decide).
- `docs/brain/INDICE.md`: filas de «Capa de servidor» (skill `stack-app` §Pantalla y servidor y skill `plataforma-datos`) y «Adaptadores de las herramientas (RNF-08) y cola de salida (RF-44)» → `src/lib/proveedores/` y `src/lib/salidas.ts`.
- ADR en `docs/brain/decisiones/`: ninguno que nombre CRM, etapas o salidas (búsqueda sin resultados).
- RO aplicables: ninguna de `docs/brain/reglas/` toca este cambio (RO-01 espec, RO-02 migraciones).

## Spec (por el mapa, `docs/brain/spec-mapa.md`)
- RF-52 · línea 310 (§6.5, sección en línea 305, 11 líneas).
- RN-18 · línea 314 (§6.5).
- RN-15 · línea 287 (§6.3, sección en línea 277, 13 líneas).

## Skills que se cargan
- `reglas-proyecto`, `plataforma-datos` (§CRM, salidas), `plataforma-automatizacion` (§La cola de salida, n8n no decide).
- `stack-app`, §Pantalla y servidor (route handlers sin `runtime`, con `cacheComponents`).

## Archivos y CLAUDE.md de carpeta
- Archivos del diff: ver `00-recepcion.md` §Archivos probables.
- No se localizó un `CLAUDE.md` de carpeta en `src/app/api/crm/etapas/` ni en `n8n/`.
