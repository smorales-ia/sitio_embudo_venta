# Bibliotecario · tarea #87 (borrador para el barrido, no decisión)

Copia (`proyecto.es_fabrica: false`): lo de alcance `factory` va al buzón de salida, nunca a una RO ni al manifiesto.

| ítem | firma | ¿existe? (o alias de) | destino propuesto (escalera) | evidencia |
|---|---|---|---|---|
| recepcion-01 | spec/estado-desfasado | alias de `spec/estado-rf-al-construir` (#8) | 2.ª tarea ⇒ regla RO (`docs/brain/reglas/spec.md`: el PR que cierra una tanda pone el estado en la Spec y regenera el mapa) + issue pedido `aprendizaje-a-codigo` (filas «pendiente» de §6 contra rutas existentes) | 00-recepcion.json:33-48 |
| redactor-spec-01 | spec/estado-construido-dev-main | no (nueva; vecina de `spec/estado-rf-al-construir`) | issue pedido `decision-de-producto`: ¿la Spec suma «construido en dev» o cambia la definición de la línea 18? | 01-redactor-spec.json:35-45 |
| redactor-spec-02 | brain/skills-aun-no-existe-desfasado | alias de `spec/skills-atrasadas` (RO-01) | **fuga** de RO-01 (2.ª tras #66): ya tiene destino, solo suma ocurrencia; ≥ 2 fugas ⇒ candidata a línea en skill + issue `aprendizaje-a-codigo` (grep «aún no existe» en `.claude/skills` contra `test -e`) | 01-redactor-spec.json:55-71; hoy siguen 7 líneas «aún no existe» en 4 skills |
| redactor-spec-03 | spec/rf45-tramo-12-ver-el-video | no (nueva) | issue pedido `decision-de-producto` (¿«Ver el video» entra al §12 del diseño o RF-45 acepta §10?) | 01-redactor-spec.json:78-88 |
| redactor-spec-04 | spec/rn17-enlace-videos-404 | no (nueva) | issue pedido `decision-de-producto` (descarte apunta a `/escritura/videos`, 404 hasta RF-56) | 01-redactor-spec.json:95-101 |
| redactor-spec-05 | factory/recepcion-premisa-sin-medir | alias de `metodo/premisa-medida` (FA-48/FA-51) | fuga de una regla de la fábrica; firma ya en `captura`: suma ocurrencia. Sin `sintoma` en la captura ⇒ no viaja al buzón todavía | 01-redactor-spec.json:111-119 |
| redactor-spec-06 | spec/medicion-rama-sin-git | no (nueva) | captura (alcance factory; sin síntoma ni causa ni prevención ⇒ no se envía) | 01-redactor-spec.json:129-135 |
| constructor-01 | factory/spec-bajo-candado | no (nueva) | buzón de salida → `enviada` (trae síntoma, causa y prevención); alias local: `candado/spec-ruta-fija-sin-camino` | 03-constructor-vuelta1.json:20-33 |
| constructor-02 | comandos/no-rodear-candado | no (nueva) | `regla_aplicada` FA-135: solo cita, captura | 03-constructor-vuelta1.json:39-45 |

## Capturas inválidas (se saltan)
- `09-director.json` (ítem director-01, firma `candado/spec-ruta-fija-sin-camino`): `destino_sugerido: "issue-fabrica"` no está en el enum del esquema. Su lección es la misma de constructor-01.
- `09-director-retoma.json` (ítem director-01, firma `desbloqueo/verificar-todos-los-criterios`): mismo error de `destino_sugerido`. Lección nueva (el desbloqueo verificó C3, C4 y C6 y no C2); si el barrido la acepta, va al buzón, pero le faltan `sintoma`, `causa_raiz` y `prevencion`.

## lecturas.no_encontrado
- 00-recepcion.json:21-27 y 01-redactor-spec.json:23-29 (la misma pregunta): ¿qué estado lleva en la Spec lo construido en dev que aún no está en main? Solo la línea 18 de la Spec lo dice ⇒ corrección del índice (`docs/brain/INDICE.md` fila «Spec» → nota de estados) y pregunta candidata para `docs/brain/pruebas/bateria-ciega.json` (`ambito: spec`), carril reglas.

## Notas para el barrido
- La tarea quedó BLOQUEADA dos veces en construcción por el mismo candado de la Spec (estado.json, historial). Falta C2: 6 celdas «construido en dev» → «construido» (RF-45..RF-49, RN-17) + `pnpm spec:mapa`; eso lo hace una sesión con permiso sobre la Spec.
- Números (vueltas, relanzados, modelo): sacarlos de `recolectar-senales.mjs tarea 87`, no de este borrador.
