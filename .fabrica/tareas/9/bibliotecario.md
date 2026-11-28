# Bibliotecario · tarea 9 (borrador para el barrido, no es decisión)
Registro `.fabrica/aprendizajes/registro.json` aún no existe: ninguna firma tiene antecedente. 13 capturas válidas, 31 ítems; solo los que piden destino (sin «ninguno»):

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01, redactor-spec-01, revisor-codigo-01, revisor-seguridad-03, aprobador-01, revisor-riesgo-03, auditor-ciego-01, director-02 | spec/skills-atrasadas-* (8 alias de una sola lección: skills atrasadas vs Spec 0.2.0) | no | RO + línea en skills plataforma-datos / stack-app / plataforma-automatizacion; costo alto (5 agentes, vuelta 1) → carril reglas, botón de Sergio | 01-redactor-spec.json (RNF-02, Spec l.145); 08-auditor-ciego.json |
| redactor-spec-02 | spec/skill-automatizacion-tbd07 | no | mismo PR de skills (TBD-07 retirada) | 01-redactor-spec.json:Spec l.163 |
| recepcion-02 | spec/plantillas-ruta-conflicto | no | ampliar reglas-proyecto (plantillas en `src/content/recordatorios.ts`) | 00-recepcion.json (Spec l.127) |
| recepcion-03, aprobador-02 | spec/varias-rf-sin-tanda (alias factory/varias-rf-sin-tanda) | no | bitácora; pregunta a Sergio (issue decision-de-producto) | 01-spec.md:155 |
| redactor-spec-03/04/05 | spec/rf-suscripcion-calendly · plantilla-sin-nombre · contrato-hmac-n8n | no | issue pedido decision-de-producto (P2–P4); HMAC fijado en 01-spec.md §6 S1/S2 para RF-28 | 01-redactor-spec.json |
| revisor-riesgo-01 | factory/riesgo-webhook-y-script-externo (alcance proyecto) | no | check: reglas_proyecto en `factory.config.json` (alto para `scripts/*.mjs` externo y `src/lib/firma*`); issue pedido aprendizaje-a-codigo | 07-riesgo.json; riesgo.mjs «medio» |
| revisor-riesgo-02 | api/hubspot-propiedad-nueva-sin-verificar | no | paso de Sergio (verificar 7 propiedades `iapro_cita_*`/`iapro_recordatorio_*` en HubSpot) → Duda | 07-revisor-riesgo.json |
| revisor-seguridad-05 | api/webhook-firma-cuerpo-crudo (plataforma:calendly) | no | línea en skill plataforma-automatizacion (firma sobre cuerpo crudo) | 05-revisor-seguridad-vuelta1.json |
| revisor-seguridad-04 | secretos/token-de-una-vez-permanente | no | bitácora | 05-revisor-seguridad-vuelta1.json |
| auditor-ciego-02 | tests/parametro-sin-usar-fetch-simulado | no | bitácora | 08-auditor-ciego.json |
| redactor-spec-07 | tests/hora-chile-tz-utc | no | bitácora | 01-redactor-spec.json |
| constructor-01 | api/get-dinamico-cache-components | no | bitácora (ya cubierto por `pnpm build`) | 03-constructor-vuelta1.json (build: ƒ) |
| constructor-02 | secretos/nombre-variable-solo-en-route | no | check por grep (C24) → issue pedido aprendizaje-a-codigo | 03-constructor-vuelta1.json |
| FÁBRICA (buzón, no se edita aquí): revisor-seguridad-01 factory/candado-grep-carpeta; revisor-seguridad-02, constructor-04 factory/claude-md-ausente (alias claude-md-raiz-ausente); redactor-spec-06 factory/redactor-sin-shell; auditor-ciego-03 factory/ceguera-test-d-carpeta | | no | Si es copia: buzón de salida/enviada; si es la fábrica: PR de reglas | 05-revisor-seguridad-vuelta1.json; 08-auditor-ciego.json |
| director-01 | reanudador/retoma-revision-al-dia | no | solo registro, sin propuesta |  09-director.json |

Sin destino (solo sumar ocurrencia): probador-rojo-01, constructor-03, revisor-ux-01, aprobador-03, auditor-ciego-04.

## Capturas inválidas
Ninguna detectada (JSON legible; esquema no validado campo a campo).

## lecturas.no_encontrado
- `CLAUDE.md` raíz no existe (solo `.claude/hooks/CLAUDE.md`), reportado por 5 agentes → corrección del índice/prompts; pregunta candidata de batería.
- Nº de issue de RF-28 (00-recepcion.json); esquema HMAC de n8n y RF de `calendly-suscribir` (01-redactor-spec.json, hallado en 01-spec.md S1/S2).
- Choque «gana la skill» vs Spec (08-auditor-ciego.json): sin regla escrita para ese caso.
