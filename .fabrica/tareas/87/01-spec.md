# Spec · tarea 87 · docs: la Spec marca «pendiente» lo que ya está construido (RF-42, RF-43, RF-44, RF-50)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** docs · **Scope:** embudo-iapro · **Issue:** #87

## 1. Objetivo
Poner al día la columna «Estado» de la Spec para los requisitos de §6.3 y §6.4 que las tandas A (#66) y B (#74) ya
construyeron con su prueba, con la fecha, y regenerar el mapa. Es para todo agente y para Sergio: hoy la Spec, que
es la fuente que manda, dice «pendiente» («aún no existe») de código que existe y tiene su prueba.

## 2. Contexto (fuentes)
- Nota metodológica de la Spec (línea 18): «construido» = está en `main` con su prueba o su criterio comprobable en el
  código; «pendiente» = aún no existe. Estados con fecha ya usados: `retirada (26-nov-2026)`, `cerrado (14-dic-2026)`.
- Spec §6 (intro: «todo requisito de esta sección nace `pendiente`», no se cambia) · Spec §6.3 (RF-42, RF-43, RF-44,
  RN-15, RN-16) · Spec §6.4 (RF-45 a RF-50, RN-17) · Spec §6.5 a §6.9 (RF-51 a RF-59, RN-18 a RN-23: siguen
  pendientes). Leídas por el mapa; ningún ID de §6 lleva ⚠.
- RO-01 (`docs/brain/reglas/spec.md`): solo se dispara si cambia una RF, un secreto o una ruta; este cambio es solo de
  estado, no la dispara.
- Mapa: `scripts/brain/spec-mapa.mjs` solo lee los estados `retirada`, `superseded` y `cerrada`; cambiar `pendiente`
  por `construido` solo mueve la línea `sha256` del mapa, pero `pnpm spec:check` falla si no se regenera.
- Premisa medida (FA-48), con Glob y Grep sobre la rama (que parte de `origin/dev`):
  - Tanda A (#66, cerrada, auditoría PASA, PR #67; bloques RF-42+RF-50, RF-43, RF-44+RN-15+RN-16): existen
    `supabase/migrations/20261214120000_embudo_escritura.sql`, `src/lib/migracion-escritura.test.ts` (RF-42 · C8–C16,
    RF-50 · C1–C7), `src/lib/supabase.test.ts` («C5 · toLeadRow con oferta escritura», «C6 · sin oferta sigue siendo
    diagnostico»), `src/lib/lead.test.ts` (RF-42), `src/lib/proveedores/*` con `hubspot-crm.test.ts` («C9 · crea el
    negocio en la etapa pedida», «C10 · mueve el negocio», «C15 · no crea propiedades») y `elegir.test.ts` («C2 ·
    elegirProveedor devuelve ninguno…»), `src/lib/salidas.test.ts`, `src/lib/salidas-rutas.test.ts`,
    `src/lib/salidas-n8n.test.ts`, `src/lib/n8n-sin-negocio.test.ts` (RN-15), `src/lib/registroLead.test.ts` («C1 · con
    oferta escritura y HubSpot caído responde 202 y la salida queda pendiente», RN-16) y
    `src/lib/integracion-cerebro.test.ts`.
  - Tanda B (#74, cerrada, PR #78; la recepción la creía «en curso»): existen `src/app/escritura/page.tsx`,
    `empezar/page.tsx`, `gracias/page.tsx`, `src/lib/escritura.test.ts` (RF-45 · C1–C3, RF-49 «C4 · gracias sin ID de
    video no muestra la sección»; la recepción no lo encontró), `src/lib/ofertas/escritura.test.ts` (RN-17 · C1–C4,
    RF-46 · C1), `src/lib/lead.test.ts` («RF-46 · C7 · el flujo de escritura manda oferta en las 4 llamadas»),
    `src/lib/calendly-webhook.test.ts` (RF-47 · C5, C10), `src/lib/calendly.test.ts` (RF-47 · C2, «C1 · con oferta
    escritura la ruta de gracias es /escritura/gracias»), `src/lib/avisos.test.ts` (RF-48 · C2–C6) y
    `src/lib/integracion-escritura.test.ts`.
  - Siguen sin existir lo que piden los criterios de RF-51 a RF-59 y RN-18 a RN-23: `src/lib/enlaces-saas.test.ts`,
    `src/lib/etapas.test.ts`, `src/lib/crm-etapas.test.ts`, `src/lib/conversion.test.ts`, `src/lib/social.test.ts`,
    `src/lib/publicaciones.test.ts`, `src/lib/correos/`, `src/app/escritura/videos/`, `src/app/api/{crm,conversion,
    social,publicaciones}/` y la columna `crm_negocio_id`. `docs/embudo-escritura/publicaciones.md` existe, pero sus
    filas 2 a 8 usan enlaces abreviados (`…&utm_content=…`) y las 6 y 8 no tienen enlace: el criterio de RF-57 («cada
    enlace de la tabla lleva `utm_source`, `utm_medium`, `utm_campaign` y `utm_content`») no se cumple.
  - No medido aquí (esta sesión no tiene `git`): si esos archivos ya están en `origin/main`. Lo mide C1 y C2.

## 3. Alcance
**SÍ**
- Cambiar «pendiente» por el estado construido con fecha en las 6 filas de la tanda A: RF-42, RF-43, RF-44 (§6.3,
  tabla de RF), RN-15, RN-16 (§6.3, tabla de RN) y RF-50 (§6.4).
- Cambiar «pendiente» por el estado construido con fecha en las 6 filas de la tanda B: RF-45, RF-46, RF-47, RF-48,
  RF-49 (§6.4, tabla de RF) y RN-17 (§6.4, tabla de RN). Es la «revisión de paso» que pide el issue.
- El texto del estado sale de la nota metodológica de la Spec (línea 18): `construido (17-dic-2026)` si el archivo de
  integración de la tanda está en `origin/main`; si no, `construido en dev (17-dic-2026)` (S1, S2, P1).
- Regenerar `docs/brain/spec-mapa.md` con `pnpm spec:mapa` en el mismo commit que cambia la Spec.

**NO**
- Cambiar el texto de un requisito o de su criterio verificable, aunque no calce con lo construido (issue: «No cambiar
  ni un requisito»): las diferencias que se ven van a §7 como preguntas para Sergio y al cuerpo del PR.
- Cambiar la nota metodológica (línea 18), la intro de §6 («nace `pendiente`»), la portada o el historial de
  versiones, ni subir la versión de la Spec (el issue pide solo la columna de estado).
- Tocar el estado de RF-51 a RF-59 y RN-18 a RN-23 (§6.5 a §6.9): su criterio no se cumple en el repo (§2).
- Tocar estados fuera de §6 (RNF-07, RNF-08 en §4; TBD-13 en §5): el issue limita la revisión a §6 (ver §8).
- Tocar código de `src/`, pruebas, migraciones, `docs/embudo-escritura/**`, `CLAUDE.md` o las skills de proyecto
  (`.claude/**` está cerrado por el candado; issue: «No tocar código de `src/`»).
- Editar `docs/brain/spec-mapa.md` a mano: solo se regenera.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | modificar | la celda «Estado» de las 12 filas de §3 SÍ, nada más |
| `docs/brain/spec-mapa.md` | modificar | regenerado con `pnpm spec:mapa` (cambia solo la línea `sha256`) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 87`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/87/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (carril sin código: cada Cn se verifica con un comando; el constructor corre `git fetch origin dev main`
antes):
- **C1** · Dado `git ls-tree -r --name-only origin/main -- src/lib/integracion-cerebro.test.ts` (el archivo de
  integración de la tanda A) · Cuando se actualiza la Spec · Entonces las filas RF-42, RF-43, RF-44, RF-50, RN-15 y
  RN-16 dicen en su celda «Estado» `construido (17-dic-2026)` si ese comando imprime la ruta, o
  `construido en dev (17-dic-2026)` si no imprime nada
  · **Verifica:** con la ruta impresa, `grep -cE '^\| (RF-42|RF-43|RF-44|RF-50|RN-15|RN-16) \|.*\| construido \(17-dic-2026\) \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `6`;
  sin ruta, `grep -cE '^\| (RF-42|RF-43|RF-44|RF-50|RN-15|RN-16) \|.*\| construido en dev \(17-dic-2026\) \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `6`.
- **C2** · Dado `git ls-tree -r --name-only origin/main -- src/lib/integracion-escritura.test.ts` (el archivo de
  integración de la tanda B) · Cuando se actualiza la Spec · Entonces las filas RF-45, RF-46, RF-47, RF-48, RF-49 y
  RN-17 dicen en su celda «Estado» `construido (17-dic-2026)` si ese comando imprime la ruta, o
  `construido en dev (17-dic-2026)` si no imprime nada
  · **Verifica:** con la ruta impresa, `grep -cE '^\| (RF-45|RF-46|RF-47|RF-48|RF-49|RN-17) \|.*\| construido \(17-dic-2026\) \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `6`;
  sin ruta, `grep -cE '^\| (RF-45|RF-46|RF-47|RF-48|RF-49|RN-17) \|.*\| construido en dev \(17-dic-2026\) \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `6`.
- **C3** · Dado la Spec tras el cambio · Cuando se buscan las 12 filas de C1 y C2 con el estado viejo · Entonces
  ninguna dice `pendiente`
  · **Verifica:** `grep -cE '^\| (RF-4[2-9]|RF-50|RN-1[5-7]) \|.*\| pendiente \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `0`.
- **C4** · Dado RF-51 a RF-59 y RN-18 a RN-23 (§6.5 a §6.9), cuyo criterio no se cumple en el repo · Cuando se
  actualiza la Spec · Entonces las 15 filas siguen con el estado `pendiente`
  · **Verifica:** `grep -cE '^\| (RF-5[1-9]|RN-1[89]|RN-2[0-3]) \|.*\| pendiente \|' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `15`.
- **C5** · Dado la Spec de `origin/dev` · Cuando se compara con la rama · Entonces cambian exactamente 12 líneas y en
  cada una solo cambia la palabra del estado: lo único quitado es `pendiente` y lo único agregado es
  `construido (17-dic-2026)` o `construido en dev (17-dic-2026)`
  · **Verifica:** `git diff --numstat origin/dev...HEAD -- docs/_md/Embudo_iapro_Especificacion_v0_4_0.md ':(exclude).fabrica'` → `12	12	docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`;
  y `git diff -U0 --word-diff=porcelain origin/dev...HEAD -- docs/_md/Embudo_iapro_Especificacion_v0_4_0.md ':(exclude).fabrica' | grep -E '^[-+]' | grep -vE '^(---|\+\+\+) ' | sort | uniq -c`
  → solo las líneas `-pendiente` (12 en total) y `+construido (17-dic-2026)` y/o `+construido en dev (17-dic-2026)`
  (12 en total entre las dos), sin ninguna otra.
- **C6** · Dado la Spec cambiada · Cuando se regenera el mapa · Entonces `pnpm spec:check` termina en 0, imprime
  `✔ docs/brain/spec-mapa.md al día` y `0 errores`, y en el mapa cambia solo la línea `sha256`
  · **Verifica:** `pnpm spec:check; echo $?` → incluye `al día`, `0 errores` y termina en `0`;
  `git diff --numstat origin/dev...HEAD -- docs/brain/spec-mapa.md ':(exclude).fabrica'` → `1	1	docs/brain/spec-mapa.md`.

## 6. Riesgos y supuestos
- **Riesgo · datos:** ninguna escritura en la base ni en el orquestador; solo dos `.md`. Nada irreversible.
- **Riesgo · nivel esperado: alto**, por `docs/_md/**` (contrato de riesgo): nunca auto-merge, lo mezcla Sergio.
  `docs/brain/spec-mapa.md` no está en la lista alta. Nada más lo puede subir: ya es el máximo.
- **Riesgo · medición que cambia:** si `main` recibe la promoción de `dev` entre la construcción y la auditoría, C1 y
  C2 cambian de rama esperada; el auditor mide con el `origin/main` del momento y, si la salida de `git ls-tree` ya
  no calza con el texto escrito, lo informa como FALLA de C1/C2 (se corrige con una vuelta, sin decisión de producto).
- **Riesgo · gate en Windows:** `spec:check` falla en el PC de Sergio por CRLF (issue); se regenera y comprueba en la
  nube.
- **S1** · La fecha es la del día en que se comprobó el estado y se recibió el pedido, `17-dic-2026` (issue: «con la
  fecha»; formato de fecha de la Spec: `cerrado (14-dic-2026)`). No se usa la fecha de cada merge porque no queda en
  ningún archivo del repo.
- **S2** · Si el código está en `dev` pero no en `main`, la Spec no permite escribir solo «construido» (línea 18) y
  tampoco «pendiente» («aún no existe» es falso): se escribe `construido en dev (17-dic-2026)`, que dice el hecho sin
  cambiar la definición (fuente: Spec línea 18; precedente de estado compuesto: RNF-02, «construido para … ;
  pendiente para …»; `CLAUDE.md` §Cómo trabajar 7: lo ambiguo se construye con el supuesto escrito). P1 lo confirma.
- **S3** · Una tanda está en `main` si su archivo de integración (`integracion-cerebro.test.ts`,
  `integracion-escritura.test.ts`) lo está: ese archivo llega solo con el PR completo de la tanda (estado de #66 y #74).
- **S4** · «Con su prueba» se cumple si existe en el repo la prueba que nombra el criterio de la Spec, aunque el nombre
  del caso lleve un prefijo `Cn ·` o se reparta en dos casos (§2, premisa medida). La auditoría de #74 marcó 2
  criterios de su spec de tarea (RF-45 · C1 y C13) y la navegación a `/escritura/videos`: no cambian el estado, van a
  P2 y P3.
- **S5** · Que la migración de RF-42 y RF-50 esté aplicada en producción (dice el issue) no es parte de «construido»
  (la Spec mide el código, no la base): no se verifica aquí.

## 7. Preguntas abiertas
(Todas van juntas al cuerpo del PR para Sergio; ninguna bloquea.)
- P1 · Si el código de la tanda sigue solo en `dev`: ¿te sirve el estado «construido en dev (17-dic-2026)» hasta que
  pase a `main`, o prefieres cambiar la definición de la nota metodológica? · **Bloquea:** no · **Se resuelve con:**
  Spec línea 18; S2.
- P2 · RF-45: su criterio pide que cada texto de `src/content/escritura.ts` esté en `01-diseno-construccion.md` §12,
  pero «Ver el video» (botón de `/escritura/gracias`) solo está en §10 del diseño y la prueba compara contra el
  documento entero (auditoría de #74). ¿Se suma «Ver el video» al §12.5 del diseño o se cambia el criterio de RF-45? ·
  **Bloquea:** no · **Se resuelve con:** Spec RF-45; `src/lib/escritura.test.ts` caso «RF-45 · C1».
- P3 · RN-17: el descarte «no es para ti» de la oferta ofrece los videos y enlaza `/escritura/videos`, que no existe
  hasta RF-56 (404 medido por la auditoría de #74). ¿Lo aceptas así hasta la tanda de RF-56? · **Bloquea:** no ·
  **Se resuelve con:** Spec RN-17 y RF-56.
- P4 · RF-57: `docs/embudo-escritura/publicaciones.md` ya existe, pero sus filas 2 a 8 usan enlaces abreviados y las 6
  y 8 no tienen enlace, así que su criterio no se cumple y queda «pendiente». ¿Se completa en la tanda de RF-57? ·
  **Bloquea:** no · **Se resuelve con:** Spec RF-57.
- P5 · RF-47 y RF-48 usan además la migración `20261216120000_lead_por_email.sql`: ¿ya la aplicaste en producción? (no
  cambia el estado; sin ella la cita de la oferta no se guarda) · **Bloquea:** no · **Se resuelve con:** Spec RF-47.

## 8. Fuera de la Spec
- RNF-08 (§4, adaptadores y batería de contrato) parece estar en la misma situación (su criterio se cumple con
  `src/lib/proveedores/`), y TBD-13 (§5, proyecto de Supabase de producción con la migración aplicada) podría estar
  cumplido; el issue limita la revisión a §6, así que no entran: quedan como pregunta para Sergio en el PR.
- `CLAUDE.md` raíz («§6, pendiente de construir») y las skills `plataforma-datos`, `plataforma-automatizacion`,
  `reglas-proyecto` y `stack-app` todavía dicen «aún no existe» de `src/lib/proveedores/`, `src/lib/ofertas/`,
  `src/content/escritura.ts` y `src/content/email-escritura.ts`, que ya existen. El issue supone lo contrario («las
  skills ya describen el repo real»). Corregirlas es otro pedido (RO-01; `.claude/**` está cerrado para la fábrica).
