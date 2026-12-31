# Bibliotecario · tarea #153 (borrador para el barrido, no decide nada)

Leídas 71 capturas (119 ítems): 56 válidas (73 ítems, en la tabla) y 15 inválidas (46 ítems, saltadas). Rutas: `aprendizajes/<captura>.json:línea` (`05-rc/rs/ux` = revisor codigo/seguridad/ux, `02-pr` = probador-rojo, `01-rs` = redactor-spec, `bN` = bloqueN, `vN` = vueltaN).

| ítem (firmas) | firma propuesta | ¿existe? / alias | destino propuesto | evidencia |
|---|---|---|---|---|
| prueba-vieja-contradice, pruebas-viejas-que-contradicen, asercion-anterior, secuencia-nueva-rompe, rn24-baja, silencio-segmento, bloque-enciende-envio | tests/pruebas-que-fijan-comportamiento-viejo | sí, enviada: sumar y FUGA | registro; costó vuelta del aprobador | 06-aprobador-b1-v1:21 · 03-constructor-b1-v1:22 · 02-pr-b2:33 · 01-rs-RF-65:77 |
| reentrada-choca, reentrada-con-estado-previo, clave-repetida-marca-enviado | spec/clave-salida-depende-actualizado | sí, bitácora (RO-08 propuesta) | ampliar RO de salidas (un estado al que se vuelve repite la clave) | 06-aprobador-b1-v2:22 · 02-pr-b1-v3:19 · 05-rc-b1-v2:20 |
| rebote-filtro-activo · baja-rotulada | las mismas | nuevas | bitácora + test (severidad alta la 1ª) | 01-rs-RF-97:56, :78 |
| spec-de-bloque-sin-recomponer, tanda-spec-compuesta-vieja | tanda/spec-de-bloque-sin-salida | posible alias (captura) | bitácora; buzón si trae síntoma, causa y prevención | 05-rc-b1-v3:20 · 06-aprobador-b1-v3:22 |
| mezcla-sin-suite-completa, guardiana-nueva-tras-mezcla · fin-de-linea-lectura | tests/guardiana-nueva-tras-mezcla · tests/fin-de-linea-crlf | nueva · enviada (fuga) | bitácora + buzón · registro | 06-aprobador-b2-v1:22 · 02-pr-b2-v2:19 · 06-aprobador-b2-v2:23 |
| candado-carpeta-en-lectura | comandos/candado-grep-carpeta | alias, enviada (fuga) | registro | 05-rs-b1-v2:54 |
| candado-copia-desechable, copia-sin-enlazar-dependencias | factory/candado-copia-desechable | nueva (cercana: comandos/temporal-fuera-de-tarea) | bitácora + buzón | 02-pr-b4:17 · 02-pr-b2:50 |
| integracion-sin-rojo, tanda-int-sin-rojo | tests/integracion-nace-verde | alias, enviada | registro | 02-pr-b5:17 · 06-aprobador-b5-v1:27 |
| riesgo-gate-tanda-ruido | factory/riesgo-gate-sha-tanda | alias, enviada (fuga) | registro | 07-revisor-riesgo:25 |
| riesgo-correo-marketing-sin-regla | factory/riesgo-lib-que-mueve-el-negocio | posible alias (bitácora) | issue pedido a código (`riesgo.reglas_proyecto`) | 07-revisor-riesgo:46 |
| boletin-resuscripcion, bolet-sin-doble-optin | spec/bolet-sin-doble-optin | nueva | issue decisión de producto (severidad alta) | 07-revisor-riesgo:68 · 01-rs-RF-66:156 |
| codigo-correo, codigos dos-nombres y dos-familias, etiqueta-boletin | spec/codigos-s3-s4-dos-nombres | nueva | issue decisión de producto | 01-rs-RF-97:33 · 01-rs-RF-65:33 · 08-auditor-ciego:61 |
| textos-de-correo-sin-escribir, asunto-promete-caso | spec/textos-de-correo-sin-escribir | nueva | issue decisión de producto (textos de Sergio) | 05-ux-b1-v2:21 · 05-ux-b3-v1:35 |
| pausa-por-clic-sin-enlace, s3-pausa-sin-clic | spec/pausa-por-clic-sin-enlace | nueva | issue decisión de producto | 05-ux-b2-v2:22 · 06-aprobador-b2-v2:43 |
| rotacion-general, lead-pendiente-sin-segmento, aviso-red-inexistente | las mismas | nuevas | issue decisión de producto | 01-rs-RF-65:55 · 01-rs-RF-66:62, :41 |
| casilla-invalida, casilla-obligatoria | ui/casilla-invalida-sin-marca-visible | nueva | bitácora (1 tarea, 1 vuelta); test si se repite | 05-ux-b3-v1:22 · 06-aprobador-b3-v1:22 |
| foco-sin-layer · contraste-fondo-oscuro | las mismas | nuevas | bitácora | 05-revisor-ui-b3-v1:17 · 03-constructor-b3-v2:21 |
| lead-parcial-cast · recorrido-con-paso-excluido · comentarios-desfasados | las mismas | nuevas (la 3ª, cercana a metodo/comentario-desactualizado-al-ampliar-log) | bitácora | 08-auditor-ciego:42 · 05-rc-b5:19 · 05-rc-b4:20 |
| dependencia-tanda-no-verificable | factory/dependencia-sin-mezclar-en-integracion | posible alias, enviada | registro | 00-recepcion:41 |
| datos-de-prueba-invalidos · exports-sin-nombre · typescript-clave-union | las mismas | nuevas | bitácora (la 3ª es de plataforma:typescript) | 02-pr-b2:18 · 02-pr-b1:18 · 03-constructor-b1-v1:69 |
| citas: reutilizar (armado, estados, tabla, importar textos), fuera-de-alcance, emulador PostgREST, escape HTML, logs sin datos | reutilizar-antes-de-crear · avisar-fuera-de-alcance · html-correo-escapado · logs-sin-datos-personales | alias, captura; emulador: nueva | solo cita | 03-constructor-b1-v1:45, :57 · b3-v1:24, :67 · 05-rs-b1-v2:74 · b2-v2:56 |
| demás citas y notas: baja-retira-consentimiento, patch-condicionado, plantilla-escape, sha-del-gate, marca-hubspot, verificaciones del constructor, rojo-por-ausencia, int-corrige-antes, auditoría-gate-único, bolet-ultimo-envio, rf01-sin-boletin | las mismas | nuevas | solo cita; `rf01-sin-boletin-viejo` corrige la Spec RF-01 por issue o tanda | 05-rs-b2-v2:34, :77, :98 · 03-constructor-b3-v1:38 · 01-rs-RF-66:120 |

**Capturas inválidas** (`.fabrica/aprendizajes.schema.json`): `resumen` > 200 en 01-rs-INT-1 y RN-27; constructor b1-v2, b1-v3, b2-v1, b2-v2, b5-v1; rev-seguridad b1-v3, b3-v1, b3-v2, b4-v1, b5-v1; aprobador b3-v2; 09-director (además `reglas_relacionadas` DF-047/043 fuera de patrón). 05-revisor-ui-b1-v2: `destino_sugerido` y `confianza` fuera de lista.
**Para que el barrido no las pierda** (solo nombradas): api/postgrest-not-in-excluye-nulos (media), tests/fetch-simulado-rechaza-hosts, factory/regla-nueva-invierte-prueba-vieja, factory/supuesto-de-vuelta-sin-seguir-la-cola, spec/rn27-vuelta-de-la-baja, factory/guardia-bloquea-ruta-scratchpad y -claude-en-patron, tanda/issue-md-ensucia-arbol-antes-de-mezcla, brain/seccion-citada-no-existe.

**`lecturas.no_encontrado`** (cada uno pide índice o tema + pregunta de batería): 00-recepcion (si #152 ya está mezclado en dev) · RF-65 (qué es la «rotación general») · RF-66 (aviso de error de red del embudo; paso del lead del pie) · RF-97 (códigos de S3 y S4) · RN-27 (textos del banco de S3; orden de la rotación) · revisor-ui b1-v2 (§Innegociables y §Móvil de `stack-app` no existen).
