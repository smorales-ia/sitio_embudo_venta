# Bibliotecario · tarea #8 (borrador para el barrido, no decide)

Copia (`proyecto.es_fabrica: false`), sin `rutas.fuente`; `.fabrica/aprendizajes/registro.json` no existe: toda firma es nueva. Tarea bloqueada en aprobación (PR #14 sin mezclar en dev); números de costo: `recolectar-senales.mjs tarea 8` en el barrido.

| ítem | firma | ¿existe? (alias) | destino propuesto | evidencia |
|---|---|---|---|---|
| aprobador-01 | factory/dependencia-sin-mezclar-en-integracion | nueva; alias: constructor-03 `factory/ce1-commit-heredado`, revisor-01 `git/rama-arrastra-commit-ajeno`, revisor-seguridad-02 `git/diff-arrastra-pr-ajeno`, director-03 (inválida). Toca DF-108 | factory → buzón de salida (trae síntoma, causa y prevención), firma `enviada`; bitácora de la tarea. Sin propuesta local | 06-aprobador-vuelta1.json:29-43; 03-constructor-vuelta1.json:57-58; 05-revisor-seguridad-vuelta1.json:56-65 |
| redactor-spec-01 | spec/llamadas-hubspot-por-lead | nueva; alias: revisor-seguridad-03 `spec/hubspot-llamadas-por-lead` | carril reglas `[.claude]`: skill plataforma-datos «se llama 3 veces» → «hasta 4 (contacto, preguntas, celular, agendado)», cuando el PR #14 (Spec) entre a dev. Grep verificable | 01-redactor-spec.json:46-49 → plataforma-datos/SKILL.md:18, Spec v0_2_0:66 |
| redactor-spec-02 | spec/estado-rf-al-construir | nueva; reglas-proyecto §La Spec solo cubre TBD | Duda para Sergio / issue pedido `decision-de-producto`: «¿Quién pasa una RF a construido en la Spec al cerrar la tarea?» | 01-redactor-spec.json:68-70 |
| recepcion-01 | spec/version-en-rama | nueva; cercano a director-01 (inválida) | índice (carril reglas `[índice]`): la cabecera de spec-mapa dice en qué rama está vigente la Spec | 00-recepcion.json:45 → issue.md:32 |
| revisor-seguridad-04 | brain/puntero-claude-md-inexistente | nueva; alias: director-02 `brain/claude-md-ausente` (alcance proyecto) | factory: buzón no todavía (falta `causa_raiz`); proyecto: Duda para Sergio sobre crear `CLAUDE.md` raíz (carril reglas) | 05-revisor-seguridad-vuelta1.json:92-99; 09-director.json:52-54 |
| redactor-spec-03 | metodo/premisa-archivos-probables | alias de FA-48 (.fabrica/brain/reglas.md:48) | cuenta como cita de FA-48; no viaja | 01-redactor-spec.json:83-86 |
| constructor-02 | metodo/premisa-medida | alias de FA-48 | cita de FA-48 | 03-constructor-vuelta1.json:42-43 |
| constructor-01 | metodo/reutilizar-antes-de-crear | alias de FA-125 (reglas.md:63) | cita de FA-125 | 03-constructor-vuelta1.json:27-29 |
| revisor-ui-01 | ui/reutilizar-piezas-funnel | alias de FA-125 + stack-app §Dónde vive | cita | 05-revisor-ui-vuelta1.json:24-25 |
| revisor-seguridad-01 | secretos/hubspot-solo-servidor | nueva; ya lo dice plataforma-datos §Token | cita de la skill; grep propuesto ⇒ candidato `aprendizaje-a-codigo` si se repite | 05-revisor-seguridad-vuelta1.json:41-48 |
| probador-01 | tests/criterio-ya-cumplido | nueva | captura (baja, no se repite) | 02-probador-rojo.json:24-27 |
| revisor-02 | metodo/comentario-desactualizado | nueva | captura (baja) | 05-revisor-codigo-vuelta1.json:40-41 → landing.ts:47 |

## Capturas inválidas (se saltan; sus ítems solo de referencia)
- `05-revisor-ux-vuelta1.json`: faltan `modelo`, `fecha`, `paso` y `lecturas` (sin ítems).
- `09-director.json`: `no_encontrado[0].donde_busco` es texto (pide lista); `resumen` de director-01 (252) y director-03 (333) pasan de 200.

## lecturas.no_encontrado
- 00-recepcion · «En qué rama está la Spec 0.2.0 y si llegó a dev» (INDICE.md, puesta-en-marcha.md) → índice + pregunta de batería (`ambito: spec`).
- 00-recepcion · «Dónde está el CLAUDE.md del proyecto» → no existe en la raíz; mismo tema que revisor-seguridad-04.
- 01-redactor-spec · «Quién pasa el Estado de una RF a construido» → redactor-spec-02 + pregunta de batería (`ambito: spec`).
- 05-revisor-seguridad · «Reglas de la capa de servidor en docs/brain/reglas/» → está en stack-app §Pantalla y servidor: índice (INDICE.md apunta ahí) + pregunta de batería (`ambito: stack-app`).
- 06-aprobador · «Qué hace el aprobador si CE1 falla por un PR ajeno sin mezclar» → regla de la fábrica: va con aprobador-01 al buzón.
- 09-director (inválida) · CLAUDE.md raíz: igual que arriba.

## Notas para el barrido
- `src/lib/lead.ts:81` también dice «Se llama 3 veces» (comentario de código): no lo toca el bibliotecario; la tarea o una siguiente.
- Las propuestas de skill de plataforma-datos esperan a que el PR #14 entre a dev (si no, la skill contradiría la Spec de dev).
