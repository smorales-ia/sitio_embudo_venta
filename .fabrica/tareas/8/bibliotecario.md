# Bibliotecario · tarea #8 (borrador para el barrido, no decide)

Copia (`proyecto.es_fabrica: false`); sin `rutas.fuente`. `.fabrica/aprendizajes/registro.json` no existe todavía: toda firma es nueva.
Tarea bloqueada en spec (decisión de producto), 0 vueltas.

| ítem | firma | ¿existe? | destino propuesto (escalera) | evidencia |
|---|---|---|---|---|
| recepcion-01 | spec/version-en-rama | nueva; tema cercano a director-01 (inválida) | bitácora; el dato «Spec v0.2.0 está en dev» lo midió el director (git ls-tree origin/dev). Índice: carril reglas, solo si se repite | 00-recepcion.json:45 → issue.md:32 |
| redactor-spec-01 | spec/llamada-paso-agenda-celular | nueva; choca con plataforma-datos SKILL.md:18 («se llama 3 veces») | issue pedido `decision-de-producto` (pregunta A/B en una línea) + bitácora. Tras la respuesta, la skill plataforma-datos se ajusta por el carril reglas | 01-redactor-spec.json:38-41 → Spec v0_2_0:37, :47, :66; Funnel.tsx:99 |
| redactor-spec-02 | metodo/premisa-archivos-probables | ya lo dice FA-48 (.fabrica/brain/reglas.md:48; redactor-spec.md:26) | cuenta como cita de FA-48 (el redactor la aplicó); alcance factory, ya cubierta por la fábrica: no va al buzón | 01-redactor-spec.json:59-60 → lead.ts:90, hubspot.ts:20 |
| redactor-spec-03 | spec/fuente-textos-interfaz | nueva; reglas-proyecto SKILL.md §Textos y tono | carril reglas `[.claude]`: la skill reglas-proyecto nombra también `docs/decisiones-celular-recordatorios-email.md` como fuente de textos (gana la Spec, que manda más) | 01-redactor-spec.json:76-77 → Spec v0_2_0:47 |

## Capturas inválidas
- `09-director.json`: `lecturas.no_encontrado` es `["CLAUDE.md"]` (texto suelto); el esquema pide objetos `{ pregunta, donde_busco }`. Se salta. Sus ítems, solo de referencia:
  - director-01 `director/confirmar-spec-en-integracion` (factory): para el buzón le faltan `sintoma`, `causa_raiz` y `prevencion` → no se envía todavía.
  - director-02 `brain/claude-md-ausente` (proyecto): coincide con el `no_encontrado` de recepción (abajo).

## lecturas.no_encontrado
- 00-recepcion · «En qué rama está el PR de la Spec 0.2.0 y si ya llegó a dev» (INDICE.md, puesta-en-marcha.md) → índice o tema + pregunta para la batería (`ambito: spec`).
- 00-recepcion · «Dónde está el CLAUDE.md del proyecto» → confirmado: no hay `CLAUDE.md` en la raíz, ni en el checkout ni en `origin/dev` (`git ls-tree --name-only origin/dev`). El encargo del bibliotecario también nombra «la bitácora del `CLAUDE.md` raíz»: sin él no hay bitácora con dueño. Crearlo es carril reglas; probable Duda para Sergio o issue a la fábrica (el instalador no lo dejó).
- 01-redactor-spec · «¿Cuándo sale la llamada con paso = agenda con la pantalla del celular de por medio?» → la responde la decisión de producto (redactor-spec-01); después, pregunta para la batería (`ambito: plataforma-datos`).

## Notas para el barrido
- `docs/brain/spec-mapa.md:45` (generado por `scripts/brain/spec-mapa.mjs`) trae texto de otro proyecto («plan de IF-02 que cita `CLAUDE.md`», «acceso autenticado del tasador»). Es de la fábrica (generador): candidato al buzón, con evidencia en ese archivo y esa línea.
- No hay números de costo: el barrido los saca con `recolectar-senales.mjs tarea 8`.
