# Spec · tarea 86 · registro de qué migraciones de Supabase están aplicadas en producción

Estado: LISTA

- **Interfaz:** APP · **Tipo:** chore · **Scope:** embudo-iapro · **Issue:** #86

## 1. Objetivo
Quien prepara o aprueba una promoción `dev` → `main` (Sergio, o una sesión con su OK) y quien construye una
migración nueva hoy no tienen dónde ver si cada archivo de `supabase/migrations/` ya está aplicado en el Supabase de
producción: se aplican a mano y ninguna prueba lo detecta. Esta tarea agrega al brain un registro escrito (una fila
por archivo, con estado y fecha) y la regla RO-02 que obliga a mantenerlo y a revisarlo antes de promover.

## 2. Contexto (fuentes)
- Issue #86, «Qué construir» y «Decisión ya tomada, no hay que preguntar»: registro en `docs/brain/` con su fila en el
  INDICE; regla escrita (toda tanda que agregue una migración la anota; la promoción `dev` → `main` se revisa contra el
  registro); solo nombres de archivo y fechas; estado inicial = las tres migraciones existentes, aplicadas el 16-dic-2026.
- Issue #86, «El problema»: `20261214120000_embudo_escritura.sql` estuvo dos días en `dev` sin existir en la base; el
  gate no lo puede comprobar (sin credenciales de Supabase; innegociable 3 del `CLAUDE.md` raíz: las pruebas nunca
  llaman servicios reales).
- Spec §2.5 (Supabase fuente principal; la tabla nace de `supabase/migrations/20261128200000_leads.sql`) y RF-42 (la
  migración de la oferta `escritura`): solo como contexto; ninguna RF ni RN pide este registro (ver §8).
- RF-51 y RN-23: pendientes en la Spec; sus piezas (`crm_negocio_id`, `interacciones_purgar()`) no existen en ninguna
  migración y no entran aquí (issue #86, «Una aclaración»).
- Skill `plataforma-datos` §Supabase es la fuente principal: las migraciones se aplican en el proyecto de producción
  (riesgo alto) y la fábrica nunca habla con él.
- `docs/brain/reglas/spec.md` RO-01: formato de una regla (Síntoma, Causa, Regla, «Desde <fecha>, #n») y única RO
  vigente; la nueva toma **RO-02**. `scripts/brain/verificar-brain.mjs` (`pnpm brain:check`): numeración RO sin
  saltos ni duplicados y rutas en backticks de `docs/brain/**` que existan.
- `docs/brain/infra-y-cuentas.md` §1 y §3: el Supabase del embudo es el proyecto `embudo-iapro` (organización
  `iapro-embudo`, cuenta @iapro.cl); aquí no va ningún secreto. `docs/guias/tus-pasos.md` paso 4: la migración se
  aplica en el «SQL Editor» del panel.
- `docs/brain/puesta-en-marcha.md` §A paso 4: el PR de `dev` a `main` lo abre una sesión con OK de Sergio y lo
  mergea Sergio.

## 3. Alcance
**SÍ**
- Crear `docs/brain/migraciones-aplicadas.md`: tabla `| Migración | Estado en producción | Desde |` con una fila por
  cada archivo de `supabase/migrations/` (ruta completa entre backticks), los dos estados posibles (`aplicada` con su
  fecha `D-mmm-AAAA`; `pendiente` con `—`), a qué proyecto se refiere (Supabase **iapro** · **PRODUCCIÓN**, proyecto
  `embudo-iapro`, por nombre y con enlace a `infra-y-cuentas.md` §3) y un puntero a RO-02.
- Estado inicial: las tres migraciones del repo en `aplicada` · `16-dic-2026`.
- Crear `docs/brain/reglas/migraciones.md` con **RO-02** en el formato de RO-01 (Síntoma, Causa, Regla, «Desde
  2026-12-16, #86»). La regla dice: (a) todo PR que agregue un archivo a `supabase/migrations/` agrega en el mismo PR
  su fila `pendiente` al registro; (b) quien la aplica en producción cambia esa fila a `aplicada` con la fecha;
  (c) antes de mergear el PR de `dev` a `main` se compara `supabase/migrations/` de `dev` con el registro y, si un
  archivo falta o está `pendiente`, primero se aplica y se anota; (d) por qué es escrito: el gate no tiene
  credenciales de Supabase.
- Agregar al `docs/brain/INDICE.md` una fila (o dos) que enlace el registro y la regla, sin cambiar las filas que ya
  están.

**NO**
- Cambiar, renombrar o agregar archivos en `supabase/migrations/` (ni crear `crm_negocio_id` ni
  `interacciones_purgar()`: RF-51 y RN-23 siguen pendientes y no se construyen sin su issue).
- Un script, workflow, prueba o chequeo del gate que consulte Supabase (issue #86: «no se puede comprobar desde el
  gate»; innegociable 3 del `CLAUDE.md` raíz).
- Editar `docs/brain/puesta-en-marcha.md`, `docs/brain/infra-y-cuentas.md`, la plantilla de PR o `docs/guias/`
  (la regla vive en RO-02; ver P2).
- Editar la skill `plataforma-datos` (`.claude/`, cerrada por el candado), `plataformas/supabase/*`,
  `scripts/fabrica/riesgo.mjs` o `factory.config.json` (ver P3).
- Tocar la Spec (`docs/_md/`) o su mapa, o escribir en `docs/aprendizajes.md` (la bitácora es del bibliotecario).
- Escribir en el registro o en la regla el ref del proyecto, su URL, una clave, una contraseña o una cadena de conexión.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `docs/brain/migraciones-aplicadas.md` | crear | registro: una fila por archivo de `supabase/migrations/` con estado y fecha; estados y puntero a RO-02 |
| `docs/brain/reglas/migraciones.md` | crear | RO-02: anotar cada migración nueva, marcarla al aplicarla y revisar el registro antes de `dev` → `main` |
| `docs/brain/INDICE.md` | modificar | fila nueva que enlaza el registro y la regla |

Carril esperado: `sin-codigo` (solo `.md`): sin pruebas en rojo; cada Cn se verifica con el comando que dice.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 86`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo lo propio de esta tarea; todos los comandos desde la raíz del repo, en bash; en los patrones,
un `.` reemplaza al backtick que rodea la ruta en la tabla):
- **C1** · Dado `supabase/migrations/` con sus 3 archivos `.sql` · Cuando se cuentan las filas del registro que
  empiezan con la ruta de una migración · Entonces hay exactamente una fila por archivo y ninguna de más
  · **Verifica:** `for f in supabase/migrations/*.sql; do grep -c "^| .$f. |" docs/brain/migraciones-aplicadas.md; done`
  imprime `1` tres veces, y `grep -cE '^\| .supabase/migrations/' docs/brain/migraciones-aplicadas.md` imprime `3`
  (igual a `ls supabase/migrations/*.sql | wc -l`).
- **C2** · Dado el registro recién creado · Cuando se leen las filas de las tres migraciones · Entonces cada una dice
  `aplicada` en «Estado en producción» y `16-dic-2026` en «Desde», en ese orden de columnas
  · **Verifica:** `grep -cE '^\| .supabase/migrations/[0-9]{14}_[a-z_]+\.sql. \| aplicada \| 16-dic-2026 \|' docs/brain/migraciones-aplicadas.md`
  imprime `3`.
- **C3** · Dado el registro · Cuando alguien que llega desde el INDICE lo lee · Entonces encuentra los dos estados
  posibles escritos entre backticks (`aplicada` y `pendiente`), la cita «RO-02» con el enlace a la regla, y el
  proyecto nombrado como `embudo-iapro`
  · **Verifica:** cada uno de estos comandos imprime un número ≥ `1`:
  ``grep -cF '`pendiente`' docs/brain/migraciones-aplicadas.md`` ·
  ``grep -cF '`aplicada`' docs/brain/migraciones-aplicadas.md`` ·
  `grep -c 'RO-02' docs/brain/migraciones-aplicadas.md` ·
  `grep -cF '](reglas/migraciones.md)' docs/brain/migraciones-aplicadas.md` ·
  `grep -cF 'embudo-iapro' docs/brain/migraciones-aplicadas.md`.
- **C4** · Dado los dos archivos nuevos · Cuando se buscan en ellos datos de conexión o claves · Entonces no hay
  ninguno (issue #86: «solo nombres de archivo y fechas»)
  · **Verifica:** `grep -ciE 'supabase\.co|postgres(ql)?://|sb_secret_|sb_publishable_|password|contraseña|ymoppdobhtffxoojkskt|eyJ' docs/brain/migraciones-aplicadas.md docs/brain/reglas/migraciones.md`
  imprime `docs/brain/migraciones-aplicadas.md:0` y `docs/brain/reglas/migraciones.md:0`.
- **C5** · Dado `docs/brain/reglas/migraciones.md` · Cuando se busca la definición de la regla · Entonces el archivo
  define una sola RO, que es la línea que empieza con `- **RO-02** · `, y trae las tres partes del formato de RO-01
  (`Síntoma:`, `Causa:`, `Regla:`) más «Desde 2026-12-16, #86»
  · **Verifica:** `grep -c '^- \*\*RO-02\*\* · ' docs/brain/reglas/migraciones.md` imprime `1`;
  `grep -cE '^\s*-\s+(\S+\s+)?\*\*RO-[0-9]+' docs/brain/reglas/migraciones.md` imprime `1`; y cada uno de
  `grep -c 'Síntoma:' docs/brain/reglas/migraciones.md` · `grep -c 'Causa:' docs/brain/reglas/migraciones.md` ·
  `grep -c 'Regla:' docs/brain/reglas/migraciones.md` · `grep -cF 'Desde 2026-12-16, #86' docs/brain/reglas/migraciones.md`
  imprime un número ≥ `1`.
- **C6** · Dado RO-02 · Cuando se lee su «Regla:» · Entonces dice con estas palabras literales las tres obligaciones:
  la fila se agrega «en el mismo PR» que la migración, con estado `pendiente` entre backticks; quien la aplica la pasa
  a `aplicada` entre backticks, con la fecha; y el PR «de `dev` a `main`» no se mergea con un archivo que falte o esté
  `pendiente`; y enlaza el registro
  · **Verifica:** cada uno de estos comandos imprime un número ≥ `1`:
  `grep -cF 'en el mismo PR' docs/brain/reglas/migraciones.md` ·
  ``grep -cF '`pendiente`' docs/brain/reglas/migraciones.md`` ·
  ``grep -cF '`aplicada`' docs/brain/reglas/migraciones.md`` ·
  ``grep -cF 'de `dev` a `main`' docs/brain/reglas/migraciones.md`` ·
  `grep -cF '](../migraciones-aplicadas.md)' docs/brain/reglas/migraciones.md`.
- **C7** · Dado `docs/brain/INDICE.md` de `dev` · Cuando se aplica el cambio · Entonces el INDICE enlaza el registro y
  la regla, y ninguna fila que ya estaba se borra ni se cambia
  · **Verifica:** `grep -cF '](migraciones-aplicadas.md)' docs/brain/INDICE.md` y
  `grep -cF '](reglas/migraciones.md)' docs/brain/INDICE.md` imprimen cada uno un número ≥ `1`;
  `git diff origin/dev...HEAD -- docs/brain/INDICE.md ':(exclude).fabrica' | grep -c '^-[^-]'` imprime `0`.
- **C8** · Dado el repo con el cambio · Cuando se corre el verificador del brain · Entonces cuenta RO-02 como regla
  vigente y no avisa un salto ni un duplicado de RO
  · **Verifica:** `pnpm brain:check | grep -cE 'RO: 2 vigentes .*máxima RO-2 ·'` imprime `1`;
  `pnpm brain:check | grep -cE '\[ro-(salto|duplicada)\]'` imprime `0`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras a la base ni al orquestador: el cambio es solo texto del brain. El
  dato «aplicada · 16-dic-2026» lo pone el issue y la fábrica no puede comprobarlo (no habla con Supabase).
- **Riesgo de seguridad:** que el registro copie el ref, la URL o una clave del proyecto; lo cierra C4 (y CE2).
- **Nivel esperado: alto**, por `docs/brain/INDICE.md` y `docs/brain/reglas/**` (contrato de riesgo de la referencia
  de la fábrica): nunca entra solo, lo mergea Sergio. Nada lo puede subir más; `docs/brain/migraciones-aplicadas.md`
  solo sería bajo. Unas 30 a 50 líneas, lejos del límite de 400.
- **Para el constructor:** toda ruta entre backticks en `docs/brain/**` debe existir (`brain:check` da ERROR si no);
  un nombre de migración de ejemplo va con marcador (`AAAAMMDDHHMMSS_nombre.sql`) o sin backticks. No citar FA ni DF
  en esos archivos. El INDICE enlaza con rutas relativas a `docs/brain/` (como sus filas actuales).
- **S1** · Las tres migraciones están aplicadas en el Supabase de producción desde el 16-dic-2026 · Fuente: issue #86
  «Ya quedaron aplicadas…» y «Decisión ya tomada» (lo comprobó Sergio; la fábrica no puede).
- **S2** · La regla vale para todo PR que agregue una migración (tanda o tarea suelta), no solo para las tandas · Fuente:
  el riesgo es el mismo (issue #86 «El problema»: lo que falla es aplicar a mano, no el tipo de pedido).
- **S3** · La fila nace `pendiente` en el PR de la migración y la pasa a `aplicada` quien la aplica (Sergio en el SQL
  Editor o una sesión con su OK) · Fuente: `docs/guias/tus-pasos.md` paso 4 y skill `plataforma-datos` (la fábrica
  nunca habla con producción, así que no puede marcarla ella).
- **S4** · «Se revisa contra ese registro antes de salir» = no se mergea el PR de `dev` a `main` mientras un archivo de
  `supabase/migrations/` de `dev` falte o esté `pendiente` · Fuente: issue #86 «Qué construir» y «El problema» (habría
  reventado en `main`); quién mergea: `docs/brain/puesta-en-marcha.md` §A paso 4.
- **S5** · RO-02 es el siguiente número libre · Fuente: `docs/brain/reglas/` solo define RO-01 (Grep en todo el repo
  sin otra RO-02). Si otra rama abierta tomó RO-02, `brain:check` lo avisa (AVISO, no ERROR) y se renumera.
- **S6** · El registro nombra el proyecto por su nombre (`embudo-iapro`) y enlaza `infra-y-cuentas.md` §3, sin su
  dirección: así cumple «solo nombres de archivo y fechas» del issue sin chocar con la regla de `infra-y-cuentas.md` §1
  (decir de quién es y qué ambiente es) · Fuente: issue #86 «Decisión ya tomada» e `infra-y-cuentas.md` §1 y §3.

## 7. Preguntas abiertas
- P1 · La fila de `20261128200000_leads.sql` queda con «Desde 16-dic-2026», pero la tabla `leads` existe desde antes
  (Spec §2.5, decisión del 28-nov-2026; `infra-y-cuentas.md` §3 la cuenta pausada el 15-dic): ¿se deja la fecha del
  issue o se pone la real? · **Bloquea:** no · **Se resuelve con:** issue #86 «Decisión ya tomada» manda 16-dic-2026;
  Sergio la corrige en la revisión del PR si quiere la fecha real.
- P2 · ¿Además de RO-02, se agrega la revisión como casilla en el paso 4 de `docs/brain/puesta-en-marcha.md` §A o en la
  plantilla del PR de promoción? · **Bloquea:** no · **Se resuelve con:** otra tarea si Sergio lo pide (el issue pide
  solo el registro y la regla).
- P3 · ¿La skill `plataforma-datos` (línea «Tabla y triggers en `supabase/migrations/`») debe apuntar a RO-02, y
  `riesgo.mjs` subir solo `supabase/migrations/**` a alto? · **Bloquea:** no · **Se resuelve con:** propuesta a Sergio
  (FA-03; `.claude/` está cerrado para la fábrica); lo de `riesgo.mjs` ya está capturado para la fábrica.

## 8. Fuera de la Spec
- Todo el pedido es del brain, no de producto: ninguna RF ni RN de la Spec pide un registro de migraciones ni una
  regla de promoción. Entra igual porque el issue #86 lo decide («Decisión ya tomada, no hay que preguntar») y no
  cambia el comportamiento de la app; no se agrega a la Spec (el issue: «el registro vive en `docs/brain/`, no en la
  Spec»).
- `crm_negocio_id` (RF-51) e `interacciones_purgar()` (RN-23): pendientes en la Spec; llegan con su tanda y su
  migración, que entonces anotará su fila `pendiente` por RO-02.
- Una comprobación automática del estado de la base: imposible sin credenciales de Supabase en el CI (issue #86) y
  prohibida en las pruebas (innegociable 3 del `CLAUDE.md` raíz).
