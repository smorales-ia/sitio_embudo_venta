# Bibliotecario · tarea #172 (borrador para el barrido, no es una decisión)

| ítem | firma propuesta | ¿existe? (o alias de) | destino propuesto | evidencia (captura:línea) |
|---|---|---|---|---|
| recepcion-01 · redactor-spec-01 · director-01 | `tests/componente-sin-prueba-vitest` (alias `tests/vitest-include`, `tests/vitest-solo-ts`) | nueva; distinta de `brain/skill-stack-app-vitest-include` (dato falso de la skill, ya corregido) | bitácora (una sola tarea: no alcanza para RO) | 00-recepcion:29 · 01-redactor-spec:24 · 09-director:17 |
| probador-rojo-01 | `tests/rojo-por-export-nuevo` | alias de `tests/rojo-por-modulo-inexistente` | sumar ocurrencia | 02-probador-rojo:19 |
| constructor-01 | `metodo/reutilizar-antes-de-crear` | sí | cita (FA-125) | 03-constructor-vuelta1:22 |
| constructor-02 | `nube/instalar-antes-de-vitest` | alias de `nube/instalar-dependencias-antes-del-gate` | cita (FA-138) | 03-constructor-vuelta1:37 |
| revisor-seguridad-01 | `ui/cliente-importa-lib-pura` | alias de `revision/frontera-cliente-sigue-el-grafo-de-imports` | cita | 05-revisor-seguridad-vuelta1:27 |
| revisor-seguridad-02 | `ui/href-desde-pathname` | nueva | captura | 05-revisor-seguridad-vuelta1:43 |
| revisor-ui-01 | `factory/seccion-citada-inexistente` | alias de `factory/secciones-skill-ui` (2.ª tarea: #106 y #172) | sumar ocurrencia; ver si la propuesta de reglas sigue pendiente (§Innegociables y §Móvil no están en `stack-app`); no viaja al buzón: sin síntoma, causa ni prevención | 05-revisor-ui-vuelta1:26 |
| aprobador-01 | `factory/gate-sha-vigente` | alias de `git/gate-sha-contra-head` (ya `enviada`) | sumar ocurrencia | 06-aprobador-vuelta1:19 |
| revisor-riesgo-01 | `factory/riesgo-juicio-sin-subida` | nueva | captura (cita) | 07-revisor-riesgo:21 |
| auditor-ciego-01 | `metodo/auditor-mide-gate` | sí | cita | 08-auditor-ciego:24 |
| auditor-ciego-02 | `factory/ce3-avisos-en-linea-ok` | alias de `factory/alcance-ce3-aviso` (2.ª tarea: #112 y #172) | buzón de salida: ahora trae síntoma, causa y prevención; la firma pasa a `enviada`; el script no se toca (copia) | 08-auditor-ciego:39 |
| auditor-ciego-03 | `ui/aria-label-fuera-de-content` | nueva; la regla ya está en `CLAUDE.md` (Innegociable 4) | bitácora + issue pedido `aprendizaje-a-codigo` (prueba de `aria-label` literales en `src/components`) | 08-auditor-ciego:60 |

## Notas para el barrido
- `aria-label` literal hay también en `src/components/funnel/ui.tsx:37` y `src/components/LegalDocument.tsx:16`, además de `SiteHeader.tsx:21` y `:57`. Ya venían de antes de #172.
- La lección de vitest no debe decir que un componente no se puede probar: el límite es la extensión `.ts` del archivo de prueba (`vitest.config.mts:10`).

## Capturas inválidas
Ninguna según `recolectar-senales.mjs tarea 172` (13 válidas). Dos se apartan de `aprendizajes.schema.json`, sin perder ítems:
- `03-constructor-vuelta1.json`: `lecturas.no_encontrado` trae textos en vez de objetos `{pregunta, donde_busco}`.
- `09-director.json`: `destino_sugerido` trae una ruta, que no está en la lista permitida.

## `lecturas.no_encontrado` (candidatos a índice y batería, carril reglas)
- recepción: ¿qué fila de `docs/brain/INDICE.md` cubre el encabezado del sitio (`SiteHeader.tsx`)? La halló buscando en `src/`.
- revisor-ui: ¿dónde están §Innegociables y §Móvil de `stack-app` (qué interfaces son de teléfono)? Misma firma que revisor-ui-01.
- constructor: `src/components/CLAUDE.md` y `src/lib/CLAUDE.md` (archivos que no existen; no propongo pregunta).
