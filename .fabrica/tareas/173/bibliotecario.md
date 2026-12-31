# #173 · borrador para el barrido (no es una decisión)

Copia instalada (`es_fabrica: false`): lo de alcance factory o plataforma va al buzón, nunca a un archivo de la fábrica. Capturas: `aprendizajes/`.

| ítem | firma propuesta | ¿existe? (o alias de) | destino propuesto | evidencia (captura:línea) |
|---|---|---|---|---|
| Pruebas de integración de otras tandas fuera de §4: gate rojo, 1 vuelta (redactor 05, probador-v2 01, constructor 02, gate 01-02, aprobador 01, director 01) | `spec/pruebas-integracion-fuera-de-alcance` y 5 variantes | alias de `tests/pruebas-que-fijan-comportamiento-viejo` (ya `enviada`, #151) | 1 bitácora + sumar la ocurrencia; sin pedido nuevo al buzón | 01-redactor-spec:105; 02-probador-rojo-vuelta2:18; 03-constructor-vuelta1:43; 04-probador-gate-vuelta1:21,37; 06-aprobador-vuelta1:29; 09-director:21 |
| La clave fija por lead se traga el segundo ciclo de cancelar y reagendar (recepción 01, redactor 01) | `api/clave-salida-por-ciclo` (alias `api/clave-repetida-ciclo`, `spec/clave-salida-por-ciclo`) | nueva; cercana a RO-06, que pide una clave que absorba la repetición pero no habla de ciclos | bitácora; resuelto con prueba (#173 · C8). RO si se repite | 00-recepcion:36; 01-redactor-spec:28 |
| «Por el camino que ya existe» no movía un negocio ya creado (redactor 02) | `spec/premisa-camino-existente` | alias de `metodo/premisa-medida` (cita de FA-48, la spec la midió) | registro | 01-redactor-spec:50 |
| Encolar antes del PATCH (redactor 03, constructor v1 01, auditor 02) | `api/encolar-antes-del-dato` y variantes | alias de `api/reintento-efecto-tras-escritura-condicionante` (RO-06) | registro: citas de RO-06 | 01-redactor-spec:70; 03-constructor-vuelta1:27; 08-auditor-ciego:49 |
| PATCH que toca 0 filas y responde 204: la salida sale igual (seguridad 02) | `api/encolar-antes-patch-0-filas` | nueva; pariente de `api/postgrest-return-representation-con-select` | buzón (`plataforma:supabase`; trae síntoma, causa y prevención) | 05-revisor-seguridad-vuelta2:50 |
| La cola no guarda el orden por lead si falla un movimiento (código 01, aprobador v2 01, riesgo 02) | `api/cola-orden-por-lead` (alias `tests/orden-de-cola-con-fallo`, `salidas/mover-negocio-sin-orden-por-lead`, `factory/descarte-media-razon-parcial`) | nueva; no hay regla | bitácora + issue pedido `aprendizaje-a-codigo` (prueba en `salidas.test.ts`); el defecto ya estaba en `dev` | 05-revisor-codigo-vuelta2:25; 06-aprobador-vuelta2:23; 07-revisor-riesgo:41 |
| `riesgo.reglas_proyecto` no cubre `calendly-webhook.ts`, `conversion.ts`, `crm-etapas.ts` (riesgo 01) | `factory/riesgo-lib-encola-salidas` | alias de `factory/riesgo-lib-que-encola-salidas` | su issue pedido nombra otros 3 archivos: pedido nuevo con otra clave para estos | 07-revisor-riesgo:21 |
| Criterio «ningún log con email» choca con el log de respaldo (auditor 01, probador 01) | `spec/criterio-log-sin-medir-respaldo` (alias `spec/criterio-choca-con-log-existente`) | nueva | buzón (factory; trae síntoma, causa y prevención) | 08-auditor-ciego:26; 02-probador-rojo:16 |
| Gate rojo fuera del diff causado por la tarea no es «falla ajena» (aprobador 02) | `factory/gate-rojo-fuera-del-diff-causado-por-la-tarea` | nueva | registro en `captura`; no viaja: sin síntoma ni causa | 06-aprobador-vuelta1:51 |
| RF-51 no nombra la cancelación; solo la fila de §6.1 (redactor 04) | `spec/rf51-sin-cancelacion` | nueva | bitácora; issue pedido `decision-de-producto` solo si el barrido lo juzga | 01-redactor-spec:86 |
| Candado: comando con `node_modules` (probador v2 02) | `comandos/candado-por-carpeta-nombrada` | alias de `comandos/candado-grep-carpeta` (`enviada`) | registro: fuga | 02-probador-rojo-vuelta2:33 |
| Heredoc para editar tests (probador 02) | `comandos/heredoc-para-escribir-archivos` | alias de `comandos/escribir-con-write-edit` (FA-135) | registro: fuga | 02-probador-rojo:30 |
| Medir antes de cambiar en la vuelta 2 (constructor v2 01) | `vuelta/medir-antes-de-cambiar` | alias de `metodo/premisa-medida` | registro: cita | 03-constructor-vuelta2:20 |
| Las pruebas las ajusta la etapa 2, no el constructor (constructor v2 02) | `candado/tests-de-otra-etapa` | alias de `factory/no-se-rodea-el-candado` | registro: cita | 03-constructor-vuelta2:36 |
| Clave con id de cita sin dato personal; fetch simulado sin producción (seguridad 01 y 03) | `api/clave-salida-sin-dato-personal`, `tests/fetch-simulado-sin-produccion` | la 2.ª, alias de `tests/integracion-sin-red`; la 1.ª, nueva | registro: citas | 05-revisor-seguridad-vuelta2:31,70 |
| Rojo medido antes de construir (probador 03) | `tests/rojo-medido` | sin lección | ninguno | 02-probador-rojo:45 |

**Capturas inválidas:** ninguna según `validarCaptura` (`scripts/fabrica/recolectar-senales.mjs`). Contra el esquema estricto hay desvíos que no las descartan: `FA-*`/`DF-*` en `reglas_relacionadas`, resúmenes de más de 200 caracteres, `destino_sugerido` «issue» y «skill», e id `aprobador-v2-01`.

**`lecturas.no_encontrado`** (candidatas a índice o pregunta de la batería):
- Qué se decidió en el #100 sobre el negocio al cancelar: estaba en la Spec §6.1, línea 296 (00-recepcion:27).
- Qué otras pruebas fijan las salidas del webhook de Calendly: `src/lib/integracion-*.test.ts` (03-constructor-vuelta1:18).
- Si la cola garantiza el orden por lead: no, ver `pasadaCrm` en `src/lib/salidas.ts` (05-revisor-codigo-vuelta2:17).
- Si DF-063 («falla ajena») aplica cuando el rojo lo causa la propia tarea: no está escrito (06-aprobador-vuelta1:20).
