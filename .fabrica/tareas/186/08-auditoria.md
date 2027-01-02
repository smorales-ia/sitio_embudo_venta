VEREDICTO: PASA

# Auditoría ciega · tarea 186 · vuelta 1

Medido el 2-ene-2027 sobre `HEAD = 489789c` contra `origin/dev` (rama de integración). De la carpeta de la tarea solo leí `01-spec.md`.

## Criterios del cambio (C1..C8)

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `grep -cF 'respuesta RF-42 · P1 del issue #66' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1` · `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md:323` (fila RF-42: «quien llegó por `escritura` y vuelve a `/empezar` **conserva** `escritura`») |
| C2 | OK | `grep -cF 'vive **solo en Supabase**: no se agregan opciones a la propiedad de rol de HubSpot' …` → `1` y `grep -cF 'solo **arman** la salida para la cola; el envío real lo hace n8n' …` → `1` · ambas en la fila RF-43, `…Especificacion_v0_4_0.md:324` |
| C3 | OK | `grep -cF 'las manda la propia app** en esa misma pasada' …` → `1`; `grep -cF '**horario hábil** de los correos de marketing lo aplica la app en esa ruta, nunca n8n' …` → `1`; `grep -cF '**de los destinos' …` → `1` · las tres en la fila RF-44, `…Especificacion_v0_4_0.md:325` |
| C4 | OK | `grep -cF 'RN-15 se lee **«en la app»**' …` → `1` · fila RN-15, `…Especificacion_v0_4_0.md:329` |
| C5 | OK | `grep -cF 'Un lead cuenta en el mes en que **llegó**, no en el que cambió de oferta' …` → `1` · fila RF-50, `…Especificacion_v0_4_0.md:341` |
| C6 | OK | `grep -cF 'respuesta RF-43 · P2 del issue #66' …` → `1` y `grep -cF 'el negocio **no se crea** y la salida queda pendiente para el reintento' …` → `1` · ambas en la fila RF-51, `…Especificacion_v0_4_0.md:351` |
| C7 | OK | `grep -cF 'con su confirmación en el issue #186' …` → `1` · cabecera «Precisado en 0.4.0 · 1-ene-2027», `…Especificacion_v0_4_0.md:9` |
| C8 | OK | `git fetch origin dev` y `git diff --name-only origin/dev...HEAD -- . ':(exclude).fabrica'` → salida vacía (exit 0) |

Leí cada fila completa (no solo el grep): el sentido de cada frase es el del criterio y ninguno de los seis IDs trae ⚠ en `docs/brain/spec-mapa.md` (filas 122, 123, 124, 130, 131 y 197).

## Criterios estándar (salida literal de `node scripts/fabrica/alcance.mjs verificar 186`)

```
CE1 OK · 27 archivos, todos en la spec o en .fabrica/tareas/186/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`. Los avisos `[tamano]` de `brain:check` son de archivos `.claude/agents/*.md` que esta rama no cambia (vienen iguales de `origin/dev`); no son error del script ni de esta tarea.

## Alcance

| Archivo del diff | Dentro / fuera |
|---|---|
| (ninguno fuera de `.fabrica/tareas/186/`) | — |

- Fuera de `.fabrica`: el diff está vacío (C8). Coincide con el alcance SÍ («la rama no cambia ningún archivo fuera de la carpeta de la tarea») y con cada punto del NO: la Spec, el mapa, el código, las pruebas, las migraciones, los workflows de n8n, `docs/embudo-escritura/01-diseno-construccion.md` y los archivos de la fábrica quedan intactos.
- `git diff --quiet origin/dev...HEAD -- docs src n8n supabase content` → iguales.
- Nota: `alcance.mjs` calcula carril `completo` porque la tabla §4 no tiene filas («no hay archivos que clasificar»), aunque el diff no trae código. La spec lo avisó en §6. Por eso no me quedé en el gate liviano: corrí también `pnpm typecheck` y `pnpm test`.

## Reglas duras (parte «auditor» de las skills de proyecto)

- `reglas-proyecto`: `docs/decisiones-equipo.md` y `content/legal/` sin cambios (diff vacío fuera de `.fabrica`). La carpeta de la Spec (`docs/_md/**`, `rutas.spec`) intacta, como pide el alcance NO. OK.
- `plataforma-datos` / `plataforma-automatizacion`: no hay código nuevo; ninguna propiedad de HubSpot, ninguna clave, ningún workflow tocado. Comprobación escéptica de que lo que la Spec declara «construido» es cierto en la rama: `src/app/api/salidas/pendientes/route.ts:2-3,9,20` (la app entrega `crm` con `crearProveedorCrm` en la misma pasada; n8n pide `correo` y `social`) y `grep -ciE 'hubapi|HUBSPOT_TOKEN' n8n/workflows/pruebas/embudo-salidas.json` → `0`. OK.
- `stack-app`: no toca páginas, `next.config.ts` ni dependencias → `pnpm build` no exigido. Sin `NEXT_PUBLIC_*` nuevas (CE2 y diff vacío). OK.
- La skill no choca con la spec de la tarea en ningún punto.

## Comandos que corrí (en la nube; `node_modules` presente, FA-138)

| Comando | Resultado |
|---|---|
| `pnpm test:hooks` | `# tests 1055 · pass 1027 · fail 0 · skipped 28` · exit 0 |
| `pnpm brain:check` | exit 0 (solo avisos `[tamano]` en `.claude/agents/*.md`, preexistentes en `dev`) |
| `pnpm spec:check` | `✔ docs/brain/spec-mapa.md al día (sha eedc3b16e6c8d202)` · `118 archivos revisados · 0 errores · 0 avisos` · exit 0 |
| `pnpm typecheck` | `✓ Types generated successfully` · `tsc --noEmit` sin errores · exit 0 |
| `TZ=UTC pnpm test` | `Test Files 73 passed (73) · Tests 928 passed (928)` · exit 0 |
| `node scripts/fabrica/alcance.mjs verificar 186` | `Criterios estándar: CUMPLE` · exit 0 |
| `pnpm build` | no corrido: el diff no toca páginas, configuración ni dependencias |

## FAIL

Ninguno.
