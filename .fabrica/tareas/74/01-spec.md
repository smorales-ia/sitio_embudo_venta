# Spec · bloque 2/7 · calificación de la oferta (tarea 74)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RN-17 · C1». -->

- **Bloque:** 2/7 · **RF:** RN-17 · **Base:** no

---

<!-- 01-spec-RN-17.md -->
# Spec · tarea 74 · RN-17 · calificación y descarte de la oferta escritura

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #74 (tanda B, bloque 2 de 7)

## 1. Objetivo
La oferta `escritura` decide en el navegador, con sus propias 4 respuestas, si la persona califica para la demo o es
descartada («no es para ti» o «todavía no es el momento»), y deja listas sus dos pantallas de descarte, que ofrecen los
videos y la prueba gratis en vez de Instagram. Lo usa el flujo `/escritura/empezar` (bloque 3, RF-46); el Diagnóstico
(`/empezar`) no cambia.

## 2. Contexto (fuentes)
- Spec §6.4 · **RN-17** (mapa: línea 303, §6.4; sin ⚠): reglas de descarte, «el descartado igual queda en Supabase y
  en el CRM con `paso = preguntas` y el motivo», pantallas de descarte con los videos y la prueba gratis, no Instagram;
  criterio de la Spec: `src/lib/ofertas/escritura.test.ts` («otro gana», «no hago escrituras descarta», «ninguna o
  mirando es no es momento», «lo demás califica»).
- Spec §6.4 · RF-46 (contexto): `Funnel` recibe textos, preguntas y calificación por oferta; `/empezar` no cambia.
- Spec §6.7 · RF-54 (contexto, tanda D): `saasEscrituraUrl` vive en `src/config/publico.ts` con
  `https://juridico.iapro.cl` (`NEXT_PUBLIC_SAAS_ESCRITURA_URL` tiene prioridad); el enlace de entrada al SaaS es
  `<saasEscrituraUrl>/crear-cuenta?…` con token y UTM, y «lo usan la landing, el descarte, …».
- Spec §6.2: la ruta `/escritura/videos` es de RF-56 (tanda D).
- Spec §1.3 · RN-01, RN-02, RN-03: las reglas del Diagnóstico (`src/lib/calificacion.ts`), que no cambian.
- Spec §6.1 «Posicionamiento fijo»: nunca «IA que redacta».
- Textos: `docs/embudo-escritura/01-diseno-construccion.md` §12.3 (valores internos y regla, líneas 312 a 322) y §12.4
  (textos de descarte, líneas 324 a 327). Variable pública: el mismo documento §14 (línea 399).
- Código ya existente (tanda A, medido): `src/lib/lead.ts` (`ROLES_ESCRITURA`, `OPERACIONES_ESCRITURA`,
  `MUTUARIAS_ESCRITURA`, `PLAZOS_ESCRITURA`, `RespuestasEscritura`, `leadSchema` con `oferta` y `respuestasEscritura`),
  `src/lib/supabase.ts` (`toLeadRow` escribe `oferta`, `rol`, `operaciones_mes`, `mutuarias`, `plazo`, `paso_embudo` y
  `calificacion`), `src/lib/hubspot.ts` (`toHubSpotProperties` manda `iapro_paso_embudo` e `iapro_calificacion` y nunca
  las respuestas de la oferta), `src/lib/calificacion.ts` (`Resultado`, `pasoTrasPreguntas`) y
  `src/components/funnel/DiscardScreen.tsx` (recibe `titulo`, `texto`, `boton` y `href`).
- Skills de proyecto: `reglas-proyecto` §Reglas de descarte (RN-17 vive en `src/lib/ofertas/escritura.ts` y se calcula
  en el navegador; su descarte ofrece los videos y la prueba gratis, no Instagram) · `plataforma-datos` (HubSpot sin
  propiedades nuevas, D3) · `stack-app` (textos en `src/content/`, valores públicos en `src/config/publico.ts`).
- Sin ADR ni RO del tema (contexto.md). Sin adjuntos. El issue no trae «Respuestas».

## 3. Alcance
**SÍ**
- `calificarEscritura(respuestas: RespuestasEscritura): Resultado` en `src/lib/ofertas/escritura.ts`, con las reglas
  de RN-17: `rol = otro` → `no_es_para_ti` (gana sobre todo); `mutuarias = no` → `no_es_para_ti`;
  `operaciones = ninguna` o `plazo = explorando` → `no_es_momento`; lo demás → `califica`.
- El descartado de la oferta queda en Supabase y en el CRM con `paso = preguntas` y su motivo: el cuerpo que arma el
  flujo con `pasoTrasPreguntas` (de `src/lib/calificacion.ts`, reutilizado) y `calificarEscritura` pasa por
  `leadSchema`, `toLeadRow` y `toHubSpotProperties` con esos valores (se prueba; no se cambia ninguno de los tres).
- Textos de descarte de la oferta en `src/content/escritura.ts` como `descarte.noEsParaTi` y `descarte.noEsMomento`
  (misma forma `{ titulo, texto, boton }` que `descarte` de `src/content/landing.ts`), literales del diseño §12.4. Si
  el bloque 1 (RF-45) ya los dejó así, este bloque no los reescribe.
- `descarteEscritura(resultado, saasUrl)` en `src/lib/ofertas/escritura.ts`: devuelve las props de `DiscardScreen`
  (`titulo`, `texto`, `boton`, `href`); «no es para ti» → `href = "/escritura/videos"`; «todavía no es el momento» →
  `href = <saasUrl sin «/» final>/crear-cuenta`. Ninguna de las dos lleva a Instagram.
- `saasEscrituraUrl: "https://juridico.iapro.cl"` en `src/config/publico.ts` (Spec RF-54), si el bloque 1 no la agregó.
- `src/lib/ofertas/escritura.ts` es lógica pura que corre en el navegador: no importa nada del servidor ni lee
  variables de entorno (la URL del SaaS la resuelve quien llama, con `valorPublico`).

**NO**
- Conectar `calificarEscritura` y `descarteEscritura` a `Funnel` y a `/escritura/empezar`, resolver
  `NEXT_PUBLIC_SAAS_ESCRITURA_URL` con `valorPublico`, las 4 preguntas en pantalla y su prueba «cada pregunta usa
  exactamente los valores de la tabla» (→ #74 RF-46, bloque 3 de esta tanda · Spec §6.4 RF-46: «`Funnel` recibe
  textos, preguntas y calificación por oferta»).
- El token, `origen=embudo` y los UTM del enlace a la prueba gratis, y `src/lib/enlaces-saas.ts` (tanda D, sin número
  de issue aún · Spec §6.7 RF-54; recepción «Pedidos hermanos»). Aquí el botón va a `<saasEscrituraUrl>/crear-cuenta`
  sin token.
- La página `/escritura/videos` (tanda D · Spec §6.8 RF-56). Aquí solo se enlaza.
- Cambiar `src/lib/calificacion.ts`, `src/lib/calificacion.test.ts`, `src/content/landing.ts`,
  `src/components/funnel/DiscardScreen.tsx`, `src/lib/lead.ts`, `src/lib/supabase.ts`, `src/lib/hubspot.ts` o
  `src/lib/registroLead.ts`: las reglas del Diagnóstico (RN-01, RN-02) y el registro del lead (tanda A) quedan igual.
- Poner `etapa_venta = calificado` al calificar (ninguna RF lo pide; ver §8 y P1).
- Crear una propiedad u opción nueva en HubSpot (skill `plataforma-datos`, D3): las respuestas de la oferta no van a
  HubSpot.
- Una dependencia nueva.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/ofertas/escritura.ts` | crear | `calificarEscritura` y `descarteEscritura` (C1 a C4, C7 a C9, C11) |
| `src/lib/ofertas/escritura.test.ts` | crear | pruebas de C1 a C10 (el bloque 3, RF-46, le suma después la suya) |
| `src/content/escritura.ts` | modificar | `descarte.noEsParaTi` y `descarte.noEsMomento` del diseño §12.4 (el archivo lo crea el bloque 1; si aún no existe, se crea con solo este `descarte`) (C6) |
| `src/config/publico.ts` | modificar | `saasEscrituraUrl: "https://juridico.iapro.cl"` si no está (C10) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 74`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/74/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (solo lo propio de esta tarea):
- **C1** · Dado `{ rol: "otro", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" }` y también
  `{ rol: "otro", operaciones: "ninguna", mutuarias: "no", plazo: "explorando" }` · Cuando se llama
  `calificarEscritura` con cada uno · Entonces devuelve `"no_es_para_ti"` en los dos (el rol gana sobre las demás
  reglas).
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C1 · otro gana»
- **C2** · Dado `{ rol: "titular", operaciones: "6-15", mutuarias: "no", plazo: "este_mes" }` y también
  `{ rol: "procurador", operaciones: "ninguna", mutuarias: "no", plazo: "explorando" }` · Cuando se llama
  `calificarEscritura` con cada uno · Entonces devuelve `"no_es_para_ti"` en los dos («no es para ti» gana sobre
  «todavía no es el momento»).
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C2 · no hago escrituras descarta»
- **C3** · Dado `{ rol: "titular", operaciones: "ninguna", mutuarias: "si", plazo: "este_mes" }`,
  `{ rol: "abogado", operaciones: "16-40", mutuarias: "a_veces", plazo: "explorando" }` y
  `{ rol: "abogado", operaciones: "ninguna", mutuarias: "a_veces", plazo: "explorando" }` · Cuando se llama
  `calificarEscritura` con cada uno · Entonces devuelve `"no_es_momento"` en los tres.
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C3 · ninguna o mirando es no es momento»
- **C4** · Dadas las 48 combinaciones de `rol` ∈ {`titular`, `abogado`, `procurador`}, `operaciones` ∈ {`1-5`,
  `6-15`, `16-40`, `41+`}, `mutuarias` ∈ {`si`, `a_veces`} y `plazo` ∈ {`este_mes`, `1-3_meses`} · Cuando se llama
  `calificarEscritura` con cada una · Entonces todas devuelven `"califica"`; y recorriendo las 180 combinaciones de
  `ROLES_ESCRITURA` × `OPERACIONES_ESCRITURA` × `MUTUARIAS_ESCRITURA` × `PLAZOS_ESCRITURA` (de `src/lib/lead.ts`), cada
  resultado es uno de `"califica"`, `"no_es_para_ti"` o `"no_es_momento"` y `"califica"` sale exactamente 48 veces.
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C4 · lo demás califica»
- **C5** · Dadas las respuestas `{ rol: "otro", operaciones: "1-5", mutuarias: "si", plazo: "este_mes" }` y el email
  inventado `prueba@ejemplo.cl` · Cuando el cuerpo `{ email, paso: pasoTrasPreguntas(r), oferta: "escritura",
  respuestasEscritura: respuestas, calificacion: r }` (con `r = calificarEscritura(respuestas)`) pasa por
  `leadSchema.parse`, `toLeadRow` y `toHubSpotProperties` · Entonces la fila trae `paso_embudo: "preguntas"`,
  `calificacion: "no_es_para_ti"`, `oferta: "escritura"`, `rol: "otro"` y `mutuarias: "si"`; las propiedades de
  HubSpot traen `iapro_paso_embudo: "preguntas"` e `iapro_calificacion: "no_es_para_ti"` y no traen las claves
  `iapro_rol`, `iapro_plazo`, `iapro_tamano_empresa` ni `iapro_proceso_principal`. Con
  `{ rol: "titular", operaciones: "ninguna", mutuarias: "si", plazo: "este_mes" }` lo mismo con `"no_es_momento"`.
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C5 · el descartado queda en Supabase y en el CRM con paso
  preguntas y su motivo»
- **C6** · Dado `src/content/escritura.ts` · Cuando se importa `descarte` · Entonces `descarte.noEsParaTi.titulo` es
  «Esto es para estudios que escrituran mutuos hipotecarios», `descarte.noEsParaTi.boton` es «Ver cómo funciona»,
  `descarte.noEsMomento.titulo` es «Cuando tengas la primera operación, aquí estamos», `descarte.noEsMomento.boton` es
  «Probar gratis 14 días», y cada uno de los seis textos (`titulo`, `texto` y `boton` de los dos) aparece tal cual en
  `docs/embudo-escritura/01-diseno-construccion.md` (leído con `readFileSync`; los `texto` son los de la línea 326 y
  327, §12.4).
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C6 · los textos de descarte están tal cual en §12.4»
- **C7** · Dado `saasUrl = "https://juridico.iapro.cl"` · Cuando se llama `descarteEscritura("no_es_para_ti", saasUrl)`
  · Entonces devuelve `{ titulo, texto, boton }` iguales a `descarte.noEsParaTi` de `src/content/escritura.ts` y
  `href: "/escritura/videos"`.
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C7 · no es para ti lleva a los videos»
- **C8** · Dado `saasUrl = "https://juridico.iapro.cl/"` (con «/» final) y también `"https://juridico.iapro.cl"` · Cuando
  se llama `descarteEscritura("no_es_momento", saasUrl)` · Entonces devuelve `{ titulo, texto, boton }` iguales a
  `descarte.noEsMomento` y `href: "https://juridico.iapro.cl/crear-cuenta"` en los dos casos.
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C8 · no es el momento lleva a la prueba gratis»
- **C9** · Dados los dos resultados de C7 y C8 · Cuando se revisan sus cuatro campos · Entonces ninguno contiene
  «instagram» ni «@iapro.cl» (sin distinguir mayúsculas), ningún `href` es `INSTAGRAM_URL` de
  `src/content/landing.ts`, y ningún texto contiene «IA que redacta».
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C9 · el descarte de la oferta no lleva a Instagram»
- **C10** · Dado `src/config/publico.ts` · Cuando se importa `publico` · Entonces `publico.saasEscrituraUrl` es
  `"https://juridico.iapro.cl"` y `publico.calendlyUrl` sigue siendo `"https://calendly.com/sergio-morales-iapro/30min"`.
  · **Verifica:** `src/lib/ofertas/escritura.test.ts` › «C10 · la URL del SaaS por defecto es la de la Spec»
- **C11** · Dado `src/lib/ofertas/escritura.ts` · Cuando se corre
  `grep -nE "lib/(supabase|hubspot|registroLead|proveedores)|process\.env|use client" src/lib/ofertas/escritura.ts`
  · Entonces la salida es vacía (código de salida 1): la calificación es pura, corre en el navegador y no toca el
  servidor ni las variables.
  · **Verifica:** el comando de arriba (es una revisión de dependencias; vitest no la mide).
- **C12** · Dado el Diagnóstico sin cambios · Cuando se corre `pnpm vitest run src/lib/calificacion.test.ts
  src/lib/embudo.test.ts src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/hubspot.test.ts` · Entonces todas las
  pruebas pasan (RN-01, RN-02 y el registro del lead siguen igual).
  · **Verifica:** el comando de arriba, con «Test Files» y «Tests» sin `failed`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura nueva a la base ni al orquestador: el bloque es lógica pura y textos. El
  descartado se guarda por el camino que ya existe (`POST /api/lead` → `registrarLead`), que este bloque no cambia.
- **Riesgo de seguridad:** ninguno nuevo; sin secretos, sin datos personales (el email de C5 es inventado). La URL del
  SaaS es pública (no es secreto).
- **Nivel esperado:** `medio` para el bloque, por `src/config/publico.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json`: «valores públicos de producción»); el resto (`src/lib/ofertas/**`, `src/content/escritura.ts`)
  es `bajo`. La tanda ya va en `medio` por `src/app/api/calendly/route.ts` (recepción). Lo subiría a `alto`: tocar
  `content/legal/**`, `package.json` o cualquier archivo de la tabla alta de `scripts/fabrica/riesgo.mjs`.
- **S1** · El botón «Probar gratis 14 días» del descarte va a `<saasEscrituraUrl>/crear-cuenta` sin token ni UTM hasta
  la tanda D (Spec RF-54 fija esa ruta de entrada y que el descarte la usa; recepción «Dudas: prueba gratis sin token»).
- **S2** · «Ver cómo funciona» enlaza a `/escritura/videos`, que no existe hasta la tanda D (Spec RF-56). La oferta no se
  lanza antes de la última tanda (plan de tandas §4; skill `plataforma-automatizacion`: lo nuevo se activa en la última
  tanda), así que el enlace roto no llega a un prospecto.
- **S3** · Los textos de descarte siguen la forma `{ titulo, texto, boton }` de `descarte` en `src/content/landing.ts`
  para que `Funnel` (RF-46) los intercambie por oferta sin un componente nuevo; `DiscardScreen` ya recibe `href`.
- **S4** · El descartado de la oferta queda en HubSpot solo con `iapro_paso_embudo` e `iapro_calificacion`, valores
  que ya existen en el portal (`CALIFICACIONES` y `PASOS` de `src/lib/lead.ts`): no hace falta ninguna opción nueva
  (skill `plataforma-datos`, D3).

## 7. Preguntas abiertas
- P1 · Al calificar en la oferta `escritura`, ¿la app pone `etapa_venta = calificado`? RN-17 no lo dice y ninguna RF lo
  asigna; RN-18 solo fija el orden de las etapas y RF-47 vuelve a `calificado` al cancelar. Este bloque no lo hace ·
  **Bloquea:** no · **Se resuelve con:** Spec §6.4 RN-17 y §6.5 RN-18 (decisión de Sergio; la tanda C, RF-51 y RN-18,
  es la que mueve etapas).
- P2 · El botón a la prueba gratis del descarte (C8) y el de la landing (RF-45, bloque 1) deben llevar al mismo destino
  (`<saasEscrituraUrl>/crear-cuenta`). Si la spec de RF-45 elige otro, el bloque de integración (INT-1) los iguala con
  la ruta de Spec RF-54 · **Bloquea:** no · **Se resuelve con:** Spec §6.7 RF-54.

## 8. Fuera de la Spec
- Que la calificación de la oferta cambie `etapa_venta` (de `lead` a `calificado`): ninguna RF ni RN lo pide (P1).
- La variante visual del botón por descarte (`variante: 'primario'` y `'acento'` del prototipo
  `docs/embudo-escritura/v0/flujo/content/escritura.ts`): ni la Spec ni el diseño §12.4 la piden; `DiscardScreen` usa
  su botón de siempre.
- La URL fija `https://juridico.iapro.cl/crear-cuenta` del prototipo v0: aquí sale de `saasEscrituraUrl` (Spec RF-54).
