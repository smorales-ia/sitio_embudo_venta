# Bibliotecario · modo tarea · issue #4 (borrador para el barrido, no una decisión)

Registro: `.fabrica/aprendizajes/registro.json` no existe en este repo, así que ninguna firma «existe» todavía; todas son nuevas. Capturas leídas: 10, todas válidas. Grep en `docs/brain/`, `.claude/skills/`: solo lectura rápida; la RO de comandos (`docs/brain/reglas/comandos.md`) existe pero no se contrastó a fondo.

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01 puntero_roto (INDICE sin dueño del repo ni cuenta de Railway) | brain/indice | no | corrección del índice (carril reglas) | 00-recepcion.json:items[0] (docs/brain/INDICE.md:3) |
| constructor-01 regla_aplicada FA-125 | factory/leer-antes-de-editar | no | captura (cuenta como cita) | 03-constructor-vuelta1.json:items[0] |
| constructor-02 regla_aplicada FA-135 | comandos/escribir-con-write-edit | no | captura (cita) | 03-constructor-vuelta1.json:items[1] |
| revisor-codigo-01 regla_aplicada | factory/revision-docs-diff-contra-spec | no | captura (cita) | 05-revisor-codigo-vuelta1.json:items[0] |
| revisor-seguridad-01 lección (grep de secretos acierta por prosa) | secretos/grep-prosa-falso-positivo | no | bitácora (1 tarea, costo bajo); alcance factory: buzón/entrada de fábrica si el proyecto es copia | 05-revisor-seguridad-vuelta1.json:items[0] |
| revisor-seguridad-02 regla_aplicada (nombre de cuenta es público) | secretos/nombre-de-cuenta-publico | no | captura (cita) | 05-revisor-seguridad-vuelta1.json:items[1] |
| aprobador-01 regla_aplicada FA-111 | factory/aprobador-verifica-cn-con-grep-de-la-spec | no | captura (cita) | 06-aprobador-vuelta1.json:items[0] |
| revisor-riesgo-01 regla_aplicada | factory/riesgo-docs-sin-subida | no | captura (cita) | 07-revisor-riesgo.json:items[0] |
| revisor-riesgo-02 puntero_roto (no hay CLAUDE.md raíz) | brain/claude-md-ausente | no; **alias probable de** contexto/claude-md-raiz-ausente | ver abajo | 07-revisor-riesgo.json:items[1] |
| director-02 lección (CLAUDE.md raíz ausente) | contexto/claude-md-raiz-ausente | no | misma lección que arriba: 5 agentes la anotaron en esta tarea. Propongo una sola firma y un solo destino: bitácora, o decisión de `<responsable>` de crear un CLAUDE.md raíz (carril reglas). Alcance proyecto | 09-director.json:items[1]; no_encontrado en 00, 01, 03, 04, 05-seg, 07 |
| auditor-ciego-01 lección (test:hooks ~19 min, tope de 10 min de Bash) | tests/test-hooks-duracion | no | skill/doc de fábrica (`referencia.md`); alcance factory, candidata_fabrica: va al buzón o entrada de fábrica, no se edita aquí si es una copia | 08-auditor-ciego.json:items[0]; .github/workflows/gate.yml:59 |
| director-01 lección (gate y auditoría ~35-40 min por test:hooks) | gate/test-hooks-lento-carril-sin-codigo | no; **posible alias de** tests/test-hooks-duracion (misma causa) | fundir con la anterior; relacionada con DF-023 | 09-director.json:items[0] |
| auditor-ciego-02 regla_aplicada | factory/carril-sin-codigo | no | captura (cita) | 08-auditor-ciego.json:items[1] |
| auditor-ciego-03 regla_aplicada | spec/alcance-cubre-intocable | no | captura (cita) | 08-auditor-ciego.json:items[2] |

## Capturas inválidas
Ninguna.

## lecturas.no_encontrado (corrección del índice o del tema + pregunta candidata para la batería)
- 00-recepcion: «¿Cómo se llama la cuenta de Railway donde corren los proyectos de la fábrica?» (no hallada). Corrección del índice + pregunta candidata para `docs/brain/pruebas/bateria-ciega.json` (ámbito proyecto).
- CLAUDE.md raíz: 01-redactor-spec, 03-constructor, 04-probador-gate, 05-revisor-seguridad, 07-revisor-riesgo y 09-director lo buscaron y no existe. El prompt de los agentes manda leerlo; el repo tiene `AGENTS.md`.
- 08-auditor-ciego: duración de test:hooks; hallada en `.github/workflows/gate.yml:59`, falta en `referencia.md`.

## Notas
- 5 tipo `regla_aplicada` cuentan como cita, no como fuga (ninguna `fuga: true`).
- Ningún dato de cliente ni secreto en las capturas; el grep de «secreto» fue solo prosa.
