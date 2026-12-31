# Bibliotecario · tarea #125 (borrador para el barrido, no es una decisión)

Rutas de captura: `aprendizajes/<archivo>.json`. «rv» = revisor-codigo, «apr» = aprobador, b = bloque, v = vuelta.

| ítem (firma capturada) | firma propuesta | ¿existe? / alias de | destino propuesto | evidencia |
|---|---|---|---|---|
| reintento pierde el negocio (vuelta extra en b2) | api/reintento-efecto-tras-escritura-condicionante (alias: api/reintento-pierde-efecto, tests/reintento-tras-fallo-a-mitad-de-camino) | nueva; vecina de RO-04, no la cubre | RO candidata en `docs/brain/reglas/salidas.md` (severidad alta, negocio que no se deshace); si no, bitácora | 06-aprobador-bloque2-vuelta1:27, 05-revisor-codigo-bloque2-vuelta1:21, 02-probador-rojo-bloque2-vuelta2:21 |
| spec/etapa-escrita-por-conversion-no-por-intento | la de arriba | nota de la misma corrección | sin texto propio | 06-aprobador-bloque2-vuelta1:52 |
| spec/rf51-negocio-sin-demo | spec/respuestas-fuera-de-la-spec | alias | issue pedido `decision-de-producto` ya existente de la firma (sumar RF-55 · P2) | 01-redactor-spec-RF-55:53 |
| spec/diseno-viejo-tras-respuesta-producto · spec/comentario-fuera-de-alcance | spec/respuestas-fuera-de-la-spec (diseño §9.1) · metodo/comentario-desactualizado-al-ampliar-log (comentario de gracias) | alias propuestos (el segundo, por cercanía) | bitácora; el comentario falso de `src/app/escritura/gracias/page.tsx:15` sigue sin dueño | 06-aprobador-bloque1-vuelta1:75, 05-revisor-codigo-bloque1-vuelta1:22 |
| spec/estado-spec-fuera-de-la-tanda (2) | spec/estado-rf-al-construir | alias (issue #51) | sumar ocurrencia (RF-54, RF-55, RN-21) | 01-redactor-spec-RN-21:42 y :58 |
| spec/respuestas-hermanas-del-bloque | tanda/choque-entre-specs-hermanas | alias (enviada) | sumar ocurrencia | 01-redactor-spec-RN-21:76 |
| spec/conversion-clave-negocio-compartida · api/salida-creacion-etapa-vieja | api/clave-negocio-compartida-etapa-vieja | nueva (el `clave` único está en la skill plataforma-automatizacion, no este borde) | issue pedido `decision-de-producto` (o bitácora como deuda) | 01-redactor-spec-RF-55:35, 05-revisor-codigo-bloque2-vuelta2:19 |
| spec/token-saas-sin-contraste-email | secretos/token-de-lead-sin-contraste-email | nueva | issue pedido `decision-de-producto`: ¿contrastar el correo con el token? | 06-aprobador-bloque2-vuelta1:74 |
| spec/respuesta-dato-que-decide | la misma | nueva | captura / bitácora | 01-redactor-spec-RF-55:69 |
| spec/conversion-ro04 (cita RO-04) | api/escritura-irreversible-sin-rastro | existe (RO-04) | sumar cita | 01-redactor-spec-RF-55:84 |
| spec/orden-activacion-webhook-vs-legal | la misma | nueva; el principio está en CLAUDE.md §Innegociables 1 | captura | 01-redactor-spec-RN-21:26 |
| tests/pruebas-que-fijan-comportamiento-viejo | la misma (alias: spec/pruebas-viejas-que-fijan-comportamiento) | nueva | captura (se aplicó bien) | 02-probador-rojo-bloque1:18 |
| tests/integracion-sin-rojo | tests/integracion-nace-verde | alias (enviada) | sumar ocurrencia | 02-probador-rojo-bloque3:18 |
| comandos/candado-carpeta-src (cita) | comandos/candado-grep-carpeta | alias (enviada) | sumar cita | 02-probador-rojo-bloque3:35 |
| tests/barrido-final-sobre-registro-vaciado | tests/guardian-logs-parcial | alias (enviada) | sumar ocurrencia | 05-revisor-codigo-bloque3-vuelta1:19 |
| metodo/criterio-sin-test-se-corre-literal (cita) | factory/aprobador-verifica-cn-con-grep-de-la-spec | alias ya registrado (enviada) | sumar cita | 06-aprobador-bloque1-vuelta1:27 |
| tests/forma-token-duplicada-navegador-servidor | secretos/forma-de-token-duplicada | nueva | bitácora; verificable con una prueba que compare ambas formas | 06-aprobador-bloque1-vuelta1:52 |
| factory/riesgo-escritura-irreversible-sin-regla (crítica) | la misma | nueva; cercana a factory/riesgo-escritura-supabase (código) | issue pedido `aprendizaje-a-codigo`: `riesgo.reglas_proyecto` para `src/app/api/conversion/**` y `src/lib/conversion.ts` | 07-revisor-riesgo:20 |
| factory/riesgo-webhook-secreto-nuevo | factory/riesgo-webhook-y-script-externo | alias (issue pedido) | sumar ocurrencia | 07-revisor-riesgo:42 |

## Lecturas no encontradas
- `01-redactor-spec-RF-55:27`: `lead_por_email` no devuelve `crm_negocio_id` (hallado en la migración); candidato a la batería ciega.
- De capturas inválidas: `00-recepcion:21` (dónde se prueba `firma.ts`; hoy existe `src/lib/firma.test.ts`) y `01-redactor-spec-RF-54:30` (qué `utm_*` llevan gracias y descarte).

## Capturas inválidas (esquema; saltadas)
- `resumen` > 200: 01-redactor-spec-INT-1, 01-redactor-spec-RF-54, 02-probador-rojo-bloque2, 03-constructor (b1, b2 v1, b2 v2, b3), 05-revisor-seguridad (b1, b2 v1, b2 v2, b3), 06-aprobador (b2 v2, b3), 08-auditor-ciego, 09-director.
- Además: 00-recepcion sin `issue`; 04-probador-gate-vuelta2 `confianza: alta`; 03-constructor-b2-v2 `destino_sugerido` con una ruta; `reglas_relacionadas` con DF/FA en 06-aprobador-b3 y 09-director.
- Se pierde de ellas y conviene que el barrido lo mire: spec/estado-desactualizado (INT-1:25), factory/tanda-estado-spec (INT-1:64), estado/pedido-fase-integracion (09-director:17), factory/candado-grep-sobre-carpeta (08-auditor-ciego:63), comandos/test-hooks-en-segundo-plano (04-gate-v2:22), codigo/efecto-idempotente-antes-del-dato (03-b2-v2:22, refuerza la primera fila).
