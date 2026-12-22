# Bibliotecario · tarea #106 (borrador para el barrido, no decide)
Rutas de captura: `aprendizajes/`. «buzón» = alcance factory o plataforma; viaja solo con síntoma, causa y prevención.

| ítem | firma | ¿existe? (o alias de) | destino propuesto | evidencia (captura:línea de código) |
|---|---|---|---|---|
| seguridad-01 · aprobador-01 · riesgo-01 | ui/tercero-antes-de-consentimiento, spec/youtube-en-politica-privacidad, factory/riesgo-host-tercero-antes-del-consentimiento | alias de spec/decisiones-tanda-b-escritura (incluye legal-sin-proveedor-de-embed; bitácora 2026-12-16) | sumar ocurrencia al issue ya pedido; la miniatura antes del clic es dato nuevo para Sergio (bitácora) | 05-revisor-seguridad:`VideoYoutube.tsx:55`; 06-aprobador:`privacidad.md:46` |
| redactor-01 | spec/miniatura-youtube-antes-del-clic | nueva; choque RF-56 contra RN-22, mismo tema que la fila anterior | misma ocurrencia; Duda para Sergio | 01-redactor-spec:`Spec v0_4_0:344` |
| redactor-02 | spec/fuente-textos-escritura-videos | alias de tests/textos-tal-cual-dos-fuentes (la bitácora pide RO si se repite en otra tarea: se cumple) | propuesta RO y corregir `reglas-proyecto` §Textos (carril reglas) | 01-redactor-spec:`escritura.test.ts:46` |
| redactor-03 | ui/marca-encabezado-oferta-escritura | alias de spec/decisiones-tanda-b-escritura (encabezado-oferta-escritura) | solo ocurrencia | 01-redactor-spec:`SiteHeader.tsx:55` |
| redactor-04 | factory/redactor-sin-bash-para-verifica | alias de factory/redactor-sin-shell | ocurrencia; ahora trae síntoma y prevención, falta causa: aún no va al buzón | 01-redactor-spec:`spec-factory/SKILL.md` |
| probador-rojo-01 | test/modulo-inexistente-import-en-el-caso | alias de tests/rojo-por-modulo-inexistente | solo ocurrencia | 02-probador-rojo (sin ruta) |
| probador-rojo-02 | factory/heredoc-para-escribir-tests | alias de comandos/escribir-con-write-edit; ya lo dice FA-135 | ocurrencia y FUGA | 02-probador-rojo:`fabrica/referencia.md:145` |
| constructor-01 · gate-01 · auditor-02 | ui/og-image-metadatabase (+ -railway, ui/metadatabase-sin-definir) | nueva (una sola firma) | bitácora; buzón plataforma:nextjs (constructor-01 completo) | 08-auditor:`videos/page.tsx:12` |
| constructor-02 | metodo/reutilizar-antes-de-crear | existe | cita (regla aplicada) | 03-constructor:`escritura-videos.ts` |
| constructor-03 | ui/prop-opcional-sin-cambiar-html | nueva | captura | 03-constructor (sin ruta) |
| constructor-04 | factory/candado-no-se-rodea | alias de factory/no-se-rodea-el-candado | cita | 03-constructor (sin ruta) |
| revisor-codigo-01 | tests/valor-configurable-fijado | nueva | bitácora y candidata a código: al pegar el ID el gate queda rojo; buzón sin síntoma: no viaja | 05-revisor-codigo:`escritura.test.ts:328` (RF-56 · C2 exige `""`) |
| revisor-codigo-02 | ui/opengraph-se-reemplaza-entero | nueva | bitácora (plataforma:nextjs, sin síntoma: no viaja) | 05-revisor-codigo:`videos/page.tsx:15` |
| seguridad-02 | entorno/url-env-en-build | nueva (cercana a nextjs/variable-publica-en-constante-de-modulo, distinta) | bitácora; buzón (completa) | 05-revisor-seguridad:`videos/page.tsx:12` |
| seguridad-03 | ui/entrada-saneada-antes-de-url | alias de ui/utm-lista-blanca-enlace-externo | cita | 05-revisor-seguridad:`escritura-videos.ts:37` |
| revisor-ui-01 | factory/secciones-skill-ui | nueva; confirmado: `revisor-ui.md:28-29` cita §Innegociables y §Móvil, que `stack-app` no tiene | en la copia no se toca el agente; buzón si se completa; agregar las secciones a `stack-app` (carril reglas) | 05-revisor-ui:`stack-app/SKILL.md` |
| revisor-ui-02 · revisor-ux-01 | ui/foco-sobre-imagen | nueva (2 agentes, 1 tarea) | bitácora | 05-revisor-ui:`VideoYoutube.tsx:49` |
| riesgo-02 | factory/riesgo-variable-al-compilar | nueva (plataforma:railway) | buzón (completa); relacionada con url-env-en-build | 07-revisor-riesgo:`videos/page.tsx:9` |
| auditor-01 | tests/medicion-375-cdp | nueva (cercana a metodo/criterio-visual-no-medible, enviada) | bitácora; el agente no se edita en la copia; sin causa: no viaja | 08-auditor (sin ruta) |
| auditor-03 | factory/auditor-mide-gate | alias de metodo/auditor-mide-gate | cita | 08-auditor (sin ruta) |

## Capturas inválidas
- `09-director.json` (sin commit al revisarla): `items[0].resumen` tiene 394 caracteres (máx. 200). Se salta. Si se acorta, su ítem (spec/host-externo-vs-privacidad) va a la primera fila.

## `lecturas.no_encontrado`
- 00: cómo forzar `utm_content=videos` con `enlacePruebaEscritura`; número de issue de la tanda C.
- 01: de qué documento salen los textos de /escritura/videos (hallado: `docs/embudo-escritura/04-prompts-v0.md` §5) → corregir skill y pregunta de batería.
- 03: si Next 16 falla el build sin `metadataBase` (hallado en `resolve-url.js`: solo avisa).
- 05 seguridad: si YouTube figura en la política de privacidad (no figura: `content/legal/privacidad.md:46`).
- 05 ui: dónde están §Innegociables y §Móvil de `stack-app` (no existen).
