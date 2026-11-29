# Bibliotecario · tarea #8 (borrador para el barrido, no decide)

Copia (`es_fabrica: false`); `.fabrica/aprendizajes/registro.json` no existe: toda firma es nueva. Costo: `recolectar-senales.mjs tarea 8` en el barrido. Lo de alcance `factory` va al buzón (firma `enviada`), sin propuesta local.

| ítem | firma | ¿existe? (alias) | destino propuesto | evidencia |
|---|---|---|---|---|
| aprobador-01, director-03a, constructor-03 | factory/dependencia-sin-mezclar-en-integracion | nueva (alias: director-03 «desbloqueo-con-dependencia», constructor-03 `ce1-commit-heredado`, director-01 `confirmar-spec-en-integracion`) | buzón; costo alto (CE1 en falla) | 06-aprobador:aprobador-01; 09-director:director-01/03 |
| redactor-spec-01, revisor-seguridad-04, aprobador-02, auditor-ciego-01 | spec/llamadas-hubspot-por-lead | nueva; 4 capturas ⇒ ≥2 ocurrencias | `[.claude]` plataforma-datos SKILL.md:18 «3 veces» → «hasta 4 (contacto, preguntas, celular, agendado)»; ya se corrigió `lead.ts:80` | 01-redactor-spec:46-49; Spec v0_2_0:66 |
| redactor-spec-02 | spec/estado-rf-al-construir | nueva | issue pedido `decision-de-producto`: ¿quién pasa una RF a «construido»? | 01-redactor-spec:68-70 |
| recepcion-01 | spec/version-en-rama | nueva | `[índice]` spec-mapa dice en qué rama está vigente | 00-recepcion:45 |
| revisor-seguridad-05, director-02(a), revisor-riesgo nf | brain/claude-md-ausente | nueva; 5 capturas no hallan `CLAUDE.md` raíz | Duda para Sergio (crear `CLAUDE.md` raíz, carril reglas); lado fábrica al buzón | 05-rev-seg:92-99; 09-director |
| revisor-ux-01 | factory/regla-d-sin-seccion | nueva | buzón (agentes citan «Regla D», la skill no la tiene; FA-143: va a skill de proyecto, decisión de Sergio) | 05-revisor-ux |
| revisor-seguridad-02, constructor-04, revisor-seguridad-03 | comandos/candado-… | alias de FA-135 (reglas.md:25) | fuga de FA-135; buzón si no está cubierto | 05-rev-seg-02; 03-constructor-04 |
| revisor-ui-02, director-02(b) | director/revisor-no-reescribe-informe-viejo | nueva (2 capturas) | buzón | 05-revisor-ui:02; 09-director |
| director-03(b) | director/pr-borrador-tras-desbloqueo | nueva | buzón | 09-director |
| auditor-ciego-02, -03 | metodo/criterio-visual-no-medible · comandos/test-hooks-lento | nuevas | buzón (-03: 331 s) | 08-auditor-ciego |
| revisor-riesgo-01 | factory/riesgo-escritura-hubspot-desde-componente | nueva | captura (script y juicio coinciden) | 07-revisor-riesgo |
| redactor-spec-03, constructor-02 | metodo/premisa-* | alias FA-48 (reglas.md:48) | cita de FA-48 | 01:83-86; 03:42 |
| constructor-01, revisor-ui-01 | metodo/reutilizar-antes-de-crear | alias FA-125 (reglas.md:63) | cita de FA-125 | 03:27; 05-revisor-ui |
| revisor-seguridad-01 | secretos/hubspot-solo-servidor | ya en plataforma-datos §Token | cita; grep candidato a `aprendizaje-a-codigo` si se repite | 05-rev-seg:41-48 |
| probador-01, revisor-01 | tests/criterio-ya-cumplido · metodo/tipo-redundante | nuevas | captura (baja) | 02-probador-rojo; 05-revisor-codigo |

## Capturas inválidas (se saltan)
- `05-revisor-ux-vuelta1.json`: faltan `modelo` válido/`lecturas` mal formadas; sus datos solo de referencia.
- `09-director.json`: ids repetidos (director-02 y -03 dos veces), `donde_busco` texto en vez de lista, `resumen` > 200.
- `03-constructor-vuelta1.json`: `no_encontrado` es lista de textos, no de objetos.

## lecturas.no_encontrado
- Spec 0.2.0 en qué rama (00-recepcion) → índice + pregunta de batería (`ambito: spec`).
- CLAUDE.md raíz (recepción, constructor, probador-gate, seguridad, riesgo, director) → ver brain/claude-md-ausente.
- Quién pasa el Estado de una RF (01-redactor-spec) → redactor-spec-02 + pregunta de batería.
- Reglas de servidor en docs/brain/reglas/ (05-rev-seg) → está en stack-app §Pantalla y servidor: índice + pregunta (`ambito: stack-app`).
- Regla D (revisor-ux) → revisor-ux-01.
- Qué hace el aprobador al relanzar en la misma vuelta (06-aprobador) → buzón.
- Llamadas por lead (auditor-ciego) → spec/llamadas-hubspot-por-lead.
