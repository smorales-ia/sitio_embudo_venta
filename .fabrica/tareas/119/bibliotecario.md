# Bibliotecario · modo tarea · issue #119 (borrador para el barrido, no es una decisión)

Copia (`es_fabrica: false`): lo de alcance `factory` o `plataforma:*` va al buzón de salida, sin propuesta. 16 capturas, 28 ítems.

| Ítem(s) | Firma propuesta | ¿Existe? (o alias de) | Destino propuesto | Evidencia |
|---|---|---|---|---|
| revisor-codigo v1-01 y v2-01, aprobador v1-01 y v2-01, revisor-riesgo-02, director-01, constructor v2-01 y v2-02 | `tests/expresion-n8n-sin-compilar` (alias: `tests/expresion-n8n-sin-evaluar`, `n8n/expresion-no-compila-pasa-en-verde`, `api/n8n-expresion-doble-escape-en-json`, `tests/subcadena-no-prueba-que-compile`) | Nueva. Pariente, no alias, de `n8n/jscode-escapado-sin-terminal` (#66, jsCode y no `={{ }}`) | 1 vuelta del aprobador → bitácora; verificable ⇒ issue pedido `aprendizaje-a-codigo` (caso en `src/lib/n8n-sin-negocio.test.ts` que compile cada `={{ }}`); `plataforma:n8n` ⇒ buzón. constructor v2-01 trae `fuga: true` sin regla previa: revisar en el barrido | `06-aprobador-vuelta1.json:26`, `05-revisor-codigo-vuelta1.json:26`, `09-director.json:17`, `03-constructor-vuelta2.json:21` |
| constructor v2-03, aprobador v1-02 | `metodo/probar-camino-de-error-antes-de-publicar` (alias `metodo/flujo-n8n-probar-rama-error`) | Nueva | Bitácora (junto a la de arriba); `plataforma:n8n` ⇒ buzón | `03-constructor-vuelta2.json:48`, `06-aprobador-vuelta1.json:48` |
| redactor-spec-03, aprobador v2-02, auditor-03, redactor-spec-01 | `brain/ping-supabase-desactualizado` (alias `brain/supabase-despierto-cron-hosting`, `brain/skill-datos-cron-supabase-viejo`, `spec/rf-33-tbd-15-ping-en-n8n`) | Nueva | Spec RF-33/TBD-15 ⇒ issue pedido `decision-de-producto`; skills `plataforma-datos:23` y `plataforma-automatizacion:82` ⇒ carril reglas `[.claude]`; `docs/decisiones-equipo.md:67` ⇒ Duda | `06-aprobador-vuelta2.json:44`, `08-auditor-ciego.json:63`, `01-redactor-spec.json:31` |
| redactor-spec-02 | `brain/vitest-include-src` | Nueva | Carril reglas `[.claude]`: `stack-app:72` dice `src/lib/*.test.ts`; `vitest.config.mts:10` incluye `src/**/*.test.ts` | `01-redactor-spec.json:46` |
| recepcion-01 | `spec/rf-33-salud-no-indexada` | Nueva | `[índice]`: `docs/brain/INDICE.md` no nombra `/api/salud` (0 coincidencias) + pregunta de batería | `00-recepcion.json:31` |
| recepcion-02 | `brain/supabase-despierto-texto-y-destino` | Nueva | Dato fechado (carril registro): `infra-y-cuentas.md:46` ya dice «Resume project»; confirmar el texto del modelo | `00-recepcion.json:45` |
| revisor-riesgo-01 | `api/codigo-http-ruta-salud` | Nueva | `plataforma:railway` ⇒ buzón; además dato a verificar: ¿healthcheck del panel en `/api/salud`? | `07-revisor-riesgo.json:28` |
| revisor-seguridad v1-02 | `comandos/guardia-bloquea-ruta-scratchpad` | Alias probable de `comandos/guardia-nombre-cli-en-patron` (`enviada`) | Solo suma ocurrencia | `05-revisor-seguridad-vuelta1.json:49` |
| auditor-02 | `comandos/node-e-bloqueado-usar-script` | Nueva | `factory` ⇒ buzón (choca con `docs/brain/reglas/comandos.md:13`, que propone `node -e`: revisar) | `08-auditor-ciego.json:45` |
| probador-gate v1-01 | `comandos/temporal-fuera-de-tarea` | Nueva | `factory` ⇒ buzón | `04-probador-gate-vuelta1.json:25` |
| auditor-04 | `factory/agentes-sobre-60-lineas` | Nueva | `factory` ⇒ buzón (archivos del manifiesto: sin propuesta local) | `08-auditor-ciego.json:82` |
| revisor-seguridad v2-02, auditor-01 | `tests/guardia-n8n-excluye-tests` (alias `tests/host-api-en-test-no-es-llamada`) | Nueva | Captura; candidata a una línea `[.claude]` en `plataforma-automatizacion` si se repite | `05-revisor-seguridad-vuelta2.json:50`, `08-auditor-ciego.json:25` |
| constructor v1-03 | `tests/subcadena-prohibida-atrapa-dominio-vecino` | Nueva | Captura | `03-constructor-vuelta1.json:54` |
| constructor v1-01 | `metodo/reutilizar-antes-de-crear` | Existe (`captura`) | Suma cita (`regla_aplicada`) | `03-constructor-vuelta1.json:26` |
| constructor v1-02, revisor-seguridad v1-01 y v2-01 | `api/n8n-avisa-por-salida-de-error`, `n8n/workflow-sin-credenciales-ni-cuerpo` | Nuevas, `regla_aplicada` (RN-15, innegociable 5) | Cita; sin fuga | `03-constructor-vuelta1.json:40`, `05-revisor-seguridad-vuelta1.json:29` |
| redactor-spec-04, probador-rojo-01 | `spec/respuestas-aplicadas-supabase-despierto`, `tests/rojo-supabase-despierto` | Nuevas | Ninguno (registro de la tarea; la decisión de Sergio ya está en `estado.json`) | `01-redactor-spec.json:79`, `02-probador-rojo.json:18` |

**Capturas inválidas:** ninguna (las 16 parsean, `version` 3). `04-probador-gate-vuelta2.json` no trae ítems.

**`lecturas.no_encontrado`** (cada uno ⇒ corrección del índice o del tema + pregunta de batería, carril reglas):
- `00-recepcion.json`: dónde está `GET /api/salud` y `supabase-despierto` → `INDICE.md` no los nombra; estaba en `infra-y-cuentas.md` §3 y RF-33.
- `01-redactor-spec.json` y `07-revisor-riesgo.json`: si el hosting tiene un healthcheck en `/api/salud` → no hallado en el brain.
- `03-constructor-vuelta1.json`: botones exactos de Railway para apagar un servicio cron → no hallado.
- `05-revisor-codigo-vuelta1.json` y `06-aprobador-vuelta1.json`: cómo va un salto de línea en una expresión `={{ }}` de n8n en JSON → no está en `plataforma-automatizacion` ni en `infra/n8n/README.md`.
