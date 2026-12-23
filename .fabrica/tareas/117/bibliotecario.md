# Bibliotecario · tarea 117 (borrador para el barrido, no decide)

Copia (`es_fabrica: false`): lo de alcance `factory` o `plataforma:*` va al buzón, sin propuesta. 11 capturas válidas, 24 ítems.

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| redactor-spec-01 | brain/hubspot-alcances-token | nueva (grep `deals`/`crm.objects`: solo `docs/guias/tus-pasos.md:23`) | costo alto (producción: 502) ⇒ regla RO + corrección [.claude] en plataforma-datos §Token y ambientes y en tus-pasos.md:23; paso de Sergio (sumar alcances de negocios) | 01-redactor-spec.json `docs/guias/tus-pasos.md:23`, `src/lib/crm-etapas.ts:149` |
| redactor-spec-04, probador-rojo-01, revisor-seguridad-02, auditor-ciego-03 | brain/skill-stack-app-vitest-include (alias: brain/vitest-include, tests/vitest-include-desactualizado, spec/skill-vitest-include) | nueva | dato de skill: [.claude] en stack-app:72 («solo esa carpeta» → include real `src/**/*.test.ts`); 4 citas, 1 tarea | `vitest.config.mts:10`; 01-spec.md:216 (S4) |
| redactor-spec-03, revisor-seguridad-03 | api/n8n-catch-traga-error (alias make/n8n-nodo-lanza-en-vez-de-tragar-error) | nueva | `plataforma:n8n` con síntoma, causa y prevención ⇒ buzón de salida (`enviada`); local ya lo verifica `src/lib/crm-etapas-n8n.test.ts:128` (C8) | `n8n/workflows/pruebas/embudo-crm-etapas.json:26`; `n8n/codigo/crm-etapas.mjs:35` |
| redactor-spec-02 | api/log-fallo-sin-motivo | nueva | bitácora (1 tarea, media); ya lo verifica `src/lib/crm-etapas.test.ts` C4 | `.fabrica/tareas/escritura-c/01-spec-RF-52.md:156`; `src/lib/salidas.ts:301` |
| redactor-spec-05 | spec/crm-etapas-motivo-log | nueva | va dentro de la entrada de bitácora de api/log-fallo-sin-motivo (C13 de escritura-c reemplazado) | `src/lib/crm-etapas.test.ts:299` |
| revisor-seguridad-01, auditor-ciego-01, aprobador-02 | secretos/log-copia-mensaje-de-error-externo (alias secretos/motivo-de-error-en-log, tests/log-copia-mensaje-de-adaptador) | nueva (pariente de secretos/logs-sin-datos-personales) | issue pedido `aprendizaje-a-codigo`: prueba en `src/lib/proveedores/hubspot-crm.test.ts` (500/403 con email y marcador en el cuerpo ⇒ el `message` no los trae) | `src/lib/crm-etapas.ts:96`; `src/lib/proveedores/hubspot-crm.ts:135`; `05-rev-seguridad.json:8` |
| recepcion-01 | brain/puntero-workflow-crm ≈ alias de brain/nombre-del-bloque-puro-de-n8n | existe (captura, propuesta [.claude] sin entrar) | suma ocurrencia; [índice] fila de `n8n/workflows/pruebas` y `n8n/codigo` + skill: tabla «Los workflows de hoy» aún da embudo-crm-etapas por pendiente (SKILL.md:84) | 00-recepcion.json; `docs/brain/INDICE.md` |
| probador-gate-01, director-01, auditor-ciego-02 | alias de tests/test-hooks-duracion (gate/test-hooks-cuelgue, gate/test-hooks-lento-no-colgado; comandos/test-hooks-lento ya era alias) | existe, `enviada` | suma ocurrencia (no se reenvía); dos esperas de gate de esta tarea salieron de ahí | historial estado.json 17:49; `timeout 540 pnpm run test:hooks` (director) |
| aprobador-01 | alias de git/gate-sha-contra-head | existe, `enviada` | suma ocurrencia (cita) | `git diff --stat 5281872..HEAD` |
| revisor-riesgo-01 | alias de factory/reglas-riesgo-no-bajan | existe | suma ocurrencia (cita) | `node scripts/fabrica/riesgo.mjs origin/dev HEAD` |
| revisor-riesgo-02 | factory/motivo-riesgo-n8n-importar (pariente de factory/riesgo-workflow-n8n, `enviada`) | nueva | el texto está en `factory.config.json:210` (`riesgo.reglas_proyecto`, del proyecto, fuera del manifiesto) ⇒ carril reglas [.claude]/config, riesgo alto, botón de Sergio; sin causa+prevención completas para el buzón | `factory.config.json:210`; issue.md:32 |
| constructor-01 | alias de comandos/escribir-con-write-edit (FA-135) | existe | suma ocurrencia (cita, sin fuga) | candado.mjs bloqueó `node -e` con `//` |
| constructor-02 | alias de n8n/guardia-campos-negocio-en-comentarios | existe | suma ocurrencia (cita RN-15) | `pnpm exec vitest run src/lib/n8n-sin-negocio.test.ts` |
| constructor-03 | api/n8n-helper-con-this | nueva | `plataforma:n8n`, sin causa ni prevención ⇒ captura, no viaja todavía | `n8n/workflows/pruebas/embudo-crm-etapas.json` |
| probador-rojo-02 | tests/export-nuevo-de-mjs-typecheck ≈ alias de tests/typecheck-rojo-esperado | existe | suma ocurrencia; sigue sin síntoma/causa/prevención ⇒ no viaja | `pnpm typecheck` TS2305 en crm-etapas-n8n.test.ts(5,18) |
| revisor-codigo-01 | metodo/comentario-desactualizado-al-ampliar-log | nueva | captura (baja, sin destino) | `src/lib/crm-etapas.ts:98` |

**Capturas inválidas:** ninguna (las 11 se parsean; `capturas.mjs` no se corrió: el guardia lo bloquea en este modo).

**lecturas.no_encontrado** (⇒ corrección de índice/tema + pregunta para `docs/brain/pruebas/bateria-ciega.json`):
1. recepción · prueba de copia de embudo-crm-etapas → `src/lib/crm-etapas-n8n.test.ts` (falta en skill §Los workflows de hoy).
2. recepción · bloque puro de embudo-crm-etapas → `n8n/codigo/crm-etapas.mjs` (mismo arreglo; ver brain/nombre-del-bloque-puro-de-n8n).
3. recepción · ADR de la pasada de etapas → no existe en `docs/brain/decisiones/`; solo Spec RF-52 (candidata a fila de índice, no ADR).
4. redactor-spec · alcances de `HUBSPOT_TOKEN` para negocios (RF-51/52) → no está en el brain (ver brain/hubspot-alcances-token).
5. revisor-seguridad · formato del Error de `this.helpers.httpRequest` de n8n → no está en el brain (plataforma:n8n, al buzón si se mide).
