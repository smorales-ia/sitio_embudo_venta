# Contexto · tarea 162 (solo punteros)

## Brain e índice
- `docs/brain/INDICE.md`: fila «Réplica autónoma del embudo (Spec §7)» → `docs/replica-autonoma/README.md`. No hay fila con la ruta `replica/` (ver aprendizaje).
- `docs/brain/INDICE.md`: fila «Chequeo de salud `GET /api/salud`» → `src/app/api/salud/route.ts` (base de B-03).
- `docs/brain/reglas/`: ninguna RO cubre `replica/` (buscado con Grep `RO-` en `docs/brain/reglas/*.md` por tema replica: sin coincidencias). RO aplicables por tema: `docs/brain/reglas/comandos.md` (comandos antes de proponer uno), `docs/brain/reglas/tests.md` (textos con prueba «tal cual», no aplica aquí).
- Decisiones: no hay ADR de la réplica en `docs/brain/decisiones/`; el diseño vive en `docs/replica-autonoma/01-diseno-construccion.md`.
- `CLAUDE.md` raíz (cargado por el pedido). No hay `CLAUDE.md` de carpeta en `replica/`.

## Diseño de la réplica (punteros)
- `docs/replica-autonoma/01-diseno-construccion.md` §0 (decisiones D1…D4), §2 (dónde vive cada pieza), §4.1 (`ambientes.json`), §4.3 (secretos), §5.2 (estados del lead), §11.1 (barreras B-01 a B-10), §13 (cómo se prueba).
- `docs/replica-autonoma/02-plan-construccion-tandas.md` §4 Tanda B (líneas 108–119).

## Spec (por el mapa `docs/brain/spec-mapa.md`)
- RF-67 línea 440 · RF-68 línea 441 · RF-69 línea 442 · RF-73 línea 446 · RF-74 línea 447 (§7.5) · RF-82 línea 465 (§7.9).
- §7.2 Runner: línea 436, 13 líneas. §7.4: línea 461, 7 líneas. §7.9 (RN-28 en línea 507): línea 503, 16 líneas.
- RNF-06 y RNF-10: §4, línea 248 (RNF-10 en la misma tabla).

## Código (existe / a crear)
- Existe: `src/lib/firma.ts`, `src/lib/lead.ts`, `src/lib/ofertas/escritura.ts`, `src/lib/proveedores/espejo.ts`, `src/app/api/salud/route.ts`.
- A crear: carpeta `replica/` y su `package.json`, `Dockerfile`, `runner.mjs`, pruebas `replica/*.test.mjs`, `replica/casos/diagnostico-califica-agenda/kit/`, `replica/casos/vigente.json`, `replica/ambientes.json`.
- Tocar: `factory.config.json` (gate.completo, riesgo.reglas_proyecto) y `package.json` raíz (script `replica:check`).

## Gate
- `factory.config.json` → `gate.completo`: `typecheck`, `lint`, `test`, `test:hooks`, `brain:check`, `spec:check`, `build`. El paso `replica:check` se agrega aquí.
