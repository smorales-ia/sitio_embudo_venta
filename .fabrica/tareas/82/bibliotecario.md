# Bibliotecario · tarea #82 (borrador para el barrido, no decisión · copia: `es_fabrica` false)

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia |
|---|---|---|---|---|
| redactor-spec-01 | spec/oferta-diagnostico-explicita | alias de `spec/respuestas-fuera-de-la-spec` (issue pedido; ya trae el alias `spec/oferta-mas-reciente-sin-oferta-en-empezar`) | ocurrencia; su supuesto 1 ya lo decidió Sergio y lo aplicó el PR #93: anotarlo en la firma | 01-redactor-spec.json:39 |
| redactor-spec-02 | factory/respuestas-issue-sin-refrescar | nueva (cerca de `spec/respuestas-tras-construir`, otra causa) | captura; sin `prevencion` ⇒ no viaja al buzón todavía | 01-redactor-spec.json:58 |
| redactor-spec-03 | factory/criterios-sin-archivos-ciegos | nueva · regla aplicada (FA-137) | cita, sin texto | 01-redactor-spec.json:73 |
| probador-rojo-01 | tests/guardas-verdes-en-rojo | nueva | captura (1 ocurrencia, costo bajo) | 02-probador-rojo.json:22 |
| constructor-01 | factory/spec-en-ruta-fija-del-candado | nueva (ningún texto de `.claude/` ni RO cruza §4 con FIJAS) | buzón de salida (factory, trae síntoma/causa/prevención) ⇒ `enviada`; costo: bloqueó la tarea 3 días | 03-constructor-vuelta1.json:30 |
| director-01 | spec/archivos-bajo-candado-en-paragrafo-4 | alias de `factory/spec-en-ruta-fija-del-candado` | ocurrencia | 09-director.json:22 |
| constructor-04 | factory/criterio-mide-diff-de-rama-tras-desbloqueo-en-base | nueva; raíz común con la anterior, efecto distinto | buzón de salida (factory) ⇒ `enviada` | 03-constructor-vuelta1.json:80 |
| aprobador-01 | spec/criterio-en-ruta-del-candado | alias de `factory/criterio-mide-diff-de-rama-tras-desbloqueo-en-base` | ocurrencia | 06-aprobador-vuelta1.json:29 |
| auditor-ciego-01 | spec/criterio-sobre-archivo-que-el-candado-niega | alias de la misma | ocurrencia (3 agentes, 1 tarea) | 08-auditor-ciego.json:36 |
| constructor-02 | metodo/buscar-lectores-antes-de-cambiar | nueva · regla aplicada (FA-125/FA-51) | cita | 03-constructor-vuelta1.json:48 |
| constructor-03 | factory/candado-no-se-rodea | nueva · regla aplicada | cita | 03-constructor-vuelta1.json:62 |
| constructor-05 | metodo/reverificar-al-retomar | nueva · regla aplicada | cita | 03-constructor-vuelta1.json:98 |
| probador-gate-01 | gate/test-hooks-lento-timeout | alias de `tests/test-hooks-duracion` (`enviada` 2026-12-07) | solo suma ocurrencia, no se reenvía | 04-probador-gate-vuelta1.json:23 |
| auditor-ciego-02 | entorno/test-hooks-excede-tope-bash | alias de `tests/test-hooks-duracion` | ocurrencia | 08-auditor-ciego.json:59 |
| director-02 | gate/test-hooks-lento-en-nube | alias de `tests/test-hooks-duracion` | ocurrencia (costó 1916 s + 2510 s) | 09-director.json:36 |
| revisor-seguridad-01 | api/valor-cliente-validado-servidor | nueva · regla aplicada (lo cubre lead.test.ts C4) | cita | 05-revisor-seguridad-vuelta1.json:32 |
| revisor-seguridad-02 | ui/lib-compartida-sin-cliente-servidor | nueva | captura; la guarda C11 ya existe, ampliarla a `embudo.ts` y `calendly.ts` es candidata a `aprendizaje-a-codigo` si se repite | 05-revisor-seguridad-vuelta1.json:49 |
| revisor-riesgo-01 | factory/riesgo-cuerpo-del-lead | alias de `factory/riesgo-escritura-supabase` (proyecto, issue pedido) | ocurrencia; el issue #80 no sumó `src/lib/embudo.ts` ni `src/lib/ofertas/**`: si su pedido ya está `en-main`, el barrido ve si hace falta otra clave | 07-revisor-riesgo.json:31 |
| auditor-ciego-03 | tests/rest-con-alias-sin-usar | nueva · `plataforma:eslint` | buzón de salida (trae causa y prevención; sin `sintoma` explícito: el barrido decide si espera) | 08-auditor-ciego.json:77 |

Ninguna fuga: las reglas citadas se aplicaron y ninguna firma con `destino_actual` volvió a fallar.
Copia de la fábrica: nada de lo `factory` se propone como RO, skill ni cambio a un archivo del manifiesto; va al buzón.

**Capturas inválidas:** ninguna (11 archivos versión 3; 05-revisor-codigo-vuelta1.json trae `lecturas` sin `no_encontrado` y `items` vacío).

**lecturas.no_encontrado:**
- 00-recepcion.json:21 · «¿dónde se define flujoDiagnostico?» → `src/lib/embudo.ts`; `docs/brain/INDICE.md` no nombra `embudo.ts` ⇒ corrección del índice + pregunta para la batería ciega (ámbito app).
- 01-redactor-spec.json:23 · respuesta de Sergio a RF-46 · P1 solo en el issue #82; `.fabrica/tareas/74/issue.md:18` trae «Respuestas» vacía (ver redactor-spec-02).
- 08-auditor-ciego.json:19 · cómo medir un criterio cuando la Spec entra por dev (DF-108) → respondido leyendo DF-108; va con la firma `factory/criterio-mide-diff-de-rama-tras-desbloqueo-en-base`.

Números (vueltas, relanzados, duración): de `recolectar-senales.mjs tarea 82` en el barrido; el director anota 1 relanzado (constructor, por el desbloqueo).
