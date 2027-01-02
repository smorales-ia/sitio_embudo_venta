# Bitácora de aprendizajes · Embudo iapro

Historia de lo que aprendió la fábrica en este repo, una entrada por tarea o sesión. **Es historia, nunca fuente de
un dato actual** (manda la Spec, después las skills de proyecto y `CLAUDE.md`). La escribe solo el bibliotecario en su
barrido (DF-012), y **solo se agrega al final**: nadie edita ni borra una entrada.

Formato de cada entrada: `### AAAA-MM-DD — <título>`, una línea **Contexto:**, los inconvenientes no triviales
(síntoma → causa → qué se hizo) y las firmas del libro mayor (`.fabrica/aprendizajes/registro.json`).

## Bitácora reciente

### 2026-11-26 — Tarea #4 · dueño del repo en los documentos (iapro-cl → smorales-ia)
**Contexto:** carril sin código (4 líneas de docs), riesgo bajo, 1 vuelta, PR #12.
- **El gate y la auditoría tardaron ~35 y ~40 min** de 83 en total: `pnpm test:hooks` dura ~20 min y corre dos veces
  (gate liviano y auditor). Al auditor se le corta a los 10 min de Bash: lo corrió en segundo plano y leyó el resumen.
  Firma `tests/test-hooks-duracion` (enviada a la fábrica).
- **No había `CLAUDE.md` en la raíz** y seis agentes lo buscaron porque su prompt lo manda leer. Se resolvió con el PR
  #15 (28-nov-2026). Firma `brain/claude-md-ausente`.
- Un grep de «secreto|token» sobre un diff de docs acierta por la prosa: cada acierto se lee antes de contarlo.
  Firma `secretos/grep-prosa-falso-positivo` (enviada a la fábrica).

### 2026-11-28 — Tarea #8 · celular después de calificar (RF-23, RF-24)
**Contexto:** riesgo medio, 1 vuelta, bloqueada un día por una decisión de producto (¿4.ª llamada a HubSpot o atrasar
la de RF-05?). Sergio eligió la opción A (PR #14); la tarea cerró con el PR #13.
- **La skill `plataforma-datos` decía «3 llamadas a HubSpot por lead»** y la Spec RF-15 ya decía hasta 4: cuatro
  agentes lo anotaron. La skill es descripción vieja, no regla: se aprobó con la Spec. Firma `spec/skills-atrasadas`.
- **CE1 falló por un commit ajeno:** para desbloquear se mezcló la rama del PR #14 (Spec) antes de que entrara a
  `dev`, y su Spec quedó en el diff de la tarea hasta que ese PR se mezcló. Firma
  `factory/dependencia-sin-mezclar-en-integracion` (enviada a la fábrica).
- El candado bloqueó un grep de solo lectura que nombraba la carpeta `src/` (una fuga de FA-135): se usa la
  herramienta Grep o archivos exactos. Firma `comandos/candado-grep-carpeta` (enviada a la fábrica).
- RF-23 y RF-24 siguen «pendiente» en la Spec aunque quedaron construidas: no está escrito quién cambia ese estado.
  Firma `spec/estado-rf-al-construir` (issue pedido para Sergio).

### 2026-11-27 — Tarea #9 · recordatorios de la cita: webhook de Calendly y API para n8n (RF-25 a RF-27, RF-29)
**Contexto:** riesgo alto, 1 vuelta, cuatro RF en un issue; la tarea quedó quieta ~17 h en revisión y el reanudador
la retomó sin repetir el gate. PR #18.
- **Tres skills de proyecto estaban atrás de la Spec 0.2.0** («único secreto `HUBSPOT_TOKEN`», «única puerta
  `POST /api/lead`», TBD-07 ya retirado): ocho capturas de cinco agentes. Se arregló en el PR #21, pero con la Spec
  0.3.0 los secretos volvieron a quedar cortos. Firma `spec/skills-atrasadas` (propuesta RO-01).
- **El script de riesgo dio «medio»** a un webhook firmado, un script que configura Calendly y dos secretos nuevos; el
  revisor lo subió a «alto». Firma `factory/riesgo-webhook-y-script-externo` (issue pedido).
- La fábrica no puede comprobar que existan las 7 propiedades nuevas en el portal de HubSpot: queda como paso de
  Sergio. Firma `api/hubspot-propiedad-nueva-sin-verificar` (enviada a la fábrica).
- El contrato HMAC con n8n y el uso único de `CALENDLY_TOKEN` no estaban en la Spec: los fijó la spec de la tarea y hoy
  están en la skill `plataforma-automatizacion`.

### 2026-12-15 — Tarea #66 · tanda A de escritura: Supabase como cerebro, adaptadores y cola de salida (RF-42 a RF-44, RF-50, RN-15, RN-16)
**Contexto:** tanda de 4 bloques, riesgo alto, gate verde las 5 veces, auditoría PASA; una sola vuelta extra del
aprobador (bloque 3). ~9,5 h, de las que ~4,5 fueron pruebas. PR #67.
- **La salida al CRM la manda la app, no n8n:** Sergio lo respondió en el issue (RF-44 · P1, INT-1 · P1) para que
  `HUBSPOT_TOKEN` no salga del servidor, pero la letra de la Spec RF-44 y la skill `plataforma-automatizacion` siguen
  diciendo que n8n ejecuta `crm`; seis capturas de cuatro agentes lo anotaron. Firma `spec/crm-lo-manda-la-app`
  (propuesta de skill) y `spec/respuestas-fuera-de-la-spec` (issue pedido para Sergio).
- **La skill `plataforma-datos` decía que toda puerta a HubSpot pasa por `hubspot.ts`**, cuando la Spec RNF-08 ya
  admite el adaptador `proveedores/hubspot-crm.ts`; la Spec 0.4.0 subió sin revisar esa línea (fuga de RO-01). Firma
  `spec/skills-atrasadas`.
- **Un id que viaja a n8n para armar una ruta de la API de Meta se validaba solo como «no vacío»:** fue la vuelta del
  aprobador en el bloque 3; ahora se valida por formato en la app. Firma `api/id-externo-en-ruta` (enviada a la fábrica).
- **Sin `HUBSPOT_TOKEN` (ambiente dev) cada salida `crm` gasta sus 5 intentos y queda fallida**; con
  `CRM_PROVEEDOR=ninguno` espera. Firma `api/cola-intentos-por-config-ausente` (issue pedido).
- **El script de riesgo no marca migraciones de Supabase, workflows de n8n, un adaptador de HubSpot en subcarpeta ni las
  escrituras a Supabase:** el revisor de riesgo los subió a mano. Firmas `factory/riesgo-escritura-supabase` (issue
  pedido), `factory/riesgo-migracion-supabase` y `factory/riesgo-workflow-n8n` (enviadas a la fábrica).
- La Spec RF-42 mandaba imitar una «prueba de texto» de la migración de leads que nunca existió; la tanda la creó
  (`src/lib/migracion-escritura.test.ts`). Firma `spec/prueba-modelo-inexistente`.

### 2026-12-16 — Tarea #74 · tanda B de escritura: landing /escritura, flujo por pasos, demo y avisos (RF-45 a RF-49, RN-17)
**Contexto:** tanda de 7 bloques, riesgo alto, gate verde las 7 veces y todos los bloques listos en la primera vuelta
del aprobador, pero la auditoría dio FALLA. ~14 h, de las que ~11 fueron pruebas. PR #78; las respuestas de Sergio
llegaron con los bloques ya construidos y las aplica el PR #81.
- **Dos specs de la misma tanda se contradijeron y nadie lo frenó:** RF-45 comparaba los textos contra §12 del diseño y
  RF-49 mandó comparar contra el documento entero; la spec de integración lo anunció como pregunta «no bloquea» y la
  auditoría falló RF-45 · C1 y C13. Firma `tanda/choque-entre-specs-hermanas` (enviada a la fábrica).
- **La prueba «tal cual» de los textos tropezó siete veces:** cada bloque que sumó un texto a `sitio.ts` o
  `escritura.ts` chocó con la prueba que lo compara con el documento de origen, y un conteo exacto (8 en vez de 7) hizo
  sumar un campo duplicado. Firma `tests/textos-tal-cual-dos-fuentes` (si se repite en otra tarea, propuesta de regla).
- **Leer un lead por email sin ponerlo en la URL exige una función RPC** de Supabase con permisos solo para
  `service_role`; la skill `plataforma-datos` solo describe el upsert. Firma `supabase/lectura-por-email-rpc` (enviada a
  la fábrica).
- **Un aviso de reserva atrasado de Calendly reabre una demo cancelada** (el upsert fija «agendada»). Firma
  `api/upsert-reabre-estado-cerrado` (issue pedido).
- **La dirección del SaaS llega a los botones sin comprobar que empiece con https.** Firma `ui/url-saas-un-solo-origen`
  (issue pedido).
- El candado volvió a bloquear un `grep -r` sobre `src` (fuga de FA-135) y el guardia, un grep cuyo patrón nombraba la
  carpeta de configuración del asistente; un `$?` en un comando también lo frena. Firmas `comandos/candado-grep-carpeta`,
  `comandos/guardia-nombre-cli-en-patron` y `comandos/candado-y-codigo-de-salida`.
- Nueve preguntas de producto quedaron con supuesto (logo del encabezado, destino de la prueba gratis, YouTube en la
  política de privacidad, entre otras). Firma `spec/decisiones-tanda-b-escritura` (issue pedido para Sergio).

### 2026-12-18 — Tarea #79 · la salida al CRM espera, sin gastar intentos, cuando falta el token de HubSpot
**Contexto:** lección a código del 16-dic (firma `api/cola-intentos-por-config-ausente`), hecha fuera del flujo de
tanda (sin `estado.json`, `01-spec.md` ni `02-pruebas.md`): 2 vueltas del constructor por un hallazgo del revisor de
seguridad. PR #95, ya en `main` con la promoción #91; cierra también el #80.
- **El primer arreglo dejó de gastar intentos, pero también dejó de avisar:** con `CRM_PROVEEDOR=hubspot` y sin
  `HUBSPOT_TOKEN`, la cola esperaba en silencio, igual que con `ninguno`; un token borrado en producción habría
  acumulado salidas sin que nadie lo viera. En la vuelta 2 quedó el log `crm_sin_token`, que nombra la herramienta y
  nunca el valor. Lo verifica `src/lib/proveedores/elegir.test.ts` (C5). Firma `entorno/secreto-ausente-sin-log`.
- **El constructor no pudo escribir los tests que pidió el aprobador:** sin `02-pruebas.md` el candado cierra todos
  los tests; no lo rodeó y lo dejó bloqueado con su texto, y los tests entraron después. Firma
  `factory/candado-sin-lista-de-tests` (enviada a la fábrica).
- El candado volvió a bloquear un comando que nombraba una carpeta entera (un `cp -r` de los scripts de la fábrica,
  fuga de FA-135); se resolvió importando el archivo exacto. Firma `comandos/candado-grep-carpeta`.

### 2026-12-19 — Tarea #82 · /empezar declara la oferta «diagnostico» (RF-46 · P1)
**Contexto:** fix de riesgo medio, gate verde y lista en la primera vuelta del aprobador, auditoría PASA. Quedó
bloqueada ~3 días en la construcción solo porque la spec le pedía al constructor editar la Spec; Sergio la aplicó en
`dev` con el PR #93 y la tarea siguió desde ahí (1 relanzamiento del constructor).
- **La spec de la tarea le asignó al constructor un archivo que el candado le prohíbe** (la Spec, `docs/_md/**`): el
  código estaba en verde y la tarea igual quedó bloqueada. Firma `factory/spec-en-ruta-fija-del-candado` (enviada a la
  fábrica).
- **Después del desbloqueo, el criterio que medía el diff de la rama ya no se podía cumplir** tal como estaba escrito:
  el cambio de la Spec entró por `dev`, no por el PR. Constructor, aprobador y auditor lo juzgaron por el estado final
  (el texto está y `spec:check` en verde). Firma `factory/criterio-mide-diff-de-rama-tras-desbloqueo-en-base` (enviada
  a la fábrica).
- **El script de riesgo vio «bajo» un cambio que decide qué se guarda de cada lead** (`src/lib/embudo.ts`); el revisor
  de riesgo lo subió a medio a mano. Firma `factory/riesgo-cuerpo-del-lead` (issue pedido).
- `test:hooks` volvió a pasar del tope de 10 min en la nube: el probador del gate y el auditor gastaron ~30 y ~40 min
  en esa sola prueba aunque el cambio no tocaba la fábrica. Firma `tests/test-hooks-duracion` (ya enviada a la fábrica).
- La copia local del issue #74 tenía «Respuestas» vacía: la decisión de Sergio solo se leía en el issue #82. Firma
  `factory/respuestas-issue-sin-refrescar`.

### 2026-12-19 — Tarea #74 · reparación de la auditoría de la tanda B (desvío provisorio de /escritura/videos)
**Contexto:** sesión de reparación de los tres puntos que la auditoría de #74 dejó en FALLA; tocó solo el documento de
diseño (§12.5) y `next.config.ts`. Sus capturas llegaron después del barrido de #74, así que este barrido las suma.
- **Ningún agente pudo escribir su informe donde el director lo pedía** (la subcarpeta `reparacion/`): el candado no
  la admite y 8 de 9 informes los guardó el director a mano. Ponerlos en la carpeta de la tarea con el sufijo
  `-reparacion` sí funcionó. Firma `factory/informe-de-reparacion-en-subcarpeta` (enviada a la fábrica); el script de
  riesgo tampoco ve el gate de esa subcarpeta: `factory/riesgo-gate-subcarpeta` (enviada).
- **Una redirección de `next.config.ts` gana sobre la página del mismo camino:** el desvío provisorio podría tapar la
  pantalla de videos cuando llegue. Se dejó con una prueba que lo exige mientras la página no existe y lo prohíbe
  cuando aparece; esa prueba mira un solo nombre de archivo. Firmas `nextjs/redirect-tapa-pagina` (enviada),
  `tests/prueba-que-se-retira` y `tests/senal-de-retiro-por-un-solo-archivo` (issue pedido).
- La spec de reparación copió la letra de un criterio viejo que chocaba con su propio supuesto, y el carril que midió
  `alcance.mjs` no fue el que la spec esperaba. Firmas `spec/verifica-contradice-supuesto` y
  `factory/carril-estimado-vs-medido` (enviadas a la fábrica).
- El guardia volvió a bloquear un `grep` de barrido de secretos por una palabra del patrón. Firma
  `comandos/guardia-nombre-cli-en-patron` (ya enviada).

### 2026-12-21 — Tarea #87 · la Spec marca «pendiente» lo que ya está construido (RF-42 a RF-50)
**Contexto:** tarea solo de la Spec, riesgo bajo, 1 vuelta del aprobador y gate verde, pero ~4,7 días de punta a punta:
la construcción quedó bloqueada dos veces por el candado de la Spec y Sergio aplicó los cambios a mano en `dev` (PR #93
y #101). Al retomarla, la rama ya no tenía nada propio y la auditoría dio FALLA en los criterios que medían el diff (PR #90).
- **La tarea siguió las 7 etapas con un diff vacío:** el cambio ya estaba en `dev` y nada detuvo el flujo; gate,
  revisores, riesgo y auditoría trabajaron sobre solo informes. Firma `factory/premisa-ya-cumplida-en-integracion`
  (enviada a la fábrica).
- **Los criterios que miden cuántas líneas cambia la rama no se podían cumplir** porque el cambio entró por `dev`: la
  misma lección de #82. Firma `factory/criterio-mide-diff-de-rama-tras-desbloqueo-en-base` (ya enviada; 2.ª tarea).
- **El candado no deja a la fábrica editar la Spec**, así que la tarea entera dependió de Sergio. Firma
  `factory/spec-en-ruta-fija-del-candado` (ya enviada; 2.ª tarea).
- El primer desbloqueo comprobó solo parte de los criterios y la tarea se volvió a bloquear por el que faltaba. Firma
  `desbloqueo/verificar-todos-los-criterios` (enviada a la fábrica).
- La Spec no dice qué estado lleva lo construido en `dev` que aún no llega a `main`; se usó «construido en dev (fecha)»
  como supuesto y después pasó a «construido». Firma `spec/estado-rf-al-construir` (decisión pendiente, issue #51).
- La recepción afirmó sin medir que #74 seguía en curso y que una prueba no existía (fuga de la regla de medir la
  premisa); el informe del gate trajo una hora redondeada, anterior al commit probado. Firmas `metodo/premisa-medida` y
  `factory/gate-fecha-redondeada` (enviada).

### 2026-12-21 — Tarea #106 · página /escritura/videos con la fachada de YouTube (RF-56, RN-22)
**Contexto:** riesgo alto, 1 vuelta del aprobador, gate verde a la primera y auditoría PASA en ~41 min (PR de la rama
`fabrica/106-escritura-videos-fachada-youtube`). Lo que más se repitió: la miniatura de YouTube y la `og:image`.
- **La miniatura de YouTube se pide antes del clic** (RF-56) y RN-22 dice que antes de apretar no hay peticiones a
  Google; además YouTube no figura en `content/legal/privacidad.md` (línea 46 solo nombra Google por Calendar y Meet).
  Lo vieron el redactor, seguridad, el aprobador y riesgo; queda como supuesto y suma a la pregunta 7 del issue #100.
  El `CLAUDE.md` raíz (Innegociable 1) ya pide el proveedor en la política antes de usarlo. Firma
  `spec/host-externo-vs-privacidad`; la decisión sigue en `spec/decisiones-tanda-b-escritura`.
- **Los textos de /escritura/videos no están en el diseño §12** sino en `docs/embudo-escritura/04-prompts-v0.md` §5, y
  la prueba «RF-45 · C1» y la skill `reglas-proyecto` solo nombraban §12: la prueba tuvo que excluir `videos`. Es la
  2.ª tarea con el mismo choque (antes #74). Firma `tests/textos-tal-cual-dos-fuentes` (propuesta RO-03).
- **`og:image` relativa sin `metadataBase`:** la guía de Next 16 dice que el build falla, pero solo avisa y la resuelve
  a `localhost`; la página fijó `metadataBase` con `urlSitio()`, que se evalúa al compilar, sin validar el esquema y sin
  que el gate lo pueda ver (compila sin variables). Firmas `ui/og-image-metadatabase-railway`,
  `entorno/url-env-en-build` y `factory/riesgo-variable-al-compilar` (las tres enviadas a la fábrica). El `openGraph`
  de una página reemplaza entero el del layout: `ui/opengraph-se-reemplaza-entero`.
- Una prueba fija en vacío el ID del video de `src/config/publico.ts`: el día que se pegue el ID en ese archivo, el
  gate queda en rojo (`src/lib/escritura.test.ts:328`). Firma `tests/valor-configurable-fijado`.
- El anillo de foco naranjo sobre la imagen del video puede perder contraste en el bloque oscuro (revisores de UI y
  UX). Firma `ui/foco-sobre-imagen`.
- El probador escribió los casos con un heredoc y python en vez de Write o Edit (fuga de FA-135; el candado no lo
  frenó): `comandos/escribir-con-write-edit`. El revisor de UI buscó §Innegociables y §Móvil en la skill `stack-app`
  y no existen: `factory/secciones-skill-ui`. El auditor midió 375 px y las peticiones de red con Chrome por CDP, sin
  dependencias nuevas: `tests/medicion-375-cdp`.

### 2026-12-21 — Tarea escritura-c · tanda C de la oferta escritura: negocio en el CRM y secuencia SE (RF-51 a RN-20)
**Contexto:** riesgo alto, 6 bloques, 1 vuelta de tarea; los bloques pidieron 5 vueltas más al aprobador (el 3, dos),
1 gate rojo de 11 y auditoría PASA en ~345 min de etapas (PR #110). Sin issue en GitHub: una sesión en la nube no puede
crearlo, así que todas las capturas llevan `issue: 1` y 5 de 82 no validan contra el esquema (se saltaron).
- **Una pasada periódica que lee una sola página con `limit` y sin filtro por estado se queda ciega:** la secuencia
  SE dejaba sin primer correo a los leads nuevos. Costó dos vueltas del bloque 3 y la deuda sigue (sin paginar; una
  lectura auxiliar depende del tope de 1000 filas de PostgREST). Ningún test lo veía porque el `fetch` simulado no
  mira la URL. Firmas `supabase/limit-sin-filtro-de-estado` y `tests/url-postgrest-sin-afirmar` (enviadas).
- **La regla en TypeScript y el filtro del PATCH que la repite no decían lo mismo** (el caso `perdido`): el PATCH no
  tocaba filas y el resumen contaba «aplicado». Firma `datos/regla-duplicada-en-filtro-divergente` (enviada).
- **Crear el negocio en el CRM no se deshace:** la salida se cierra `hecha` aunque Supabase no guarde el id, y deja un
  log con ids para conciliar a mano (hoy sin el id del lead, `src/lib/salidas.ts:350`). Firma
  `api/escritura-irreversible-sin-rastro` (propuesta RO-04).
- **`List-Unsubscribe` apuntaba a la página de baja y no a la ruta de API** que recibe el POST de un clic (RFC 8058):
  la spec copió la página y la S1 ya lo hacía bien. Lo vigilan ahora `secuencia-escritura.test.ts:354` y
  `email/rutas.test.ts:151`. Firma `api/list-unsubscribe-ruta-api-no-pagina`.
- **Importar una constante de `email/rutas.ts` metió HubSpot en la cola de salida** por un import indirecto que la
  guardia C8 no sigue. Firma `tests/guardia-imports-directos-no-ve-transitivos` (issue pedido).
- **Dos migraciones con la misma versión** `20261221120000` (seis agentes lo vieron, ninguna prueba lo detecta):
  `migraciones/version-unica` (issue pedido) y `tanda/migraciones-con-la-misma-version` (enviada).
- **Bloques de la misma tanda que se pisan:** un test de un bloque cerrado negaba una escritura que el bloque 5 agrega
  con razón (gate rojo sin nada que arreglar en el código); el token nuevo de SE y su lector quedaron en bloques
  distintos; y la revisión omitida por gate rojo dejó al aprobador sin revisores. Firmas
  `tanda/test-de-bloque-cerrado-niega-escritura-nueva`, `tanda/revision-omitida-deja-al-aprobador-ciego` (enviadas) y
  `tanda/choque-entre-specs-hermanas` (ya enviada).
- **Un pendiente que pide código nuevo nace sin test** cuando todos los tests están bajo candado, y en la vuelta 3 ya
  no hay vuelta para el probador-rojo: `factory/pendiente-de-codigo-sin-test-por-candado` (enviada).
- El candado leyó el id `escritura-c` como «79» y negó al constructor todo test nuevo (`candado/id-de-tarea-no-numerico`);
  el revisor-seguridad volvió a chocar tres veces con el candado al correr `grep -r` sobre `src` (fuga de
  `comandos/candado-grep-carpeta`). La skill de automatización ganó a la Spec RF-52 (n8n no lee el CRM): va como pregunta 8 en
  `spec/decisiones-tanda-c-escritura`, junto con las otras 7 decisiones de producto de la tanda (issue pedido).

### 2026-12-22 — Tarea #112 · Google (YouTube) entra a la política de privacidad y a la tabla de cookies (RF-21, RF-56, RN-22)
**Contexto:** carril sin código (2 líneas en `content/legal/`), riesgo alto por `riesgo.reglas_proyecto`, 1 vuelta, gate
verde a la primera y auditoría PASA en ~29 min; la promoción a `main` es el PR #120.
- **El texto legal dice más de lo que el código cumple:** la fila de cookies dice que el video se carga «solo cuando
  aprietas», y es cierto en las páginas de escritura (fachada), pero `/gracias` y `/documentos` ponen el reproductor al
  entrar (`src/app/gracias/page.tsx:48`, `src/app/documentos/page.tsx:79`). Hoy sus IDs están vacíos, así que nada se
  carga. Lo vieron el redactor, seguridad, riesgo y el auditor, que contrastó cada afirmación del legal con el código.
  Firmas `ui/fachada-youtube` (issue pedido, decisión de producto) y `metodo/legal-contra-codigo`.
- **La política promete publicar cada cambio con su fecha, y la fecha no se movió** (`src/config/empresa.ts:11` quedó
  en 28-nov): el pedido dejaba fuera ese archivo. Firma `spec/fecha-actualizacion-legal`, pregunta 2 del mismo pedido.
- **Un criterio medido con `git diff origin/dev...HEAD` no ve lo que el constructor aún no commitea:** el constructor
  midió contra el árbol de trabajo y el aprobador repitió el comando sobre la rama. Firma
  `factory/criterio-diff-tras-commit`.
- RF-56, construido en #106, sigue «pendiente» en la Spec (4.ª tarea de `spec/estado-rf-al-construir`, espera #51).
  El commit que solo omite la etapa de pruebas se titula «pruebas en rojo» (`factory/mensaje-commit-etapa-omitida`);
  `alcance.mjs` imprime «CE3 OK · brain:check sin errores:» seguido de un aviso de tamaño (`factory/alcance-ce3-aviso`);
  el guardia bloqueó un `git ls-tree` de solo lectura por nombrar la carpeta de adjuntos
  (`comandos/guardia-adjuntos-solo-lectura`, enviada a la fábrica).

### 2026-12-22 — Tarea #117 · La pasada de etapas del CRM respondía 502 y n8n la daba por exitosa (RF-52)
**Contexto:** bug de producción, riesgo alto (`n8n/**`), 1 vuelta, gate verde, aprobación «listo» sin otra vuelta y
auditoría PASA. La tarea estuvo ~7 h en el gate por dos esperas: una de migraciones y otra por `test:hooks`, que no
estaba colgado (tarda ~6,5 min en la nube y pasó entero al repetirlo con tope de 9 min).
- **El token de HubSpot nunca tuvo permiso sobre negocios:** la guía de puesta en marcha lo crea solo con los alcances
  de contactos («Nada más», `docs/guias/tus-pasos.md:23`), y RF-51 y RF-52 leen y escriben negocios. Ninguna prueba
  podía verlo (el token no entra a los tests). El dato lo corrige el PR #127; la lección va como propuesta RO-05.
  Firma `brain/hubspot-alcances-token`.
- **Un 502 que la propia app devuelve se confundió con una caída de Railway:** el log no traía el motivo porque la
  spec de escritura-c (C13) lo prohibió (`.fabrica/tareas/escritura-c/01-spec-RF-52.md:156`), y n8n descartaba el
  cuerpo. Ahora el log lleva el motivo recortado a 300; lo verifica `src/lib/crm-etapas.test.ts` C4. Firma
  `api/log-fallo-sin-motivo`.
- **El nodo de n8n se tragaba el error:** un `catch` devolvía `{ ok: false }` y la corrida quedaba en verde. Ahora lanza
  y la prueba de copia lo vigila (`src/lib/crm-etapas-n8n.test.ts:128`). Firma `api/n8n-catch-traga-error` (enviada a
  la fábrica), igual que `factory/motivo-riesgo-n8n-importar`: importar un JSON sobre un flujo guardado duplica nodos.
- **Copiar el `message` de un Error del adaptador al log es seguro solo mientras el adaptador arme su texto:** tres
  agentes lo revisaron a mano y ninguna prueba lo fija para 500 ni para el cuerpo. Firma
  `secretos/log-copia-mensaje-de-error-externo` (issue pedido).
- La skill `stack-app` dice que vitest solo toma `src/lib/`, pero el include es `src/**/*.test.ts` (cuatro agentes,
  `brain/skill-stack-app-vitest-include`); y la skill de automatización aún daba `embudo-crm-etapas` por pendiente,
  sin su bloque puro ni su prueba de copia (`brain/nombre-del-bloque-puro-de-n8n`). Ambas van como propuestas.

### 2026-12-23 — Tarea #119 · El chequeo diario de Supabase pasa al n8n de iapro · PRODUCCIÓN, con aviso por correo (RF-33, TBD-15)
**Contexto:** riesgo alto (`n8n/**`), 2 vueltas (1 extra), gate verde en las dos y auditoría PASA. La tarea estuvo
~2,8 h bloqueada en la recepción por una decisión de producto (¿un IF en n8n?); Sergio eligió no tener IF: el aviso
sale por la salida de error del nodo HTTP y `/api/salud` responde 503 en todo lo que no es `ok`. Falta que él publique
el flujo y apague el cron del hosting (`infra/n8n/README.md`).
- **El correo de aviso no compilaba y todo estaba en verde:** un salto de línea escrito `\n` en el JSON queda como salto
  real dentro de un texto de la expresión `={{ }}`; se escribe `\\n`. Las pruebas del flujo solo buscan pedazos de
  texto, así que no lo vieron; lo encontró el revisor de código compilando la expresión con `new Function` y costó la
  vuelta del aprobador. Firma `tests/expresion-n8n-sin-compilar` (issue pedido para que la guardia compile cada
  expresión, y enviada a la fábrica).
- **Los pasos de publicación solo probaban el camino feliz:** el nodo de aviso nunca habría corrido antes de apagar el
  cron. Ahora el paso 4 del README fuerza el error con una URL que no existe. Firma
  `metodo/probar-camino-de-error-antes-de-publicar` (enviada a la fábrica).
- **Pasar `/api/salud` de 200 a 503 sin configuración puede tumbar un despliegue** si el hosting tiene un chequeo de
  salud en esa ruta; eso vive en el panel y nadie lo sabe desde el repo (supuesto S4 de la spec). Firma
  `api/codigo-http-ruta-salud` (enviada a la fábrica; la pregunta va a Sergio).
- La Spec (RF-33, TBD-15), la skill `plataforma-datos` y `docs/decisiones-equipo.md:67` siguen diciendo que el ping es
  el cron del hosting (`spec/rf-33-tbd-15-ping-en-n8n`, issue pedido; `brain/supabase-despierto-cron-hosting`). La
  skill `stack-app` sigue con el include viejo de vitest (2.ª tarea). El índice no nombraba `/api/salud`
  (`spec/rf-33-salud-no-indexada`). El candado no deja escribir temporales en la carpeta de la tarea
  (`comandos/temporal-fuera-de-tarea`, enviada) y el guardia volvió a leer «claude» en la ruta del scratchpad
  (`comandos/guardia-nombre-cli-en-patron`, ya enviada).

### 2026-12-23 — Tarea #86 · Registro de qué migraciones de Supabase están aplicadas en producción (RO-02)
**Contexto:** carril sin código, riesgo bajo, 1 vuelta, gate verde y auditoría PASA. El trabajo (el registro
`docs/brain/migraciones-aplicadas.md`, RO-02 y dos filas del índice) lo aplicó Sergio en `dev` por el PR #93, porque el
candado no deja a la fábrica escribir `docs/brain/reglas/`; la tarea pasó ~4,7 días bloqueada en la construcción, dos
veces, y su PR solo trae la carpeta de la tarea.
- **Una frase de un criterio quedó partida por un salto de línea:** el `grep -cF` de C6 daba 0 aunque el texto estaba,
  porque la regla se envolvió a ~120 columnas justo dentro del literal. Eso volvió a bloquear la tarea hasta que se
  juntó la frase (commit 686f7e6). Al escribir un archivo cuyos criterios usan `grep -F`, se corre cada comando antes
  de cerrar. Firma `spec/literal-de-criterio-partido-por-salto-de-linea`; el lado de la fábrica (el desbloqueo no
  corrió todos los criterios) suma a `desbloqueo/verificar-todos-los-criterios`, ya enviada.
- **Con el diff de producto vacío, los números engañan:** `alcance.mjs verificar` dijo carril «completo» (2.ª tarea,
  ahora con la causa medida en `scripts/fabrica/alcance.mjs:108`), el riesgo esperado «alto» de la spec salió «bajo» y
  un criterio de «nada se borró» dio 0 sin mirar el commit que trajo el cambio. Firmas
  `factory/carril-cuenta-informes-fabrica` y `factory/riesgo-esperado-vs-diff-real` (enviadas a la fábrica) y
  `factory/criterio-mide-diff-de-rama-tras-desbloqueo-en-base` (ya enviada, suma tres).
- La ficha de Supabase de la fábrica da por hecho que las migraciones se aplican solas con GitHub Actions; aquí se
  aplican a mano (`brain/migraciones-aplicacion-manual`, enviada). Un criterio de la spec repetía el identificador que
  quería vigilar (`spec/criterio-repite-identificador-que-vigila`, enviada). Queda una duda para Sergio sobre la fecha
  de la primera fila del registro (`brain/migraciones-fecha-inicial`).

### 2026-12-23 — Tarea #125 · Tanda D de escritura: cierre en línea con el SaaS (RF-54, RF-55, RN-21, INT-1)
**Contexto:** tanda de 3 bloques (enlace con token, aviso de conversión e integración), riesgo alto, 4 gates verdes y
0 rojos, una vuelta extra del aprobador en el bloque 2 y auditoría PASA; PR #126, ya en `dev`. La tarea esperó ~9 h
en la fase de pruebas porque Sergio cambió el issue con sus respuestas y se rehicieron las cuatro specs, y el gate
sumó ~3 h en cuatro pasadas.
- **El reintento del aviso de conversión perdía el negocio del CRM:** la ruta escribía la etapa antes de encolar el
  negocio; si la cola fallaba respondía 502 y, al reintentar el SaaS, la etapa ya estaba escrita y RN-18 no dejaba
  volver a encolar. Lo vio el revisor de código y costó la vuelta: ahora se encola antes de escribir la etapa y una
  prueba fuerza el 502 a mitad de camino (`src/lib/conversion.ts:303`, `src/lib/conversion.test.ts` RF-55 · S5). Es la
  misma familia que el lote de Brevo de escritura-c, que repetía lo ya escrito: va como propuesta RO-06. Firma
  `api/reintento-efecto-tras-escritura-condicionante`.
- **Cinco decisiones quedaron abiertas** (enlace con token reenviado, segunda conversión antes de que salga el negocio,
  marcas de origen de gracias y descarte, RF-51 y el diseño §9.1 atrás de las respuestas, la excepción del reintento):
  van juntas como issue pedido. Firma `spec/decisiones-tanda-d-escritura`. La Spec sigue «pendiente» para lo
  construido en las tandas C y D (`spec/estado-rf-al-construir`, 5.ª tarea, espera el clic en #51).
- **El cambio salió «medio» en el script de riesgo** aunque escribe en `conversiones` (que no se borra) y pide crear
  negocios en HubSpot: el revisor lo subió a alto a mano. Firmas `factory/riesgo-escritura-irreversible-sin-regla`
  (issue pedido) y `factory/riesgo-webhook-y-script-externo` (3.ª tarea, espera el clic en #50).
- **El Supabase de mentira de las pruebas se copió por cuarta vez** y no exige columnas ni campos obligatorios; el
  auditor lo revisó a mano contra las migraciones. Firma `tests/modelo-supabase-en-memoria-copiado-por-tanda` (issue
  pedido). El barrido de hosts del `afterAll` solo mira el último caso (`tests/guardian-logs-parcial`, ya enviada).
- El candado volvió a frenar un `cp` de `src/` del probador y un `grep` de Bash del auditor; ninguno lo rodeó
  (`comandos/candado-grep-carpeta`, dos fugas, ya enviada). `estado.mjs pedido` se niega en la fase de integración
  (`tanda/pedido-en-integracion`, 3.ª tarea). El bloque de integración nació verde otra vez
  (`tests/integracion-nace-verde`, ya enviada). La forma del token está escrita dos veces, en el servidor y en el
  navegador (`secretos/forma-de-token-duplicada`, deuda baja). 16 capturas traen un resumen de más de 200 caracteres
  y la de recepción no trae el número del issue.

### 2026-12-29 — Tarea #142 · Tanda E de escritura: publicaciones, respuesta automática en redes y privacidad (RF-57 a RF-60, RN-23, INT-1)
**Contexto:** tanda de 6 bloques, riesgo alto, 1 vuelta por bloque, 6 gates verdes y 0 rojos, auditoría PASA; PR #143,
ya en `dev`. Duró ~6 h y la fase de pruebas se llevó ~3,8 h (incluye dos esperas de la tanda).
- **La política promete borrar a los 90 días lo que la cola sigue guardando:** la purga diaria solo borra
  `interacciones`, y las salidas «social» de la cola guardan el id de la cuenta y el texto sin plazo. El revisor de
  código lo vio en el bloque 1, el aprobador lo mandó «a otro bloque» dos veces y ninguno lo construyó; quedó en
  «Pendientes» del PR, antes de suscribir el webhook de Meta. Firma `spec/retencion-en-cola-de-salida` (issue pedido).
  El lado de la fábrica (un descarte que pasa a otro bloque de la tanda se pierde) suma a
  `tanda/choque-entre-specs-hermanas`, ya enviada.
- **El script de riesgo dejó en «bajo» el código que responde solo en Instagram y Facebook** (`src/lib/social.ts`) y
  el revisor lo subió a alto a mano; es la cuarta vez de la misma familia. Firma `factory/riesgo-lib-que-encola-salidas`
  (issue pedido).
- **Dos skills de proyecto quedaron atrás** por respuestas del issue: el dominio de los enlaces ya es `iapro.cl` (R1) y
  `embudo-salidas` también pide la purga cada día a las 4:00 (R2); seis capturas de cuatro agentes lo anotaron. Es una
  fuga de RO-01 (`spec/skills-atrasadas`): van como propuestas en el PR de reglas.
- **Dos cruces con Meta no los puede ver el gate:** si el id del video de Facebook es el mismo que trae el aviso de un
  comentario, y si Meta acepta el mensaje directo a quien solo comentó (puede pedir la respuesta privada por
  comentario). Se confirman con la primera publicación real. Firmas `api/meta-id-video-distinto-de-post` y
  `api/meta-respuesta-privada`. El sondeo del Reel dentro de un nodo Code puede chocar con el tiempo máximo de n8n
  (`n8n/tiempo-maximo-nodo-code`) y, si la confirmación a la app falla, el video se publica dos veces
  (`api/confirmacion-sin-reintento-duplica`, riesgo aceptado en la spec).
- **Seis decisiones quedaron abiertas** (aviso de comentarios de LinkedIn, palabra clave en la Spec, filas de la
  política, el enlace del mensaje espontáneo, el asunto del aviso de LinkedIn y quién hace el adaptador de redes): van
  juntas como issue pedido. Firma `spec/decisiones-tanda-e-escritura`. La Spec sigue sin marcar lo construido porque su
  ruta está bajo candado (`factory/spec-en-ruta-fija-del-candado`, ya enviada).
- Al buzón de la fábrica: la firma de n8n se recalcula en cada petición si la pasada dura más de 180 s
  (`n8n/firma-reloj-por-peticion`), una tabla indexada con un valor de red usa `Object.hasOwn`
  (`n8n/indice-objeto-sin-hasown`), los webhooks leen el cuerpo sin tope (`api/webhook-cuerpo-sin-tope`), una RPC que
  borra no se reintenta a ciegas tras un corte (`api/rpc-destructiva-con-timeout-corto`), el `fetch` simulado se
  comprueba en tiempo de llamada (`tests/fetch-stub-en-tiempo-de-llamada`) y el guardia frenó un grep de patrones de
  claves (`comandos/grep-secretos-bloqueado-por-guardia`).
- Sembrar el Supabase de mentira leyendo la migración del bloque dejó un solo test que cruza los cuatro requisitos:
  es el patrón para el check ya pedido (`tests/modelo-supabase-en-memoria-copiado-por-tanda`). Dos premisas se
  afirmaron sin medir (`metodo/premisa-medida`, dos fugas) y el candado volvió a frenar un `grep -r` sobre `src`
  (`comandos/candado-grep-carpeta`, fuga). `estado.mjs pedido` se negó otra vez en la integración
  (`tanda/pedido-en-integracion`, 4.ª tarea). Una captura no trae el número del issue.

### 2026-12-31 — Tarea #172 · El logo del encabezado lleva a la oferta en que está la persona (Spec §6.1)
**Contexto:** riesgo bajo, 1 vuelta, 1 gate verde y 0 rojos, 4 revisores aprobaron, auditoría PASA; PR #175, ya en
`dev`. Duró ~29 min; la auditoría (~10 min) y el gate (~8 min) se llevaron más de la mitad.
- **El issue pedía probar el componente `SiteHeader.tsx`, y vitest no corre una prueba `.tsx`:** solo recoge
  `src/**/*.test.ts` (`vitest.config.mts:10`). La recepción y la spec lo resolvieron sacando la decisión del logo a una
  función pura de `src/lib/sitio.ts` con su prueba, y el cableado del componente se comprueba leyendo su texto. Tres
  agentes lo anotaron. Firma `tests/componente-sin-prueba-vitest`; si se repite en otra tarea, va a RO de tests.
- **El texto para lectores de pantalla del logo está escrito a mano en el componente** («ir al inicio»), fuera de
  `src/content/`, contra el Innegociable 4 del `CLAUDE.md`. Venía de antes y no era del alcance de la tarea; hay 4
  casos en `src/components`. Firma `ui/aria-label-fuera-de-content` (issue pedido: moverlos y una prueba que lo vigile).
- **El revisor de interfaz volvió a buscar las secciones §Innegociables y §Móvil de la skill `stack-app`**, que su
  agente cita y no existen (2.ª tarea, después de #106). Firma `factory/secciones-skill-ui`: propuesta en el PR de reglas.
- Al buzón de la fábrica: la línea «CE3 OK … sin errores» de `alcance.mjs` trae pegado un aviso de tamaño y se lee
  como error (`factory/alcance-ce3-aviso`, 2.ª tarea; ahora con su prevención). Un enlace calculado desde la ruta
  actual no es una redirección abierta si solo elige entre rutas fijas (`ui/href-desde-pathname`). La recepción no
  halló en el índice del brain la fila del encabezado del sitio: propuesta de índice.

### 2026-12-31 — Tarea #151 · Tanda: campaña de correo A · un solo motor (S1 a Supabase y el segmento)
**Contexto:** riesgo alto, tanda de 4 bloques (RF-61, RF-62, RN-24, RN-25) más la integración; 7 gates verdes y 1
rojo, 4 vueltas extra del aprobador (bloques 1 y 2, tres vueltas cada uno), auditoría PASA; PR #155, ya en `dev`.
Duró ~9,3 h y el gate se llevó ~4,5 h. La migración `20261230120000_campana_segmentos.sql` ya figura aplicada.
- **Cambiar una columna o un trigger que otra secuencia ya lee costó casi todas las vueltas.** Al pasar S1 a las
  columnas `correo_*` de `leads`, SE empezó a leer el paso de S1; al devolver un lead de SE a `s3` se le reabrió una
  rama terminada; un filtro dejó fuera a quien terminó S1; y el trigger de `lead_eventos` empezó a repetir filas que
  la vista `embudo_metrica` y el reloj de `se-e4` leen como hechos nuevos. Las specs cuidaron al otro motor solo
  corriendo su suite vieja, que no tenía filas del motor nuevo. Firma `metodo/buscar-lectores-antes-de-cambiar`
  (2.ª tarea, costo alto): propuesta RO-07 en el PR de reglas. Lo general viaja al buzón
  (`spec/columna-compartida-entre-motores`, `factory/exclusion-sin-gemelo-de-presencia`).
- **El motor nuevo de S1 copió de SE un tope de 50 filas leídas**; el viejo topaba los envíos. Con más de 50 activos,
  los antiguos no avanzaban (`spec/tope-de-lectura-al-reemplazar-motor`, al buzón).
- **El gate quedó rojo por `src/lib/integracion-cerebro.test.ts`**, que ninguna §4 nombraba y fijaba la lista de tipos
  de la cola y las migraciones donde busca columnas (`tests/pruebas-que-fijan-comportamiento-viejo`, al buzón).
- **Una columna nueva en un select corta una pasada si el código llega antes que la migración** (PostgREST responde
  42703). Se resolvió leyendo otra vez sin la columna; RO-02 ya pide la migración aplicada antes de `main`
  (`datos/select-columna-antes-de-migracion`, al buzón).
- **La skill `plataforma-datos` quedó atrás** (fuga de RO-01): dice que solo `src/lib/email/rutas.ts` escribe las
  propiedades `iapro_email_*`, y hoy solo las nombra el adaptador del CRM. Va como duda: en la nube no se edita
  `.claude/skills`.
- El email sigue en la URL de la lectura del contacto en HubSpot (3.ª tarea): issue pedido para leerlo por el cuerpo
  (`api/email-en-url-hubspot`). Las decisiones abiertas de la tanda van en un issue pedido de producto
  (`spec/decisiones-campana-correo-a`). El candado volvió a negar copiar `src` a un temporal (2 fugas de
  `comandos/candado-grep-carpeta`) y `estado.mjs pedido` volvió a rechazar la tanda (`tanda/pedido-en-integracion`,
  5.ª tarea). Al buzón también: el bloque de integración arregló un bloque cerrado sin regla que lo prevea, el diff por
  bloque de una tanda y dos avisos para `riesgo.mjs` (ruta borrada que n8n llama; migración pendiente).

### 2026-12-31 — Tarea #152 · Tanda: campaña de correo B · S2, asistencia en un clic y correos de la cita
**Contexto:** riesgo alto, tanda de 4 bloques (RF-64, RF-63, RN-26) más la integración; 5 gates verdes y 0 rojos,
el aprobador pidió otra vuelta una vez (bloque 2), bloques 3 y 4 cerrados PARCIAL y auditoría FALLA por un solo punto de
alcance que Sergio aceptó el 31-dic-2026 (DF-003); PR #185, ya en `dev`. Duró ~10,7 h y la fase de pruebas se llevó
~8,9 h (incluye un relevo de sesión en el bloque 4).
- **Una secuencia nueva salió con correos que el aviso de Brevo no reconoce.** `codigoCorreoDelEvento`
  (`src/lib/correos/secuencia-escritura.ts`) solo conoce `se-e<n>` y `s1-e<n>`: una queja, una baja o un rebote de
  `s2-e<n>` se acusaba sin escribir y no apagaba el consentimiento de marketing. Nadie buscó quién mide la etiqueta nueva
  (fuga de FA-51) y la spec dejó ese archivo fuera de la §4. Sergio lo mandó a la tanda C como RF-97 (#153); queda
  issue pedido para una prueba guardiana que lo vigile en la próxima secuencia (`spec/etiqueta-correo-sin-webhook`).
- **Criterios que acotan las líneas del diff no se podían cumplir** (bloques 1, 2 y 4): obligaban a copiar el marco HTML
  de los correos, a corregir un título con un `replace`, o dejaban roto el modelo PostgREST en memoria del test de
  integración (INT-1 · C12). En una tanda no hay camino para corregir la spec de un bloque en curso: el bloque queda
  PARCIAL aunque el código esté bien. Al buzón: `spec/criterio-de-diff-incumplible`; queda en captura
  `tanda/spec-de-bloque-sin-salida` (trae la prevención, no síntoma ni causa).
- **La pantalla `/cita/asistencia` hizo un botón secundario propio** en vez de `botonContorno` de
  `src/components/sitio/ui.tsx`, y la duración de la cita y las 72 h quedaron en dos archivos: 2 fugas de FA-125
  (`metodo/reutilizar-antes-de-crear`, 2.ª tarea con fuga). La skill `stack-app` solo nombra `src/components/funnel/ui.tsx`:
  va como duda, porque en la nube no se edita `.claude/skills`.
- **La marca de asistencia vive en `leads` (una por lead) y reagendar no la borra:** INT-1 la volvió marca por reunión
  comparándola con el inicio de la cita (`spec/asistencia-por-cita`). Las decisiones abiertas de la tanda (aviso de
  más de 72 h, marca tardía, clic tardío de otra reunión, asunto sin nombre ni empresa, textos que prometen un correo
  que no sale) van en un issue pedido de producto (`spec/decisiones-campana-correo-b`).
- Al buzón también: `String.replace` con texto del usuario interpreta `$'`, un PATCH de cierre sin condición de estado,
  un `timestamptz` que vuelve como filtro sin `encodeURIComponent`, el `select` mínimo en un PATCH, la garantía de «sin
  red» en un test de integración, `riesgo.mjs` que en una tanda compara contra gates de bloques viejos y dos rechazos
  del candado (regex con comillas en el revisor-seguridad; «.» en el auditor). El candado volvió a negar copiar `src` a
  un temporal (fuga de `comandos/candado-grep-carpeta`) y `estado.mjs pedido` volvió a rechazar la tanda
  (`tanda/pedido-en-integracion`, 6.ª tarea).

### 2026-12-31 — Tarea #173 · Demo cancelada: el negocio del CRM vuelve a «Lead»
**Contexto:** riesgo medio, una RF; 1 gate rojo y 1 verde, el aprobador pidió otra vuelta una vez, revisión con
1 cambio y 0 bloqueantes, auditoría PASA; PR #194. Duró ~14,4 h de reloj, pero ~13,5 h fueron espera de archivos
reservados por #151 y #152; el trabajo en sí, menos de 1 h.
- **Pruebas de integración de tandas anteriores fuera de la §4 dejaron el gate rojo** (3.ª tarea, después de #151 y
  #152): `src/lib/integracion-escritura.test.ts` e `integracion-seguimiento.test.ts` cuentan las salidas exactas que
  encola el webhook de Calendly y la spec solo miró `calendly-webhook.test.ts`. Costó la vuelta. Ya está en el buzón
  (`tests/pruebas-que-fijan-comportamiento-viejo`); en el proyecto va una fila del índice que nombra esas pruebas.
- **Una clave de salida fija por lead se traga el segundo ciclo** de cancelar y reagendar (`ignore-duplicates` la
  descarta y el negocio queda en Demo agendada). Se resolvió con la cita en la clave (prueba «#173 · C8» de
  `src/lib/salidas.test.ts`). Es la 2.ª tarea de la familia (#66: la clave `crm` depende de que el trigger toque
  `actualizado_en`): propuesta RO-08.
- **La cola no guarda el orden por lead si falla un movimiento** (`pasadaCrm` de `src/lib/salidas.ts`): ya estaba en
  `dev`, y la ida y vuelta Lead ↔ Demo agendada lo hace más probable. Issue pedido para la prueba
  (`api/cola-orden-por-lead`). Otro pedido suma `calendly-webhook.ts` y `crm-etapas.ts` a las reglas de riesgo
  (`factory/riesgo-lib-que-mueve-el-negocio`).
- RF-51 de la Spec no nombra la cancelación: solo la fila de §6.1 dice que el negocio vuelve a «Lead». Lo ajusta la
  sesión que pone al día la Spec; el índice lo apunta mientras tanto.
- Al buzón: el PATCH condicionado que toca 0 filas con `return=minimal` (la salida ya encolada sale igual) y un criterio
  de «ningún log con email» que no midió el log de respaldo existente. El candado volvió a negar un comando que nombraba
  `node_modules` y el guardia frenó un heredoc para editar tests (2 fugas de FA-135).

### 2026-12-31 — Tarea #148 · Falso rojo de `pnpm test` en Windows por el fin de línea
**Contexto:** pedido de «lección a código», sin riesgo asignado; dos bloqueos (spec y construcción) y una espera de
archivos reservados por #151. Sergio la sacó de la fábrica el 31-dic-2026 y la terminó a mano en el PR #196, porque
la entrega era modificar pruebas existentes y el candado no deja que ningún agente las toque. Duró ~39 h de reloj.
- **Un test que lee un archivo como texto y busca un salto de línea miente en Windows** (`core.autocrlf` deja el
  archivo en CRLF en el disco). Ya lo verifica `src/lib/fin-de-linea.test.ts` (en `dev` desde el PR #196). Al buzón
  (`tests/fin-de-linea-crlf`).
- **La spec quedó vieja con la mezcla de `dev`:** midió 12 lecturas, al construir eran 15 y al cerrar 17. Costó
  relanzar al redactor-spec. Al buzón (`spec/lista-medida-envejece-con-mezcla`); falta en `estado.mjs` un camino para
  volver a la spec (captura, sin datos para enviarla todavía).
- **El candado cerró los tests dos veces:** primero por la carpeta `.fabrica/tareas/79/` sin `estado.json` en `dev`
  (se arregló en el PR #184; suma a `factory/candado-sin-lista-de-tests`, ya enviada) y después porque lee todo
  `02-pruebas.md`, no solo su sección «Candado» (al buzón: `factory/candado-lee-todo-el-informe-de-pruebas`).
- Los comandos de un criterio que la ceguera veta (FA-137) tumbaron la spec dos veces; la regla local quedó en
  `docs/brain/reglas/comandos.md` (PR #168) y la spec rehecha la aplicó. El probador-rojo volvió a querer copiar `src`
  a un temporal (fuga de `comandos/candado-grep-carpeta`).

### 2026-12-31 — Tarea #153 · Tanda C de la campaña de correo: S3, S4 y el boletín mensual (RF-65, RF-66, RF-97, RN-27)
**Contexto:** tanda de 5 bloques, riesgo alto, auditoría PASA, PR #191 (ya en `dev`). El gate quedó rojo 2 de 9 veces
y el aprobador pidió otra vuelta 4 veces (bloques 1, 2 y 3). Duró ~4,9 h, de las que ~2,2 h fueron pruebas.
- **Una regla nueva dejó en rojo una prueba vieja fuera de la §4:** RN-27 saca de la baja a quien vuelve a marcar la
  casilla y `segmentos.test.ts` (RN-24 · C15, de #151) afirmaba lo contrario. Costó una vuelta. Suma a
  `tests/pruebas-que-fijan-comportamiento-viejo` (ya enviada; 4.ª tarea con gate rojo por esto).
- **Volver a un correo ya enviado repite la clave de la salida:** el supuesto «quien sale de la baja recibe S1 desde
  el correo 1» chocaba con la clave idempotente de la cola, que no mandaba nada y marcaba enviado. Costó otra vuelta;
  ahora se retoma en el paso siguiente. 3.ª tarea de `spec/clave-salida-depende-actualizado` (propuesta RO-08).
- **La guardiana del fin de línea (#148) llegó con la mezcla de `dev`** y dejó en rojo un test del bloque 1 en el
  bloque 2. Costó una vuelta. Al buzón (`tests/guardiana-nueva-tras-mezcla`).
- El formulario del pie marcaba la casilla obligatoria solo con `aria-invalid` (no se ve) y sus filas no llegaban a
  44 px. Costó una vuelta del bloque 3 (`ui/casilla-invalida-sin-marca-visible`).
- La spec vio antes de construir dos errores que la copia de S1 habría traído: el filtro `eq.activo` no saca a nadie
  de S2 a S4 tras un rebote y la baja se rotulaba como de SE. Los corrigió el bloque 4.
- Al buzón: la spec compuesta del bloque que no se rehace (`tanda/spec-de-bloque-sin-salida`, 2.ª tarea), `not.in`
  de PostgREST que descarta los nulos, la carrera entre buscar por email y el upsert, y la recepción que no puede
  comprobar sin git que la tanda anterior ya entró. El candado negó 5 comandos que nombraban `src` o `node_modules`
  (5 fugas de FA-135) y el guardia frenó dos rutas de solo lectura.
- Decisiones para Sergio: los códigos de S3 y del boletín (Spec y diseño no coinciden), los textos de los casos, la
  pausa sin enlace y volver a suscribir sin confirmar por correo (`spec/decisiones-campana-correo-c` y
  `spec/bolet-sin-doble-optin`, issues pedidos). Riesgo: `proyecto/riesgo-correo-marketing-sin-regla` (issue pedido).

### 2027-01-01 — Tarea #181 · Tanda D de la campaña de correo: el aviso cuando la copia de S1 se rinde (RF-96), a mitad de camino
**Contexto:** tanda de 2 bloques (RF-96 e INT-1), en pruebas al barrer; solo trae las capturas de recepción y specs
(~21 min hasta ahí, 0 vueltas, 0 gates). Lo que aprendan la construcción y la revisión no entra en este barrido.
- **La Spec nombra mal la cañería de avisos:** RF-96 dice que el aviso va en `src/lib/avisos.ts` «como RF-63», pero
  ese archivo es de la demo de escritura (RF-48) y el aviso de asistencia vive en `src/lib/correos/asistencia.ts`. La
  spec siguió a la Spec (supuesto S3); el índice apunta al archivo real (`spec/caneria-avisos`).
- **El texto del aviso no está en ningún documento** y «una sola vez por salida» se aparta de RO-08 (clave por
  evento). Manda la Spec; las dos van a Sergio (`spec/decisiones-campana-correo-d`, issue pedido).
- Para simular la caída del CRM en una integración, un 401 y no un 503: `hubspot.ts` reintenta el 503 con esperas
  reales y cambia el conteo (`tests/caida-crm-sin-reintento`). Los modelos en memoria de PostgREST obligaron a leer
  solo con filtros `eq.` (suma a `tests/modelo-supabase-en-memoria-copiado-por-tanda`).
- La skill `plataforma-automatizacion` no nombra los tipos de aviso de la cola (suma a `spec/skills-atrasadas`, duda
  para Sergio). La captura de la recepción quedó inválida por una firma con «ñ».

### 2027-01-01 — Tarea #161 · Tanda réplica A: la app lista para la réplica y el espejo del CRM (RF-92 a RF-95)
**Contexto:** tanda de 5 bloques (espejo del CRM, `commit` en la salud, la configuración en la salud, la suscripción
de Calendly al arrancar e integración), ~6 h (la mayor parte en pruebas, por rehacer las specs con las respuestas),
1 gate rojo, 1 vuelta extra del aprobador y auditoría FALLA por un choque entre specs. Ya está en `dev` (PR #211).
- **El choque de specs hermanas volvió:** RF-93 · C9 pedía `hubspot-crm.ts` intacto y RF-94 §4 ordenaba cambiarlo;
  el código estaba bien y se corrigió el criterio (be447e3). Al rehacer las specs con respuestas, los números de
  criterio se corrieron y la integración citaba números viejos (al buzón, `spec/respuestas-sin-renumerar`, 2.ª tarea).
- **La guardiana del fin de línea atrapó dos tests nuevos** del bloque 1 que leían texto sin normalizar: costó la
  vuelta 2 del bloque (fuga, `tests/fin-de-linea-crlf`).
- **Las skills quedaron atrás otra vez:** la app ahora usa el token de Calendly en cada arranque y lee el esquema de
  contactos de HubSpot, pero las skills dicen «una sola vez» y no nombran `crm.schemas.contacts.read` ni
  `src/instrumentation.ts` (fuga de RO-01, `spec/skills-atrasadas`, duda para Sergio).
- **El arranque escribe en la cuenta real de Calendly** en cualquier ambiente con token (decisión de Sergio); la
  barrera es no darle el token a `dev`. Tras el primer despliegue a `main`, revisar que no queden dos suscripciones.
  El riesgo de esos archivos y del SQL de `supabase/replica/` lo subió el juicio, no el script (issue pedido
  `factory/riesgo-replica-a-sin-regla`).
- Al buzón: la función de borde sin verificación de JWT solo se acepta en el proyecto de pruebas. Lo que Sergio
  respondió en el issue y todavía no dice la Spec va en `spec/decisiones-tanda-replica-a` (issue pedido).

### 2027-01-02 — Tarea #162 · Tanda réplica B: el runner, sus barreras, el navegador y el kit (RF-67 a RF-69, RF-73, RF-74, RF-82)
**Contexto:** tanda de 6 bloques, riesgo alto, auditoría PASA, PR #213 (ya en `dev`). 0 gates rojos en 10, el
aprobador pidió otra vuelta 4 veces (bloques 1, 3 y 6) y el bloque 5 se reabrió. ~7 h de trabajo (~3 h en pruebas),
más la espera tras la reapertura. 68 capturas válidas y 2 inválidas del probador-gate (sin los campos obligatorios).
- **Un tope por tiempo no detiene la tarea:** `Promise.race` corta la espera, pero la etapa cortada sigue viva y puede
  escribir después del resultado. Costó las vueltas del bloque 1 y del bloque 6 (se revisaba el corte antes de la
  espera y no después de cada `await`). Al buzón (`metodo/tope-de-tiempo-no-cancela-la-tarea`).
- **La limpieza de un camino de error usó la llamada sin tope** y se colgaba con un navegador mudo: costó la vuelta
  del bloque 3 (`metodo/tope-perdido-en-camino-de-limpieza`, al buzón). En el bloque 1, el arreglo copiado tal cual
  del pendiente (`a?.x === b`) metió una regresión con los dos valores `undefined`
  (`metodo/encadenamiento-opcional-en-comparacion-de-identidad`, al buzón), y el primer error guardado nombraba un
  paso que la etapa ya había atrapado (`metodo/atribuir-error-por-identidad`).
- **El gate no corría las pruebas de `replica/`** (node:test fuera de `src/`) hasta el bloque 5: los revisores y el
  aprobador las corrieron a mano en cada bloque. Ya lo verifica `gate.completo` con `pnpm replica:check`
  (`tests/replica-fuera-del-gate`); la parte de la fábrica va al buzón (`factory/gate-no-cubre-pruebas-fuera-de-src`).
- **La spec del bloque 5 pidió cambiar `factory.config.json`** sin llave: el bloque quedó PARCIAL, una sesión aparte
  lo cambió con el OK de Sergio en el chat (sin constancia en el repo) y el bloque se reabrió sin nada que construir
  (suma a `factory/spec-en-ruta-fija-del-candado`; al buzón `factory/config-fuera-del-candado-sin-constancia`).
- **Los secretos de `dev` viajan a la página para taparlos en la foto:** la deuda del aprobador del bloque 4 («mundo
  aislado o preguntar a Sergio») no llegó a la spec de integración y el enganche se construyó tal cual (2 fugas). El
  revisor de riesgo lo sostuvo en alto; la decisión va a Sergio (`secretos/runtime-evaluate-mundo-principal-con-terceros`
  y `factory/deuda-de-bloque-no-llega-a-la-spec-de-integracion`, al buzón).
- Al buzón también: la clave de Supabase que sigue una redirección, el filtro de host con punto final, la pestaña sin
  lista blanca de órdenes CDP y el servicio nuevo de Railway que el gate no ve. El candado negó `node -e` con `?` y
  `console.log`, y la copia de código al scratchpad para validar el rojo (fuga de `comandos/candado-grep-carpeta`).
- Decisiones para Sergio (`spec/decisiones-tanda-replica-b`, issue pedido): RN-28 y la lectura de production (RF-90),
  si la dirección del Supabase de pruebas es secreta, el celular en RF-82, la foto limpia y los datos del diseño y del
  plan de la réplica que ya no valen.

### 2027-01-02 — Tarea #186 · Decisión: pasar a la Spec las respuestas de la tanda A y confirmar sus 5 supuestos
**Contexto:** tarea de decisión, riesgo bajo, sin código, auditoría PASA, PR #215 (ya en `dev`). 0 gates rojos y 0
vueltas; ~5,3 h, de las que ~4,1 h fueron la recepción (bloqueó primero y se retomó).
- **Ya estaba hecho:** las respuestas y los supuestos entraron a la Spec 0.4.0 por el PR #214; la tarea solo lo
  comprobó (cita de FA-48, `metodo/premisa-medida`). Aun así pasó por el carril completo, con probador y 4 revisores
  sobre un diff sin código (suma a `factory/carril-cuenta-informes-fabrica`, 4 capturas).
- **Un issue de decisión con la etiqueta de disparo llega como tarea** sin nada que construir, y al cerrarla el PR
  quedó como borrador «[BLOQUEADO]» del bloqueo anterior (al buzón `factory/issue-decision-con-etiqueta-fabrica` y
  `director/pr-borrador-tras-desbloqueo`, 3.ª tarea).
- El candado leyó como comodín los `**` de las negritas de la Spec en un grep de Bash (suma a
  `factory/candado-regex-en-bash`); la respuesta vino sin el título «Respuestas» y se aplicó igual
  (`spec/respuestas-sin-titulo`).
