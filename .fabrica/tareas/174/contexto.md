# Contexto · tarea 174 (solo punteros)

## Filas del INDICE (docs/brain/INDICE.md)
- Spec (única y normativa) y su mapa por líneas: `docs/brain/spec-mapa.md` → `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`
- Qué estado lleva un requisito («construido» = en `main`; «pendiente» = aún no existe); fila de la cabecera de la Spec y su nota de #51
- Al cambiar la Spec: RO-01 → `docs/brain/reglas/spec.md`

## ADR y RO que aplican
- RO-01 · Las skills de proyecto y el CLAUDE.md raíz siguen a la Spec → `docs/brain/reglas/spec.md` (probablemente no aplica: solo cambia una celda)
- ADR: ninguno encontrado en `docs/brain/decisiones/` sobre la columna de estado (Grep sin resultados)
- Fábrica: candado por agente (referencia §Candado por agente); riesgo alto de `docs/_md/**`, `scripts/brain/**`, `.github/**` (referencia §Contrato de riesgo)

## Tramos de la Spec (por el mapa, skill leer-spec)
- §1 App · landing de captación: línea 25, 54 líneas (tabla de RF desde la línea 49)
- Cabecera (notas de versión y estado): líneas 1–23
- §2 Integraciones: línea 79, 145 líneas
- §6 Embudo de venta · escritura: línea 282, 122 líneas

## CLAUDE.md de carpeta que se cargarán
- Ninguno aplicable: solo `CLAUDE.md` raíz (`/home/user/sitio_embudo_venta/CLAUDE.md`)

## Skills de proyecto leídas
- `reglas-proyecto`, `plataforma-datos`, `plataforma-automatizacion`, `stack-app`, `leer-spec` (no se usaron más allá de lo citado en 00-recepcion.md)
