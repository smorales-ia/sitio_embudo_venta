# Bibliotecario · tarea #174 (borrador para el barrido, no es una decisión)

Capturas: `00` recepcion · `01` redactor-spec · `02` probador-rojo · `03` constructor-vuelta1 · `09` director. La tarea está bloqueada en construcción.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| constructor-01 | `factory/archivo-nuevo-en-carpeta-de-fabrica` | nueva | buzón de salida (trae síntoma, causa y prevención); nunca tocar `redactor-spec.md` en la copia | 03:28-49 |
| director-01 | `spec/ruta-en-carpeta-de-la-fabrica` | alias de la anterior (mismo hecho) | misma lección, sin ocurrencia aparte | 09:16-29 |
| constructor-02 | `factory/manifiesto-mismo-pr` | nueva; cita de FA-150 | registro (cita) | 03:50-63 |
| constructor-03 | `metodo/linea-base-en-worktree` | nueva; cita de FA-04 | registro (cita) | 03:64-77 |
| constructor-04 | `brain/spec-mapa-autonomo` | nueva | ninguno (decisión inferida) | 03:78-92 |
| redactor-spec-03 | `factory/pedido-con-workflow-bajo-candado` | nueva (no es `factory/spec-en-ruta-fija-del-candado`) | bitácora; sin síntoma, causa ni prevención, todavía no viaja al buzón | 01:65-80 |
| redactor-spec-05 | `tests/scripts-brain-fuera-del-gate` | proponer alias de `tests/componente-sin-prueba-vitest` (misma causa: vitest solo `src/**/*.test.ts`) | sería 2.ª tarea: propuesta RO en `docs/brain/reglas/tests.md`; el check pedido toca gate o fábrica (no en la copia) | 01:97-111 |
| redactor-spec-01 | `spec/mapa-sin-estado-construido` | proponer alias de `spec/estado-rf-al-construir` | bitácora; no hay dato falso que corregir en el mapa | 01:34-50 |
| redactor-spec-02 | `spec/estado-tras-revert` | nueva | decisión de producto (issue pedido); no bloquea (supuesto S2, pendiente P2 de `01-spec.md:176,189`) | 01:51-64 |
| redactor-spec-04 | `brain/sha-mapa-lf` | nueva | cambiar `reglas/comandos.md:7-15` solo cuando #174 esté en `dev`; hoy sigue siendo cierto | 01:81-96 |
| probador-rojo-01 | `tests/script-mjs-import-dinamico` | proponer alias de `tests/rojo-por-modulo-inexistente` | captura (plataforma:vitest sin síntoma, causa ni prevención) | 02:18-35 |
| recepcion-01 | `factory/interfaz-transversal-vs-app` | nueva | captura; arreglo posible del lado del proyecto en `reglas-proyecto` (línea 67), así que su alcance `factory` es dudoso | 00:39-54 |

## Capturas inválidas
- Ninguna según `validarCaptura` (la que usa el barrido): las 5 salen sin errores.
- Aviso: `09-director.json` no cumple el esquema JSON estricto: `reglas_relacionadas: ["DF-028"]` (09:22) no calza con el patrón (no admite `DF-`). No se salta.
- `00` recepcion-01 cita `referencia.md` línea 1; el texto «transversal» que se contradice está en `.claude/agents/recepcion.md:38`.

## `lecturas.no_encontrado`
- 00 · Interfaz de una tarea solo de fábrica, brain y CI: `recepcion.md:38` contra `reglas-proyecto` línea 67. Corrección + pregunta de batería (ámbito fábrica).
- 00 · Fila de RF sin columna Estado en el mapa: el mapa no guarda pendiente/construido; el estado vive en la Spec (nota de cabecera, línea 21). Candidata de índice y batería.
- 00 · Si la decisión del issue #51 está cerrada: sí (Spec, línea 21; decisión del 30-dic-2026). `docs/brain/INDICE.md:9` todavía dice que «espera la decisión»: dato viejo, corregir por el carril reglas `[índice]` y sumar pregunta de batería.
- 01 · Cómo saber si un criterio está cumplido en `main`: no está escrito; quedó como supuesto S1 de la spec. Esperar a que #174 se construya.
- 01 · Dónde corren las pruebas `scripts/brain/*.test.mjs`: en ningún paso del gate (mismo ítem redactor-spec-05).
- 03 · Si una copia puede cambiar `scripts/brain/` sin romper el gate: no (mismo ítem constructor-01).
