# Bibliotecario · tarea #112 · borrador para el barrido (no es una decisión)

`captura:línea` es relativo a `aprendizajes/` (nombre sin `-vuelta1.json` / `.json`). `registro` = `.fabrica/aprendizajes/registro.json`.

| ítem | firma | ¿existe? (o alias de) | destino propuesto (escalera) | evidencia |
|---|---|---|---|---|
| recepcion-01 · redactor-spec-04 | spec/miniatura-antes-de-apretar | nueva; cercana a `ui/fachada-youtube` | bitácora (ya resuelta en la spec, sin issue) | 00-recepcion:38 · 01-redactor-spec:102 |
| redactor-spec-01 · revisor-riesgo-02 | spec/youtube-sin-fachada-en-gracias · spec/legal-youtube-sin-fachada | alias de `ui/fachada-youtube` (ya tiene `spec/fachada-youtube-gracias`) | suma ocurrencia; issue pedido `decision-de-producto`: ¿`/gracias` y `/documentos` cargan YouTube solo al apretar? Si es sí, prueba que lo vigile | 01-redactor-spec:41 · 07-revisor-riesgo:40 |
| redactor-spec-02 | spec/fecha-actualizacion-legal | nueva | issue pedido `decision-de-producto`: ¿un cambio legal mueve `fechaActualizacion`? | 01-redactor-spec:62 |
| redactor-spec-03 | spec/estado-rf-desactualizado | alias de `spec/estado-rf-al-construir` (issue ya pedido) | suma ocurrencia y fuga (RF-56 sigue «pendiente»); sin texto nuevo | 01-redactor-spec:82 |
| constructor-01 | metodo/avisar-fuera-de-alcance | nueva en el registro; la regla es FA-128 | captura (cita de FA-128) | 03-constructor:20 |
| constructor-02 · aprobador-01 | spec/criterio-diff-sin-commit · factory/criterio-diff-tras-commit | nuevas, son una sola (no es la de «tras desbloqueo en base») | bitácora; al buzón solo cuando tenga causa y prevención | 03-constructor:34 · 06-aprobador:22 |
| revisor-codigo-01 | factory/mensaje-commit-etapa-omitida | nueva | bitácora; al buzón solo cuando tenga síntoma, causa y prevención | 05-revisor-codigo:19 |
| aprobador-02 | spec/legal-youtube-pendientes-pr | nueva; repite redactor-spec-01 y 02 | ninguno aparte (queda la frase «por encargo nuestro» de §4 como duda del PR) | 06-aprobador:40 |
| revisor-riesgo-01 | factory/riesgo-legal-por-regla-proyecto | nueva | captura (cita: `content/legal/**` ya sube a alto) | 07-revisor-riesgo:23 |
| auditor-ciego-01 | spec/criterios-por-comando | nueva | captura (buena práctica) | 08-auditor-ciego:24 |
| auditor-ciego-02 | metodo/legal-contra-codigo | nueva | bitácora (1 tarea, costo bajo: todavía no sube a la skill) | 08-auditor-ciego:41 |
| auditor-ciego-03 | comandos/test-hooks-duracion | alias de `tests/test-hooks-duracion` (`enviada`) | suma ocurrencia; no se reenvía | 08-auditor-ciego:64 |
| auditor-ciego-04 | factory/alcance-ce3-aviso | nueva, `factory` | captura; al buzón cuando tenga prevención (nunca se edita el script aquí) | 08-auditor-ciego:83 |

## Capturas inválidas (se anotan y se saltan)
Comprobadas contra `.fabrica/aprendizajes.schema.json`. `capturas.mjs` no se ejecutó: el guardia bloqueó el comando que lo incluía.
- `05-revisor-seguridad-vuelta1.json`: el `resumen` de `revisor-seguridad-02` tiene 227 caracteres (máximo 200).
  Quedan sin clasificar: `secretos/legal-afirmacion-vs-codigo` (parece la misma que `metodo/legal-contra-codigo`),
  `comandos/guardia-adjuntos-solo-lectura` y `secretos/diff-solo-legales`.
- `09-director.json`: el `resumen` de `director-01` tiene 221 caracteres y `reglas_relacionadas` trae «DF-023», que el
  esquema no admite. Queda sin clasificar: `carril/sin-codigo-legal-riesgo-alto` (además, `carril` no es un dominio de la lista).

## `lecturas.no_encontrado`
- ¿Qué regla y qué fila del índice gobiernan los textos de `content/legal/`? Se halló en `factory.config.json` y la skill
  `reglas-proyecto` (00-recepcion:30). Candidata a corregir el índice y a pregunta de la batería ciega.
- ¿Cambiar un texto legal obliga a mover `fechaActualizacion`? Ninguna regla lo dice (01-redactor-spec:33). Depende de la
  decisión de producto de arriba.
