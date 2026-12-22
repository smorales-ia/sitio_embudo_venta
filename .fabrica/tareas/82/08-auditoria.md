VEREDICTO: PASA

# Auditoría ciega · tarea 82 · vuelta 1 · fix: /empezar declara oferta «diagnostico» (RF-46 · P1)

Rama `fabrica/82-empezar-declara-oferta-diagnostico` · HEAD `7d4e586` · base `origin/dev` (fetch del 19-dic-2026).
Leí solo `01-spec.md`, el brain, las skills de proyecto y el código; medí todo con mis propios comandos.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 82`)

```
CE1 OK · 26 archivos, todos en la spec o en .fabrica/tareas/82/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de un agente de la fábrica
que esta rama no toca.

## Criterios del cambio

| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/embudo.ts:58` `oferta: "diagnostico"` dentro de `flujoDiagnostico`; `flujoDe` sin cambios. Prueba «RF-46 · P1 · C1 · el flujo del Diagnóstico declara oferta diagnostico» en `src/lib/embudo-oferta.test.ts:38-55` afirma `flujoDe(undefined)`/`flujoDe("diagnostico")` → `flujoDiagnostico`, `.oferta === "diagnostico"`, `flujoDe("escritura").oferta === "escritura"`, las 4 preguntas de `landing.ts`, `calificar`, `descarte`, `etiquetaEmpresa "Empresa"`, `agenda` y `encabezado undefined`. La línea 26 del caso «RF-46 · C5» pasó de `toBeUndefined()` a `toBe("diagnostico")`. Verde en vitest (abajo). |
| C2 | OK | `src/lib/lead.test.ts:323-331` define email, fecha `2026-12-16T12:00:00.000Z`, UTM `{ source: "instagram", content: "video-01" }` y contacto «Cliente Prueba / Estudio Prueba» tal como pide la spec; «RF-46 · P1 · C2 · el Diagnóstico manda oferta diagnostico en las 4 llamadas» (`lead.test.ts:428-451`) compara los 4 cuerpos con `toEqual` (incluye `oferta: "diagnostico"`), afirma `"respuestasEscritura" in c === false` y `leadSchema.safeParse` con `data.oferta === "diagnostico"`. Verde. |
| C3 | OK | «RF-46 · P1 · C3 · el descartado del Diagnóstico también declara la oferta» (`lead.test.ts:401-416`): `toEqual` con `paso: "preguntas"`, `calificacion: "no_es_para_ti"`, `oferta: "diagnostico"`; el de `no_es_momento` con paso, calificación y oferta; ambos `safeParse.success === true`. Verde. |
| C4 | OK | «RF-46 · P1 · C4 · declarar la oferta no cambia lo que va a HubSpot» (`lead.test.ts:418-426`): para cada uno de los 4 cuerpos, `toHubSpotProperties(leadSchema.parse(con))` `toEqual` al mismo sin `oferta`, y ninguna clave contiene `oferta`. Verde. |
| C5 | OK | «RF-46 · P1 · C5 · /empezar ve la misma agenda y la misma página de gracias» (`embudo-oferta.test.ts:57-68`) con las dos URL de Calendly inventadas: `rutaGracias(flujoDe(undefined).oferta) === "/gracias"`, `agendaDeOferta(oferta, urls)` `toEqual` `agendaDeOferta(undefined, urls)`, `titulo`/`texto` = `pasoAgenda`. Verde. |
| C6 | OK | «RF-46 · P1 · C6 · las 4 llamadas de Funnel llevan la oferta del flujo» (`embudo-oferta.test.ts:70-82`) cuenta 4 `enviarLead(`, calza la expresión por nombre y exige `<Funnel />` en `page.tsx`. Lo comprobé aparte con Grep: `Funnel.tsx:79, 95, 104, 111` (las 4 llamadas con `flujo.oferta` / `flujoDe(oferta).oferta`) y `src/app/empezar/page.tsx:12` `return <Funnel />;`. `git diff --name-only origin/dev...HEAD -- src/components/funnel/Funnel.tsx src/app/empezar/page.tsx ':(exclude).fabrica'` → vacío. |
| C7 | OK (con nota) | Estado final de la Spec en HEAD: `grep -cF '`/empezar` no cambia lo que ve la persona y cada `POST /api/lead` suyo lleva `oferta: "diagnostico"`' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`; `grep -cF '«el Diagnóstico manda oferta diagnostico en las 4 llamadas»' …` → `1`; `pnpm spec:check` → `✔ docs/brain/spec-mapa.md al día (sha a1b6220e65a4803e)`, salida 0. La fila es la 295, columnas «Requisito» y «Criterio verificable» con el texto exacto de C7. **Nota:** `git diff --numstat origin/dev...HEAD -- docs/_md ':(exclude).fabrica'` → **vacío**, no la fila `1 1` que la spec esperaba: la aclaración no viene en esta rama sino en `origin/dev`, commit `70ffdd7` («docs(embudo-iapro): aplica lo que el candado le niega a la fábrica (#82, #86, #87)», autor el responsable, 18-dic-2026), que esta rama ya trae por la mezcla `663ceba`. Es el camino que fija DF-108 (`.fabrica/brain/decisiones/DF-108-desbloquear-sin-perder-lo-hecho.md`: «una sesión aparte arregla la causa en la rama de integración, trae ese arreglo a la rama de la tarea»); el candado no deja al constructor escribir `docs/_md/**`. Lo que el criterio protege —la fila dice el texto exacto y el mapa está al día— se cumple; el sub-comando `numstat` presuponía que el cambio viajara en el PR. |

## Alcance (archivo del diff → dentro / fuera)

`git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'`:

| Archivo | §4 | Dentro / fuera |
|---|---|---|
| `src/lib/embudo.ts` (+10 −3) | sí | dentro: `oferta: "diagnostico"` en `flujoDiagnostico` y los 3 comentarios (`FlujoOferta.oferta`, `flujoDiagnostico`, `conOferta`) |
| `src/lib/embudo-oferta.test.ts` (+48 −1) | sí | dentro: línea 26 al nuevo valor; casos C1, C5, C6; import de `agendaDeOferta`/`rutaGracias` |
| `src/lib/lead.test.ts` (+65 −3) | sí | dentro: C2, C3, C4 reemplazan a «RF-46 · C9»; el caso viejo queda renombrado «sin oferta explícita los cuerpos siguen sin la clave» (misma afirmación, acorde al alcance NO «una llamada sin `oferta` sigue sin la clave») |
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | sí (§4) | **no viene en el diff**: entró por `dev` (`70ffdd7`, DF-108). Ver C7 |
| `docs/brain/spec-mapa.md` | sí (§4) | **no viene en el diff**: regenerado en `dev` por el mismo commit; `spec:check` al día |

Nada fuera de §4. Alcance NO respetado: `Funnel.tsx`, `page.tsx`, `lead.ts`, `supabase.ts`, `registroLead.ts`,
`hubspot.ts`, `src/app/api/**`, `src/content/**`, `CLAUDE.md`, `.claude/` y `conOferta` sin cambios
(`git diff --name-only` con esas rutas → vacío; el diff de `embudo.ts` solo toca comentarios alrededor de `conOferta`).

## Reglas duras

- `docs/decisiones-equipo.md` y `content/legal/**` intactos (`git diff --name-only origin/dev...HEAD -- docs/decisiones-equipo.md content/legal` → vacío) · `reglas-proyecto`.
- Carpeta de la Spec (`docs/_md/**`) intacta en el diff; el único cambio pedido llegó por el camino de DF-108 (arriba).
- Sin secretos ni `NEXT_PUBLIC_*` en las líneas agregadas (CE2 OK; grep de `NEXT_PUBLIC|sb_secret|HUBSPOT_TOKEN|api.hubapi|supabase.co` sobre el `+` del diff → vacío).
- `src/lib/embudo.ts` sin `"use client"` (0 coincidencias); no importa `hubspot.ts`, `supabase.ts` ni `registroLead.ts`.
- Textos de la interfaz, reglas de descarte (`calificacion.ts`), Pixel y Calendly: sin cambios. Los datos de prueba son inventados (`cliente.prueba@estudio-prueba.cl`, `+56911111111`).
- `plataforma-datos`: HubSpot no recibe ninguna propiedad nueva (C4 lo prueba: el resultado de `toHubSpotProperties` es idéntico con o sin `oferta`); `leads.oferta` ya existe con default `diagnostico` (RF-42). Coherente con «la oferta `diagnostico` no cambia de comportamiento» visible.

## Comandos que corrí (nube, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 82` | CUMPLE (arriba) |
| `pnpm typecheck` | `✓ Types generated successfully`, `tsc --noEmit` sin errores · salida 0 |
| `TZ=UTC pnpm test` | `Test Files 36 passed (36) · Tests 408 passed (408)` · salida 0 |
| `TZ=UTC npx vitest run src/lib/embudo-oferta.test.ts src/lib/lead.test.ts --reporter=verbose` | 47/47; los 6 casos «RF-46 · P1 · C1…C6» en verde |
| `pnpm lint` | `0 errors, 21 warnings` · salida 0 (ver observación) |
| `pnpm spec:check` | `✔ docs/brain/spec-mapa.md al día (sha a1b6220e65a4803e)` · salida 0 |
| `pnpm brain:check` | `114 archivos revisados · 0 errores · 0 avisos` · salida 0 |
| `pnpm test:hooks` | No terminó en este sandbox en 2 corridas de hasta 10 min (se detiene tras 514 subtests, 0 `not ok`). Con `node --test --test-timeout=20000 …`: `tests 1007 · pass 977 · fail 0 · cancelled 3 · skipped 27`; los 3 cancelados por tiempo fueron `entorno.check.mjs`, `instalar-nuevo.check.mjs` y `proyecto-minimo.check.mjs`; solos, `instalar-nuevo` 10/10 y `proyecto-minimo` 29/30 (1 skipped) pasan; `entorno.check.mjs` (relanza 3 veces las pruebas sensibles al entorno) no cerró en 590 s. El diff no toca `.claude/**` ni `scripts/fabrica/**` (`git diff --stat` con esas rutas → vacío), así que la rama no puede alterar esa suite. **Lo cubre el CI:** `gh api repos/smorales-ia/sitio_embudo_venta/commits/7d4e586…/check-runs` → `gate · completed · success` (02:19:40Z) y `secretos · completed · success`; también en el commit de código `477bfad` (`gate · success` 01:46:09Z). |
| `pnpm build` | No lo corrí: el diff no toca páginas, `next.config.ts` ni dependencias; lo cubre el `gate` verde del CI en HEAD. |

## Observaciones (no son FAIL)

1. `pnpm lint` agrega 1 warning nuevo con este diff: `src/lib/lead.test.ts:420 '_oferta' is assigned a value but never used` (`origin/dev` no tiene `_oferta`). Es `warning`, el gate sale 0. Si se quiere limpiar: copiar el cuerpo y borrar la clave (`const sinOferta = { ...c }; delete (sinOferta as { oferta?: string }).oferta;`) o activar `ignoreRestSiblings` en la regla. Baja.
2. El commit `70ffdd7` de `dev` cambió además la columna «Estado» de RF-46 a «construido en dev (17-dic-2026)» (por #87, no por esta tarea). La spec de #82 decía en Alcance NO que esa columna no cambiaba; como no es parte de este diff ni lo hizo esta tarea, no lo cuento contra el PR, pero queda dicho para que no sorprenda al leer la fila.
3. §4 lista 5 archivos y el diff trae 3: los 2 de la Spec llegaron por `dev` (DF-108). CE1 mide «solo archivos de §4», no «todos», así que está bien; conviene que el PR lo diga en «Lo que cambió»/«Pendientes» para que el responsable no busque la Spec en el diff.
4. Riesgo efectivo que espero: con la Spec fuera del diff, el contrato del script da **bajo** (`src/lib/embudo.ts` y tests; nada de `src/app/api/**` ni `src/lib/lead.ts`). El nivel que anote `07-riesgo.json` no lo leí (ceguera); lo decide el workflow.
