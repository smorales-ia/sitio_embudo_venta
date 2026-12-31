# Spec · tarea 172 · el logo del encabezado lleva a la oferta en que está la persona

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** embudo-iapro · **Issue:** #172

## 1. Objetivo
En las pantallas del embudo de la oferta `escritura` (`/escritura/empezar`, `/escritura/gracias`, `/escritura/videos`),
el wordmark «iapro» del encabezado lleva hoy a `/empezar`, la landing del Diagnóstico. Quien está comprando el SaaS
jurídico se va a la otra oferta por apretar el logo. El cambio hace que en `/escritura/*` el wordmark lleve a
`/escritura` y en el resto del embudo siga llevando a `/empezar`.

## 2. Contexto (fuentes)
- Spec §6.1, fila «El logo lleva a la oferta en que estás (30-dic-2026, issue #100)»: «En `/escritura/*` el wordmark
  «iapro» lleva a `/escritura`; en el resto del sitio, a `/empezar`». Leída por el mapa (§6.1, desde la línea 286, 16
  líneas). La fila no tiene ID de RF y el mapa no marca ⚠ en §6.1.
- Issue #172, «Qué hay que hacer» y «Criterios» C1 a C4 (`issue.md` del pedido).
- Skill `stack-app` §Tests y gate: la lógica nueva va en `src/lib/` con su prueba co-ubicada; `vitest.config.mts` solo
  incluye `src/**/*.test.ts` (un `SiteHeader.test.tsx` no correría).
- Código medido (FA-48): `src/components/SiteHeader.tsx` línea 55 tiene `href="/empezar"` fijo en la rama del embudo; la
  rama del sitio (`esRutaDelSitio`, `src/lib/sitio.ts`, `RUTAS_SITIO = ["/", "/documentos", "/escritura"]`) muestra el
  logo con `href="/"`. El encabezado se monta una sola vez, en `src/app/layout.tsx`. Las páginas bajo `/escritura/`
  son `empezar`, `gracias` y `videos` (las tres usan la rama del embudo) y `/escritura` (usa la rama del sitio).
- Sin RO aplicables (`contexto.md`: RO-01 a RO-06 no tratan encabezados ni enlaces). Sin adjuntos. Sin pedidos
  hermanos; ninguna otra spec deja algo a esta (Grep `→ #172` en `.fabrica/tareas`: sin resultados).

## 3. Alcance
**SÍ**
- Una función pura en `src/lib/sitio.ts`, `inicioDeLaOferta(pathname: string | null | undefined): string`, que devuelve
  `/escritura` si la ruta es `/escritura` o empieza por `/escritura/` (tolerando una barra final) y `/empezar` en
  cualquier otro caso (incluidos `null` y `undefined`).
- `src/components/SiteHeader.tsx`: el enlace del wordmark «iapro» de la rama del embudo usa
  `inicioDeLaOferta(pathname)` en vez de `"/empezar"` fijo.
- Pruebas de los casos C1 a C6 en `src/lib/sitio.test.ts`, sin servicios reales.

**NO**
- La rama del sitio del encabezado (`/`, `/documentos`, `/escritura`): su logo sigue llevando a `/` y su menú no cambia.
- `RUTAS_SITIO`, `esRutaDelSitio`, `enlaceAgendar` y `utmSitio` no cambian (la prueba existente «solo la Home y
  /documentos…» sigue igual).
- Ningún texto: ni el wordmark «iapro» ni el `aria-label` «iapro, ir al inicio» ni nada de `src/content/` (issue
  §Alcance «No: ningún texto de interfaz»).
- Ningún cambio de estilo ni de clases Tailwind del encabezado (issue §Alcance).
- Otras pantallas, rutas, redirecciones de `next.config.ts` o el footer.
- Agregar UTM o parámetros al enlace del wordmark: la Spec §6.1 dice solo el destino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/sitio.ts` | modificar | agrega y exporta `inicioDeLaOferta(pathname)` |
| `src/components/SiteHeader.tsx` | modificar | el `Link` del wordmark de la rama del embudo usa `href={inicioDeLaOferta(pathname)}` |
| `src/lib/sitio.test.ts` | modificar | casos C1 a C6 en un `describe` nuevo |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 172`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/172/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado la ruta `/escritura/empezar` · Cuando se llama `inicioDeLaOferta("/escritura/empezar")` · Entonces
  devuelve exactamente `"/escritura"`
  · **Verifica:** `src/lib/sitio.test.ts` › «C1 · en /escritura/empezar el wordmark lleva a /escritura»
- **C2** · Dado la ruta `/escritura/gracias` · Cuando se llama `inicioDeLaOferta("/escritura/gracias")` · Entonces
  devuelve exactamente `"/escritura"`
  · **Verifica:** `src/lib/sitio.test.ts` › «C2 · en /escritura/gracias el wordmark lleva a /escritura»
- **C3** · Dado las rutas `/empezar` y `/gracias` · Cuando se llama `inicioDeLaOferta` con cada una · Entonces las dos
  devuelven exactamente `"/empezar"`
  · **Verifica:** `src/lib/sitio.test.ts` › «C3 · en /empezar y /gracias el wordmark sigue llevando a /empezar»
- **C4** · Dado las rutas `/escritura/videos`, `/escritura/empezar/` (con barra final) y `/escritura` · Cuando se llama
  `inicioDeLaOferta` con cada una · Entonces las tres devuelven exactamente `"/escritura"` (Spec §6.1: «en
  `/escritura/*`»)
  · **Verifica:** `src/lib/sitio.test.ts` › «C4 · cualquier ruta bajo /escritura lleva a /escritura»
- **C5** · Dado las rutas `/agendar`, `/legal/privacidad`, `/`, `/escrituras`, `/escritura-otra`, el valor `null` y el
  valor `undefined` · Cuando se llama `inicioDeLaOferta` con cada uno · Entonces todos devuelven exactamente
  `"/empezar"` (un prefijo `/escritura` sin barra no es la oferta `escritura`)
  · **Verifica:** `src/lib/sitio.test.ts` › «C5 · el resto del sitio lleva a /empezar»
- **C6** · Dado el archivo `src/components/SiteHeader.tsx` · Cuando la prueba lee su texto con `readFileSync` · Entonces
  importa `inicioDeLaOferta` desde `"@/lib/sitio"`, contiene `href={inicioDeLaOferta(pathname)}`, ya no contiene
  `href="/empezar"` y sigue conteniendo `href="/"` (logo de la rama del sitio)
  · **Verifica:** `src/lib/sitio.test.ts` › «C6 · el encabezado del embudo usa inicioDeLaOferta»
- **C7** · Dado la rama de la tarea · Cuando se corre `pnpm vitest run src/lib/sitio.test.ts` · Entonces termina con
  código 0 y todos sus casos pasan, incluidos C1 a C6; y Grep del patrón `fetch|https?://` en `src/lib/sitio.test.ts`
  da 0 coincidencias (la prueba es co-ubicada y no llama a ningún servicio real · issue C4)
  · **Verifica:** el comando `pnpm vitest run src/lib/sitio.test.ts` (salida esperada: `Test Files  1 passed`) y
  `grep -cE "fetch|https?://" src/lib/sitio.test.ts` → `0` (medido hoy en la rama base: 0)

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No escribe en Supabase, HubSpot, n8n ni ninguna otra herramienta; no toca
  `src/app/api/**`, `supabase/**` ni `src/content/`.
- **Riesgo de seguridad:** ninguno. El enlace es una ruta interna fija; no lleva parámetros ni datos personales.
- **Nivel esperado:** `bajo` (`src/components/**` y `src/lib/sitio.ts` no están en la tabla de alto ni en
  `riesgo.reglas_proyecto`). Lo subiría a `medio` tocar `src/app/api/**` o pasar el límite de líneas; a `alto`,
  tocar `next.config.ts`, `package.json` o un `CLAUDE.md`. Ninguno está en §4.
- **Supuesto S1** · La regla se aplica a toda ruta bajo `/escritura/`, no solo a `empezar` y `gracias`, porque la Spec
  §6.1 dice «en `/escritura/*`» y el issue dice «en cualquier ruta bajo `/escritura/*`»; `/escritura/videos` también usa
  el encabezado del embudo (`00-recepcion.md` nota 1).
- **Supuesto S2** · La decisión va en una función pura de `src/lib/sitio.ts` y no solo dentro del componente, aunque el
  issue nombra «`SiteHeader.tsx` y su prueba»: vitest solo corre `src/**/*.test.ts` (`vitest.config.mts`) y la skill
  `stack-app` pide la lógica en `src/lib/` con su prueba al lado. Es una decisión de construcción, no de producto; se
  reporta como ajuste al alcance literal del issue (gana la skill).
- **Supuesto S3** · `inicioDeLaOferta("/escritura")` devuelve `/escritura` aunque en esa ruta hoy se muestre la rama del
  sitio (logo a `/`): la función responde a la regla de la Spec, y el componente solo la usa en la rama del embudo.

## 7. Preguntas abiertas
- Ninguna.

## 8. Fuera de la Spec
- Nada: lo que pide el issue está en la Spec §6.1.
