# Bibliotecario · tarea #186 (borrador para el barrido, no es decisión)

Copia (`proyecto.es_fabrica: false`): lo de alcance `factory` va al buzón de salida, nunca a RO ni a un archivo del manifiesto.

| Ítem | Firma | ¿Existe? (o alias de) | Destino propuesto | Evidencia |
|---|---|---|---|---|
| recepcion-01 | `spec/respuestas-fuera-de-la-spec` | Sí (issue pedido AA7: este #186) | Sumar ocurrencia; anotar resuelta por `f3c2518` (PR #214, en `dev`); cerrar el pedido cuando llegue a `main` | `00-recepcion.json:40-44` |
| redactor-spec-01 | `factory/spec-sin-archivos-carril-completo` | Alias de `factory/carril-cuenta-informes-fabrica` (`enviada`, misma causa `alcance.mjs:108`) | Solo ocurrencia | `01-redactor-spec.json:32-38` |
| revisor-ux-01 | `factory/carril-sin-archivos` | Alias de `factory/carril-cuenta-informes-fabrica` | Solo ocurrencia | `05-revisor-ux-vuelta1.json:25-30` |
| revisor-seguridad-02 | `factory/spec-sin-archivos-carril-completo` | Alias de `factory/carril-cuenta-informes-fabrica` | Solo ocurrencia | `05-revisor-seguridad-vuelta1.json:50-57` |
| auditor-ciego-01 | `factory/carril-sin-archivos` | Alias de `factory/carril-cuenta-informes-fabrica` | Solo ocurrencia (4 capturas en esta tarea) | `08-auditor-ciego.json:29-34` |
| redactor-spec-02 | `metodo/premisa-medida` | Sí (FA-48) | Cita | `01-redactor-spec.json:53-56` |
| constructor-01 · revisor-codigo-01 · aprobador-02 | `factory/premisa-ya-hecha` | Alias de `metodo/premisa-medida` | Cita ×3 | `03-constructor-vuelta1.json:23-28`, `05-revisor-codigo-vuelta1.json:24-29`, `06-aprobador-vuelta1.json:47-56` |
| probador-rojo-01 | `factory/tarea-sin-nada-que-construir` | Alias de `factory/premisa-ya-cumplida-en-integracion` (`enviada`) | Solo ocurrencia | `02-probador-rojo.json:21-26` |
| riesgo-01 | `factory/riesgo-tarea-sin-diff` | Alias de `factory/premisa-ya-cumplida-en-integracion` (alias `factory/riesgo-sobre-diff-real`) | Cita | `07-revisor-riesgo.json:26-31` |
| constructor-02 | `factory/candado-ruta-en-bash` | Alias de `comandos/candado-grep-carpeta` (FA-135, `enviada`) | Cita | `03-constructor-vuelta1.json:40-45` |
| revisor-seguridad-01 · aprobador-01 | `factory/candado-asteriscos-en-frase` / `comandos/candado-comodin-en-texto` | Alias de `factory/candado-regex-en-bash` (`enviada`: texto entre comillas leído como ruta) | Solo ocurrencia ×2; el caso de `candado.check.mjs` que propone el aprobador ya es de la fábrica | `05-revisor-seguridad-vuelta1.json:34-39`, `06-aprobador-vuelta1.json:25-34` |
| auditor-ciego-02 | `spec/grep-mas-lectura` | Alias de `factory/aprobador-verifica-cn-con-grep-de-la-spec` (alias `spec/criterios-por-comando`) | Cita | `08-auditor-ciego.json:46-50` |
| redactor-spec-03 | `spec/respuestas-sin-titulo` | Nueva (spec-factory §Respuestas, `SKILL.md:105-106`, solo reconoce la sección con título) | `captura`, alcance `factory`; sin causa ni prevención: no viaja todavía | `01-redactor-spec.json:69-72` |
| director-01 | `factory/issue-decision-con-etiqueta-fabrica` | Nueva (ligada a la de arriba) | Buzón de salida: trae síntoma, causa y prevención | `09-director.json:22-39` |
| director-cierre-01 | `factory/pr-tras-desbloqueo-suelta` | Alias de `director/pr-borrador-tras-desbloqueo` (3.ª tarea: #8, #86, #186) | Buzón de salida: esta es la primera captura con síntoma, causa y prevención (severidad media) | `09-director-cierre.json:22-39` |

## Capturas inválidas
- `aprendizajes/09-director-cierre.json:25`: `reglas_relacionadas: ["DF-108"]` no calza con el patrón del esquema (`RO|ADR|CI|RN|RF|D-`). Su ítem se lista arriba solo como aviso.

## `lecturas.no_encontrado`
- recepción (`00-recepcion.json:25`): confirmación de los 5 supuestos en la Spec; ya hallada en la línea 9. Sin cambio de índice.
- recepción (`00-recepcion.json:30`): «¿Qué número tienen las tandas B, C y E de la tanda A de escritura?» sin respuesta en `docs/brain/INDICE.md` ni `docs/embudo-escritura/README.md` ⇒ candidata a fila del índice y a pregunta de batería (`ambito` escritura).
- redactor-spec (`01-redactor-spec.json:21`): cómo escribir §4 de una tarea ya hecha; es de la fábrica (va con `factory/carril-cuenta-informes-fabrica`).

## Para revisar en el barrido (no viene de un ítem)
- Posible fuga de `metodo/premisa-medida`: la primera recepción bloqueó por una pregunta que `issue.md:32` ya respondía (`estado.json`, historial 2027-01-01T23:50).
- Posible fuga de FA-135 (`comandos/candado-grep-carpeta`): revisor-seguridad y aprobador nombraron la ruta de la Spec en Bash después de que el constructor ya había usado Grep.
