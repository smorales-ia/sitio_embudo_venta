VEREDICTO: PASA

# Auditoría ciega · tarea 112 · vuelta 1

- **Rama:** `fabrica/112-privacidad-google-youtube-proveedor` · **HEAD auditado:** `3a463d3` · **Base:** `origin/dev` (traída con `git fetch origin dev` el 2026-12-22).
- **Leído:** `01-spec.md`, `factory.config.json`, `CLAUDE.md` §Innegociables, las 4 skills de proyecto, el diff y el código que sostiene la premisa del texto legal. Nada de `contexto.md`, `00`, `02`–`07`, `estado.json` ni `issue.md`.
- **Carril medido:** `sin-codigo` (solo `.md`) → gate liviano (`test:hooks`, `brain:check`, `spec:check`); por exceso corrí también la suite vitest completa.

## Criterios del cambio

| Cn | Veredicto | Evidencia (comando → salida) |
|---|---|---|
| C1 | OK | `grep -cxF '\| Google (YouTube) \| Mostrar los videos … \| Estados Unidos \|' content/legal/privacidad.md` → `1` |
| C2 | OK | `grep -A1 -xF '\| Google (Calendar y Meet) \| Invitación y videollamada \| Estados Unidos \|' content/legal/privacidad.md` → 2 líneas: la de Calendar y Meet y, debajo, la fila de C1 (`content/legal/privacidad.md:46-47`) |
| C3 | OK | `git diff --numstat origin/dev...HEAD -- content/legal/privacidad.md ':(exclude).fabrica'` → `1	0	content/legal/privacidad.md` |
| C4 | OK | `grep -cxF '\| Video \| Reproducir los videos de la oferta \| YouTube (Google) \| No: el video se carga solo cuando aprietas «Ver el video», y usamos la versión sin cookies de YouTube \|' content/legal/cookies.md` → `1` |
| C5 | OK | `grep -A2 -F '\| Agenda \| Mostrar el calendario y registrar tu reserva \| Calendly \|' content/legal/cookies.md` → 3 líneas: Agenda (sin cambios), la fila de C4 y la que empieza con `\| Medición \|` (`content/legal/cookies.md:12-14`) |
| C6 | OK | `git diff --numstat origin/dev...HEAD -- content/legal/cookies.md ':(exclude).fabrica'` → `1	0	content/legal/cookies.md` |
| C7 | OK | `grep -c '{{' content/legal/privacidad.md content/legal/cookies.md` → `privacidad.md:6` · `cookies.md:3` (iguales a `origin/dev`: 6 y 3); `pnpm vitest run src/lib/tokens.test.ts` → `Tests 1 passed (1)` |

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 112`, salida literal)

```
CE1 OK · 21 archivos, todos en la spec o en .fabrica/tareas/112/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-codigo (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**`. El aviso `[tamano]` de CE3 es de un archivo de la fábrica que esta rama no toca (`brain:check` sale 0).

## Alcance

| Archivo del diff (sin `.fabrica`) | Dentro / fuera | Por qué |
|---|---|---|
| `content/legal/privacidad.md` (+1 / −0) | dentro | §4 de la spec, fila «Google (YouTube)» |
| `content/legal/cookies.md` (+1 / −0) | dentro | §4 de la spec, fila «Video» |

Alcance NO comprobado intacto: `git diff --stat origin/dev...HEAD -- docs/_md docs/decisiones-equipo.md docs/brain/spec-mapa.md src/ package.json pnpm-lock.yaml next.config.ts` → vacío. La fila «Meta» de `privacidad.md:51` y la tabla §2 no cambian (el diff solo agrega una línea por archivo). Ningún token `{{…}}` nuevo.

## Reglas duras

- **`reglas-proyecto` (auditor):** `docs/decisiones-equipo.md` intacto; `content/legal/` cambia porque el alcance SÍ lo pide (RF-21, innegociable 1 de `CLAUDE.md`: el proveedor se publica en `privacidad.md` antes de usarlo). Tuteo y español de Chile en las dos filas; sin exclamaciones ni jerga.
- **Spec (R4):** `docs/_md/**` y `docs/brain/spec-mapa.md` intactos; `pnpm spec:check` → mapa al día, 114 archivos revisados, 0 errores.
- **Premisa del texto legal, verificada en el código** (que el legal no prometa algo que el sitio no hace):
  - «versión sin cookies de YouTube»: `src/lib/escritura-gracias.ts:15` y `src/app/gracias/page.tsx:48`, `src/app/documentos/page.tsx:79` usan `youtube-nocookie.com`.
  - «el video se carga solo cuando aprietas «Ver el video»»: fachada `src/components/escritura/VideoYoutube.tsx`, usada en `src/app/escritura/gracias/page.tsx:47` y en `/escritura/videos`; botón literal `src/content/escritura.ts:164` y `:176`.
  - «YouTube recibe tu dirección IP cuando se carga la miniatura o el video»: miniatura de `i.ytimg.com` en `src/lib/escritura-videos.ts:14`, con `referrerPolicy="no-referrer"` (`VideoYoutube.tsx:60`).
- **Secretos / datos personales:** ninguna variable, token ni dato personal en las líneas agregadas (CE2 OK).
- **Riesgo:** `content/legal/**` es `alto` por `riesgo.reglas_proyecto` (texto legal publicado; lo aprueba el responsable). Este PASA no habilita auto-merge: el PR lo mezcla Sergio.

## Comandos que corrí (medidos por mí, en la nube)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 112` | CE1–CE3 OK · carril `sin-codigo` · CUMPLE |
| `pnpm vitest run src/lib/tokens.test.ts` | 1 passed |
| `pnpm test:hooks` | 1049 tests · 1021 pass · 0 fail · 28 skipped · exit 0 (385 s) |
| `pnpm brain:check` | exit 0 (solo avisos `[tamano]` en agentes de la fábrica, ajenos a esta rama) |
| `pnpm spec:check` | exit 0 · mapa al día (sha `ad9d65a48bdde43f`) · 0 errores · 0 avisos |
| `TZ=UTC pnpm test` (por exceso; el carril no lo exige) | 43 archivos · 522 tests passed · exit 0 |

`pnpm typecheck` y `pnpm build` no aplican: el diff no toca TS/TSX, páginas, configuración ni dependencias (carril `sin-codigo`, DF-023).

## Observaciones para Sergio (no son FAIL: la spec las deja fuera del alcance con razón escrita)

1. **Fecha de actualización (P1 de la spec):** la política dice en §8 que cada cambio se publica con su fecha, y `fechaActualizacion` de `src/config/empresa.ts` sigue en «28 de noviembre de 2026». Fuera de alcance por el issue («solo los dos documentos legales»); si quieres actualizarla, es otra tarea o un cambio tuyo al mezclar.
2. **`/gracias` y `/documentos` (P2):** cargan el iframe de `youtube-nocookie.com` al entrar, sin fachada, si se les pone un ID (`src/app/gracias/page.tsx:48`, `src/app/documentos/page.tsx:79`). Hoy los dos IDs están vacíos en `src/config/publico.ts`. Si alguno se llena en Railway, la frase de cookies «se carga solo cuando aprietas» dejará de ser cierta para esa página: la frase hoy es exacta solo mientras sigan vacíos.
