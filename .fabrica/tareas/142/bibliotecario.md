# Bibliotecario · tarea #142 (borrador para el barrido; no decide nada)

Evidencia = `captura:línea` en `aprendizajes/` (`01-57` = `01-redactor-spec-RF-57.json`; `prob2`, `cons1`, `cod1`, `seg2`, `apr1` = bloque). `es_fabrica: false`: lo de alcance fábrica o plataforma va al buzón.

| Ítem | Firma propuesta | ¿Existe? (o alias de) | Destino (escalera) | Evidencia |
|---|---|---|---|---|
| La purga a 90 días no cubre las `salidas` social (guardan el id de la cuenta) | `spec/retencion-en-cola-de-salida` | nueva · sigue abierta | issue pedido (test/purga o decisión); costo alto | cod1:19, apr1:22, 07-revisor-riesgo:46 |
| `src/lib/social.ts` decide DM reales y el script lo deja en riesgo bajo | `factory/riesgo-lib-que-encola-salidas` | nueva · cercana a `factory/riesgo-cuerpo-del-lead` | issue `aprendizaje-a-codigo` (`riesgo.reglas_proyecto`) | 07-revisor-riesgo:25 |
| Un hallazgo que pasa a otro bloque de la tanda se pierde | `factory/arrastre-entre-bloques-de-tanda` | nueva · cercana a `tanda/choque-entre-specs-hermanas` | buzón | cod2:21, apr1:40, 07-revisor-riesgo:46 |
| El DM tras un comentario puede exigir `recipient.comment_id` | `api/meta-respuesta-privada` | nueva | bitácora + verificar al activar; RO si falla | 01-59:106, 05-revisor-ux-bloque4:21 |
| El id del video de Facebook puede no ser el `post_id` del comentario | `api/meta-id-video-distinto-de-post` | nueva | bitácora (dato sin medir) | cod4:24 |
| Sondeo largo en nodo Code de n8n | `make/n8n-code-tiempo-maximo` | nueva (alias `n8n/tiempo-maximo-nodo-code`) | bitácora + paso de activación | cod3:25 |
| Pasada larga: la firma vence a los 180 s | `api/firma-reloj-pasada-larga` | nueva (alias `n8n/firma-reloj-por-peticion`) | bitácora | cons3:54 |
| `iapro.cl` ya responde; skill `reglas-proyecto` y TBD-03 dicen Railway | `brain/dominio-iapro-cl` (alias `spec/dominio-iapro-cl`, `spec/skill-atrasada-frente-a-respuesta`) | alias de `spec/skills-atrasadas` (RO-01) | skill, carril reglas `[.claude]` | 01-INT-1:101, 01-57:34, 01-59:59, seg2:50 |
| Palabra clave, DM espontáneo, aviso LinkedIn, asunto, base legal, columna enlace, texto legal, quién hace `meta-social.ts` | `spec/decisiones-tanda-e-escritura` (alias `spec/rf59-*`) | nueva, como las de tandas B a D | issue `decision-de-producto`, solo lo que siga abierto | 01-INT-1:36, 01-57:51, 01-58:54,72, 01-59:41,75,91,122, 01-60:39,59, 01-23:88 |
| La purga la dispara `embudo-salidas` y la Spec no lo dice | `spec/purga-interacciones-disparo` | alias de `spec/respuestas-fuera-de-la-spec` | ocurrencia | 01-23:40 |
| Marcar la Spec en la integración: ruta fija del candado | `spec/candado-integracion` (y `spec/marcar-construido-bajo-candado`) | alias de `factory/spec-en-ruta-fija-del-candado` | ocurrencia (ya enviada) | 00-recepcion:38, 01-INT-1:53 |
| El issue dice que `graph.facebook.com` puede ir en `meta-social.ts`; la guardia C9 lo prohíbe | `spec/adaptador-redes-sin-host-meta` (alias `spec/meta-social-guardia`) | nueva | bitácora | 01-58:31, 01-INT-1:84 |
| Premisas sin medir (documento parcial, ya corregido, contradicción inexistente) | `spec/premisa-ya-hecha`, `spec/premisa-recepcion-purga`, `metodo/premisa-documento-parcial` | alias de `metodo/premisa-medida` (FA-48) | ocurrencia; fuga a confirmar | 01-57:67, 01-23:56, prob4:20 |
| Prueba que exige una sola migración en el diff de la rama | `tests/diff-de-migraciones` (alias `tests/diff-de-rama-en-tanda`) | alias de `tanda/test-de-bloque-cerrado-niega-escritura-nueva` | ocurrencia | prob2:18, cod2:36 |
| Spec sin nombres exportados | `specs/firmas-exportadas-sin-nombrar` | alias de `tests/firma-no-fijada-por-la-spec` | ocurrencia | prob3:19 |
| Probar módulos que aún no existen (alias de vitest, import dinámico) | `tests/ensayo-con-alias`, `tests/modulo-por-crear-import-dinamico` | alias de `tests/rojo-por-modulo-inexistente` | ocurrencia / bitácora | prob4:38, prob5:18 |
| Ensayos fuera del repo y bloques que nacen en verde | `tests/ensayo-sin-enlace-node-modules`, `tests/integracion-sin-rojo-ensayo-en-copia` | alias de `tests/integracion-nace-verde` | ocurrencia | prob5:35, prob6:19 |
| Sembrar el doble de Supabase desde la migración | `tests/integracion-siembra-desde-migracion` | alias de `tests/modelo-supabase-en-memoria-copiado-por-tanda` | bitácora | 01-INT-1:69 |
| Orden de escrituras, encolar antes de marcar, rastro irreversible | `spec/orden-escrituras-salidas`, `api/webhook-orden-de-escrituras`, `api/encolar-antes-de-marcar`, `api/rastro-irreversible` | alias de RO-06 y RO-04 | cita (`regla_aplicada`) | 01-58:88, cod4:40, cons3:24,39 |
| Migración nueva con su fila pendiente | `spec/migracion-fila-pendiente` | alias de `migraciones/ro-02` | cita | cons2:21 |
| `git diff origin/dev...HEAD` no ve lo sin commitear | `metodo/criterio-diff-sin-commit` | alias de `factory/criterio-diff-tras-commit` | ocurrencia (bitácora :226) | cons1:19 |
| Nodo nuevo de n8n va después (la prueba toma el primero) | `tests/n8n-primer-nodo` | nueva | bitácora | 01-23:72 |
| SQL normalizado; JSON del workflow; `grep -F -e`; log del gate fuera de la tarea | `tests/sql-normalizado-parentesis`, `tests/copia-identica-workflow`, `comandos/grep-patron-con-guion`, `comandos/log-fuera-de-tarea` | 2.ª: alias de `n8n/jscode-escapado-sin-terminal`; 4.ª: de `comandos/temporal-fuera-de-tarea`; resto nuevas | bitácora | cons2:36, cons3:70, 01-60:97, 04-probador-gate-bloque4:19 |
| Purga sin `security definer` deja `delete` abierto a `service_role` | `secretos/grant-delete-por-funcion-sin-definer` | nueva | bitácora | seg2:30 |
| Integración: afirmar logs limpios, stub de `fetch` a tiempo, no repetir hallazgos | `tests/logs-sin-secretos-integracion`, `tests/fetch-stub-en-tiempo-de-llamada`, `factory/revision-integracion-sin-repetir` | alias de `tests/integracion-sin-red` y `revision/bloque-integracion-diff-acotado` | cita / bitácora | seg6:44,67,88 |
| Decisiones sin lección nueva (reparto de migración, R7 en la política, barrido de migración) | `spec/tanda-reparto-migracion`, `spec/r7-palabra-clave-en-politica`, `secretos/diff-migracion-sin-codigo` | nuevas | ninguno | 01-57:84, 01-60:78, seg2:72 |

**Capturas inválidas** (no cumplen el esquema; se saltan arriba): por `resumen` > 200: `05-revisor-seguridad` bloques 1, 3, 4 y 5; `06-aprobador` bloques 2 (además `evidencia.seccion`) a 6; `08-auditor-ciego`. Por `reglas_relacionadas` fuera de patrón: `03-constructor` bloques 4, 5 y 6 (el 5 también `resumen`) y `09-director`. Sin `issue`: `04-probador-gate-bloque5`.
Traen señales que el barrido no debería perder: `api/confirmacion-sin-reintento-duplica` (media; publicar dos veces), `api/webhook-cuerpo-sin-tope`, `api/rpc-destructiva-con-timeout-corto`, `brain/workflow-salidas-con-purga-diaria` (skill `plataforma-automatizacion` atrasada), `comandos/grep-secretos-bloqueado-por-guardia`, `estado/pedido-en-integracion-de-tanda` (alias de `tanda/pedido-en-integracion`).

**`lecturas.no_encontrado`** (capturas válidas):
- Índice sin fila para respuesta de Meta, publicaciones y `embudo-publicaciones` (00-recepcion). `docs/brain/pruebas/` no existe: no hay batería a la que sumar preguntas.
- Sin respuesta en ninguna fuente: id de `/me/videos` frente a `post_id` (01-INT-1, cod4); asunto del correo de LinkedIn (01-58); `utm_content` del DM espontáneo y canal del comentario de LinkedIn (01-59); base legal de comentarios (01-60); tiempo máximo de un nodo Code en n8n (cod3).
- Halladas fuera de su sitio: `utm_medium` del DM (01-57, `docs/contenido/perfil-instagram.md`); texto legal de Meta (01-60, lo redacta la spec); quién llama a `interacciones_purgar()` (01-23, `issue.md` R2).
