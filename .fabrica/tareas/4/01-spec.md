# Spec · tarea 4 · Actualiza el dueño del repo en los documentos (iapro-cl → smorales-ia)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** docs · **Scope:** embudo-iapro · **Issue:** #4

## 1. Objetivo
Los documentos del equipo todavía dicen que el repo está en la organización `iapro-cl`, pero se transfirió a la cuenta `smorales-ia` el 25-nov-2026. Se corrige cada mención del dueño del repo y, en la sección de cuentas de la arquitectura, dónde se aloja el proyecto (Railway, y sin Supabase, que el embudo no usa). Para Sergio y el equipo: que los documentos digan lo mismo que el repo real. Sin cambiar ninguna decisión de producto.

## 2. Contexto (fuentes)
- Issue #4 (cuerpo del pedido): los tres documentos, la línea 253 de `docs/arquitectura-peldanos.md` y el «Cómo se sabe que quedó bien».
- `factory.config.json` › `repo.github` = `smorales-ia/sitio_embudo_venta` (dueño vigente; coincide con el pedido).
- Skill `plataforma-datos` §HubSpot es el registro de leads: no hay base propia, los leads van a HubSpot (por eso Supabase sale de esa línea).
- Skill `reglas-proyecto` §Decisiones de producto que ninguna tarea cambia (MVP sin base propia) y §Producto (los documentos de decisiones no cambian de fondo).
- Sin RF, RN ni RNF de la Spec: el pedido no toca la Spec. Sin ADR sobre el dueño del repo (`docs/brain/decisiones/README.md`).
- Medición de la premisa (FA-48): Grep `iapro-cl` en todo el repo, fuera de `.fabrica/tareas/`, da exactamente 4 líneas: `docs/arquitectura-peldanos.md:253`, `docs/decisiones-equipo.md:24`, `docs/plan-peldano-1.md:15` y `docs/plan-peldano-1.md:32`. No está hecho aún.

## 3. Alcance
**SÍ**
- `docs/decisiones-equipo.md` línea 24: el repo pasa de `iapro-cl/sitio_embudo_venta` a `smorales-ia/sitio_embudo_venta`; el resto de la fila queda igual.
- `docs/plan-peldano-1.md` línea 15: «Repo en `iapro-cl`» pasa a «Repo en `smorales-ia/sitio_embudo_venta`»; el resto de la línea (Railway, Supabase, Doppler, Sentry) queda igual.
- `docs/plan-peldano-1.md` línea 32: «cuentas de GitHub (org `iapro-cl`)» pasa a «cuentas de GitHub (`smorales-ia`)» (ya no es una organización); el resto queda igual.
- `docs/arquitectura-peldanos.md` línea 253: se reescribe el párrafo con el dueño `smorales-ia/sitio_embudo_venta`, el proyecto en la cuenta de Railway donde corren los proyectos de la fábrica (sin «workspace `iapro`»), sin mencionar Supabase y sin la aclaración «el nombre `iapro` ya estaba ocupado» (explicaba `iapro-cl`, que ya no aplica).

**NO**
- Tocar `src/`, `content/` o cualquier otro código de la app (lo dice el pedido).
- Cambiar decisiones de producto de esos documentos: solo el dueño del repo y dónde se aloja.
- Quitar o corregir las otras menciones de Supabase o de «workspace `iapro`» fuera de la línea 253 de `docs/arquitectura-peldanos.md` (tablas y diagramas de esa arquitectura, líneas 15 y 32 de `docs/plan-peldano-1.md`, el párrafo de la línea 244 y la 251): el pedido solo manda sacarlo de la línea 253. Queda anotado en §8.
- Dar el nombre de la cuenta de Railway: el pedido no lo dice (§7, P1).
- Tocar `docs/_md/**`, `docs/brain/**`, `factory.config.json` ni el README.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `docs/arquitectura-peldanos.md` | modificar | línea 253: dueño del repo, Railway sin workspace `iapro`, sin Supabase |
| `docs/decisiones-equipo.md` | modificar | línea 24: `iapro-cl/sitio_embudo_venta` → `smorales-ia/sitio_embudo_venta` |
| `docs/plan-peldano-1.md` | modificar | líneas 15 y 32: `iapro-cl` → `smorales-ia` |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 4`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/4/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no hay plantillas copia de producción).

**Del cambio** (carril sin código: cada Cn se verifica con un comando, no con vitest):
- **C1** · Dado el repo con los tres documentos corregidos · Cuando se busca `iapro-cl` en la carpeta `docs` · Entonces no hay ninguna coincidencia
  · **Pedido:** issue.md «Cómo se sabe que quedó bien»
  · **Verifica:** `grep -rn "iapro-cl" docs` no imprime nada y termina con código 1.
- **C2** · Dado `docs/decisiones-equipo.md` · Cuando se lee la fila de la tabla que habla del repo · Entonces dice exactamente «| Repo `smorales-ia/sitio_embudo_venta` (privado) y `gh` con sesión iniciada | El código vive aquí; no hace falta otro repo |»
  · **Verifica:** `grep -n "^| Repo .smorales-ia/sitio_embudo_venta. (privado) y .gh. con sesión iniciada | El código vive aquí; no hace falta otro repo |$" docs/decisiones-equipo.md` imprime una sola línea, la 24.
- **C3** · Dado `docs/plan-peldano-1.md` · Cuando se leen la fila 3 de la tabla y el punto 2 de la lista de requisitos previos · Entonces la fila contiene «Repo en `smorales-ia/sitio_embudo_venta`, proyectos en Railway y Supabase (workspace `iapro`), Doppler y Sentry listos» y el punto dice «**Etapa 3:** cuentas de GitHub (`smorales-ia`), Railway, Supabase, Doppler y Sentry, con sesión iniciada en las CLI.»
  · **Verifica:** `grep -c "Repo en .smorales-ia/sitio_embudo_venta., proyectos en Railway y Supabase (workspace .iapro.), Doppler y Sentry listos" docs/plan-peldano-1.md` imprime `1`, y `grep -c "^2\. \*\*Etapa 3:\*\* cuentas de GitHub (.smorales-ia.), Railway, Supabase, Doppler y Sentry, con sesión iniciada en las CLI\.$" docs/plan-peldano-1.md` imprime `1`.
- **C4** · Dado `docs/arquitectura-peldanos.md` · Cuando se lee el párrafo que empieza «Este embudo es de iapro:» · Entonces es una sola línea que dice exactamente «Este embudo es de iapro: repo `smorales-ia/sitio_embudo_venta` en GitHub y proyecto en la cuenta de Railway donde corren los proyectos de la fábrica.»; no nombra Supabase, ni «workspace `iapro`», ni `iapro-cl`
  · **Pedido:** issue.md «Qué hay que hacer», párrafo de la línea 253
  · **Verifica:** `grep -n "^Este embudo es de iapro: repo .smorales-ia/sitio_embudo_venta. en GitHub y proyecto en la cuenta de Railway donde corren los proyectos de la fábrica\.$" docs/arquitectura-peldanos.md` imprime una sola línea, la 253.
- **C5** · Dado el diff de la rama contra la rama de integración · Cuando se cuentan las líneas cambiadas por archivo de `docs` · Entonces son solo las líneas de C2, C3 y C4: 1 agregada y 1 quitada en `docs/arquitectura-peldanos.md`, 1 y 1 en `docs/decisiones-equipo.md`, 2 y 2 en `docs/plan-peldano-1.md`, y ninguna otra ruta de `docs/`, `src/` o `content/`
  · **Pedido:** issue.md «Qué NO hay que hacer»
  · **Verifica:** `git diff --numstat origin/dev...HEAD -- docs src content ':(exclude).fabrica'` imprime exactamente tres filas (`1 1 docs/arquitectura-peldanos.md`, `1 1 docs/decisiones-equipo.md`, `2 2 docs/plan-peldano-1.md`) y ninguna de `src/` ni `content/`.
- **C6** · Dado el repo con los cambios · Cuando corre el gate · Entonces sus pasos quedan en verde, `brain:check` incluido
  · **Pedido:** issue.md «Cómo se sabe que quedó bien»
  · **Verifica:** `pnpm brain:check` termina con código 0 y sin errores (el resto de pasos de `gate.completo` los corre el probador del gate; este cambio no toca código).

## 6. Riesgos y supuestos
- **Riesgo:** sin escrituras a HubSpot, a la base ni a un orquestador; sin secretos ni datos personales (solo nombres de cuenta públicos del repo). Nivel esperado **bajo**: son `docs/*.md` de la raíz de `docs/`, que no están en la lista alta del contrato de riesgo (`docs/_md/**`, `docs/brain/**`). Subiría a alto si se tocara `docs/_md/**`, un `CLAUDE.md`, `docs/brain/reglas/**` o `docs/brain/decisiones/**`.
- **S1** · La cuenta de Railway «donde corren los proyectos de la fábrica» se escribe sin nombre propio. Fuente: issue.md (el pedido no da el nombre) y recepción §Dudas 1.
- **S2** · Las demás menciones de Supabase y «workspace `iapro`» quedan como están. Fuente: issue.md «Qué NO hay que hacer» y recepción §Dudas 2 y 3.
- **S3** · La frase «(el nombre `iapro` ya estaba ocupado)» sale de la línea 253 porque solo justificaba el nombre `iapro-cl`. Fuente: el mismo párrafo (ahora el dueño es una cuenta personal, no una organización).

## 7. Preguntas abiertas
- P1 · ¿Cuál es el nombre exacto de la cuenta de Railway de la fábrica, para escribirlo en la línea 253? · **Bloquea:** no (se escribe sin nombre) · **Se resuelve con:** `<responsable>` al revisar el PR (issue.md, que no lo nombra).

## 8. Fuera de la Spec
- Las otras menciones de Supabase (`docs/arquitectura-peldanos.md` en sus tablas y diagramas; `docs/plan-peldano-1.md` líneas 15 y 32) y de «workspace `iapro`» (líneas 244 a 251 de la arquitectura y línea 15 del plan) pueden estar desactualizadas con el MVP actual sin Supabase; el pedido no las cubre y quedan para otro pedido si `<responsable>` lo decide.
