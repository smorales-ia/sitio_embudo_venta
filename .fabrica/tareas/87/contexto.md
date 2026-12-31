# Contexto · tarea 87 (solo punteros)

- Fila de INDICE: «Spec (única y normativa) y su mapa por líneas» → `docs/brain/spec-mapa.md` → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`.
- Fila de INDICE: «Al cambiar la Spec: qué más se revisa» → `docs/brain/reglas/spec.md` (RO-01).
- Decisiones: ninguna ADR nombrada para el estado de la Spec en INDICE (solo RO-01).
- Tramos de la Spec (líneas de la v0.4.0):
  - Cabecera de estado: línea 18 (define «construido» = en `main` con prueba).
  - §6 intro: línea 246 · 120 líneas (§6.1 a §6.10).
  - §6.3 (RF-42, RF-43, RF-44; RN-15, RN-16): línea 277 · 11 líneas.
  - §6.4 (RF-45 a RF-50; RN-17): línea 290 · 11 líneas.
- Mapa (filas de los IDs): RF-42 281, RF-43 282, RF-44 283, RF-50 299.
- Archivos de la fábrica que se tocan: ninguno. Skills de proyecto: `reglas-proyecto`, `plataforma-datos`, `plataforma-automatizacion`, `stack-app`, `leer-spec` (cargadas).
- `CLAUDE.md` de carpeta que aplica: ninguno (no se toca `src/`).
- Pistas de verificación (no copiadas): migración `supabase/migrations/20261214120000_embudo_escritura.sql`, `src/lib/proveedores/`, `src/lib/salidas.ts`, `docs/embudo-escritura/metrica.md`, tarea 66 (`.fabrica/tareas/66/estado.json`, etapa `cerrada`), tarea 74 (en curso).
