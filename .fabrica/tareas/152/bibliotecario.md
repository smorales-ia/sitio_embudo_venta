# Bibliotecario · tarea #152 (borrador para el barrido, no decide)
Captura = `aprendizajes/<nombre>.json:línea`. Cortos: cod/seg/ux = revisor-…; ap = 06-aprobador; con = 03-constructor; red = 01-redactor-spec; rojo = 02-probador-rojo; bN = bloqueN-vueltaV. Copia (`es_fabrica: false`): alcance factory/plataforma va al buzón, sin regla local.

| Ítem | Firma | ¿Existe? / alias de | Destino propuesto | Evidencia |
|---|---|---|---|---|
| Código `s2-e<n>` sin webhook de Brevo (quejas, bajas, rebotes) | spec/etiqueta-correo-sin-webhook | nueva | costo alto: RO + issue a código (test); fuga (ap) | cod b3:26; 07-revisor-riesgo:47; ap b3:36 |
| Tanda sin camino para corregir la spec de un bloque en curso | tanda/spec-de-bloque-sin-salida | nueva | buzón | ap b4:60 |
| Criterio de diff imposible, sin medir o que obliga a copiar | spec/criterio-de-diff-incumplible | nueva | buzón | cod b4:20; ap b4:35; rojo b4:17; con b1:24; cod b1:20; cod b2:34; 08-auditor-ciego:24 |
| Botón secundario propio en vez de `botonContorno` | ui/reutilizar-boton-existente | alias de metodo/reutilizar-antes-de-crear | ocurrencia + fuga (FA-125) | ap b2v1:30; 05-revisor-ui b2v1:22 |
| Reutilizar antes de crear (aplicada); constantes duplicadas entre bloques (fuga) | metodo/reutilizar-antes-de-crear · metodo/utilidad-duplicada-por-alcance | existen | ocurrencia | cod b3:45 |
| `replace` con texto del usuario interpreta `$'` | ui/replace-con-texto-del-usuario | nueva | buzón (plataforma:javascript) | seg b2v1:34; seg b2v2:57 |
| Marca de asistencia es por reunión, no por lead | spec/asistencia-por-cita | nueva (junta -por-reunion, -reagenda, -reagendar) | bitácora | red-RN-26:82; red-RF-63:32; ap b2v2:50 |
| Pantalla o texto promete un correo que otra regla descarta | ux/pantalla-promete-envio-que-se-descarta | nueva | duda para Sergio | ux b1:21; ux b3:26; ap b1:74 |
| Vacíos de producto: antigüedad del aviso, texto de error, marca tardía | spec/decisiones-tanda-campana-s2 | nueva | dudas para Sergio / bitácora | red-RF-63:48,63; red-RN-26:51 |
| S2: momento de s2-e2 (diseño contra Spec) y estado en `correo_eventos` | spec/s2-estado-y-momento | nueva | bitácora | red-RN-26:35,65 |
| Cita «Mensajes» y «Regla D», que la skill no tiene | factory/secciones-skill-ui | existe (alias seccion-citada-inexistente, regla-d-sin-seccion) | buzón | ux b4:26; ux b2v1:26; ux b2v2:26 |
| Encolar antes de marcar (aplicada) | api/reintento-efecto-tras-escritura-condicionante | existe | cita RO-06 | con b3:27; cod b2:20; seg b2v1:74 |
| PATCH que cierra secuencia sin condición de estado | api/upsert-reabre-estado-cerrado | posible alias | ocurrencia; confirmar | seg b3:31 |
| `select` mínimo en PATCH con `representation` | api/postgrest-return-representation-con-select | existe | ocurrencia | seg b2v2:35 |
| Token y zod antes de leer la base; logs solo con ids (aplicadas) | api/valor-cliente-validado-servidor · secretos/logs-sin-datos-personales | existen | ocurrencia | seg b2v1:57; seg b3:54 |
| Doble de `fetch` que no filtra | tests/doble-por-filtro-url | existe | ocurrencia | con b3:58 |
| Test viejo que fija usos o número de lecturas | tests/pruebas-que-fijan-comportamiento-viejo | existe | ocurrencia | red-RF-63:78; rojo b3:17 |
| Rojo por módulo nuevo | tests/rojo-por-modulo-inexistente | existe | ocurrencia | rojo b1:48 |
| Comprobar el rojo/verde con prototipo temporal | tests/verificar-rojo-con-prototipo | nueva | buzón | rojo b3:31; rojo b4:36 |
| Criterio «todos los correos» contra texto literal | specs/criterio-de-escape-en-que-capa | posible alias | buzón | rojo b1:18; ap b1:29 |
| Candado: copiar `src` al temporal / regex con comillas / `.` en auditor | comandos/candado-grep-carpeta · factory/candado-regex-en-bash · factory/candado-punto-en-comando-auditor | 1 existe (alias candado-cp-carpeta); 2 nuevas | ocurrencia / buzón | rojo b1:33; 08-auditor-ciego:66 |
| Editar con Edit, no `sed -i` (aplicada); RO-03 «tal cual» (aplicada) | comandos/escribir-con-write-edit · tests/textos-tal-cual-dos-fuentes | existen | cita FA-135 / RO-03 | con b1:58,42; cod b1:35 |
| Gate contra HEAD y diff por bloque | git/gate-sha-contra-head · revision/bloque-integracion-diff-acotado | existen (2.ª: posible alias) | ocurrencia | ap b3:62; ap b4:80; seg b3:71; seg b2v2:74 |
| Riesgo marca «cambió después del gate» con sha de bloques viejos | factory/riesgo-gate-sha-tanda | nueva | buzón | 07-revisor-riesgo:25 |
| Recepción puso RF de comportamiento en el bloque de textos | tanda/recepcion-bloque-por-titulo | nueva (RF-64 capturó sin firma) | buzón | red-RF-64:55 (inválida) |
| Pendientes verificables; comentario de cabecera atrasado | factory/pendiente-con-limites-y-verificacion-literal · metodo/comentario-desactualizado-al-ampliar-log | existen | ocurrencia | cod b2v2:19; cod b4:37 |

**Capturas inválidas contra el esquema (se saltan; validación a mano):** `resumen` > 200: red-INT-1 (además `destino_sugerido`), con b2v1, con b2v2, con b4v1, seg b1, seg b4, 09-director · `reglas_relacionadas` FA-/DF- fuera del patrón: con b4v1, ap b2v2, 09-director · sin `firma`: red-RF-64 · sin `modelo`, `paso`, `lecturas`, `issue` (trae `tarea`): rojo b2.
**Solo están en inválidas, el barrido decide si las rescata:** integración anterior que se rompe (alias de tanda/test-de-bloque-cerrado-niega-escritura-nueva) y token que no nombra la reunión (duda) en red-INT-1:49,66 · import circular en con b2v1:41 · diff de tres puntos en con b2v2:53 · compare-and-set con `timestamptz` codificado en seg b4:33 y con b4v1:58 · `estado.mjs pedido` no arma la tanda en 09-director:31 (alias de tanda/pedido-en-integracion).

**`lecturas.no_encontrado`** (cada uno: corregir índice o tema y proponer pregunta de batería)
- Dónde viven los textos de S2 y del aviso; fila del INDICE para `/cita/asistencia` (00-recepcion).
- Asistencia al reagendar; fin de una cita en Supabase (red-RF-63; red-INT-1, inválida). Momento de s2-e2 y marca pasadas 72 h, esta sin respuesta (red-RN-26).
- Qué tocar al estrenar un código de correo (cod b3). Secciones «Mensajes» y «Regla D» (ux b2 a b4). Cómo corregir la spec de un bloque en curso (ap b3, b4).
- Frases por proceso de s2-e1 y s2-e3 (red-RF-64, inválida): duda para Sergio.
