# Spec · bloque 2/6 · tabla publicaciones y migración de purga (tarea 142)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-57 · C1». -->

- **Bloque:** 2/6 · **RF:** RF-57 · **Base:** sí

---

<!-- 01-spec-RF-57.md -->
# Spec · tarea 142 · RF-57 · tabla de publicaciones con enlaces completos en `https://iapro.cl`, su carga en Supabase y la función de purga (bloque 2 de la tanda E)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #142 · **Bloque:** 2/6 «tabla publicaciones y migración de purga» (base)
- **Respuestas aplicadas:** R1 (dominio `https://iapro.cl`) y R7 (solo se responde al comentario con ESCRITURA) de `issue.md` §Respuestas.

## 1. Objetivo
La tabla del primer mes de `docs/embudo-escritura/publicaciones.md` queda con un enlace completo por publicación y por
red (`https://iapro.cl/escritura?` con los cuatro `utm_*`, sin «…» ni el dominio de Railway) y su §2 dice la regla R7.
Una migración nueva carga esas publicaciones en la tabla `publicaciones` de Supabase como `borrador` (las programa la
última tanda, cuando lleguen los videos) y define `interacciones_purgar()`. Así RF-58 y RF-59 tienen filas con su
enlace y su `utm_content`, y la métrica separa qué publicación trajo cada demo.

## 2. Contexto (fuentes)
- Spec §6.9 · **RF-57** (guion en tres variantes `e01`, `e02`, `e03` en `01-diseno-construccion.md` §12.9; tabla del
  primer mes en `publicaciones.md` con red, video, texto, `utm_content` único por publicación, enlace y fecha; criterio:
  «8 filas y ningún `utm_content` repetido por red; cada enlace de la tabla lleva `utm_source`, `utm_medium`,
  `utm_campaign` y `utm_content`»). Sin ⚠ en el mapa.
- Spec §6.9 · **RF-58** («`publicaciones` guarda cada publicación con su enlace y su `utm_content`») y **RN-23**
  («`interacciones` se purga a los 90 días (`interacciones_purgar()`)»; criterio: «la migración define
  `interacciones_purgar()`»).
- Issue #142, cuerpo: orden sugerido «**2** migración con `interacciones_purgar()` y carga de la tabla `publicaciones`
  desde `docs/embudo-escritura/publicaciones.md` (RF-57)»; «Lo único que falta es `interacciones_purgar()`, que va en
  una **migración nueva**, con su fila `pendiente`»; «Los 3 guiones ya están en §12.9. **No los reescribas:** solo
  cárgalos como filas de `publicaciones`».
- **Respuestas de Sergio** (`issue.md` §Respuestas):
  - **R1:** «las filas nacen con `https://iapro.cl`. Corrige también la tabla de `publicaciones.md`».
  - **R2:** la purga la llama `embudo-salidas` una vez al día; «La función `interacciones_purgar()` igual se crea en la
    migración».
  - **R7:** se responde solo al comentario que contiene **ESCRITURA** «sin distinguir mayúsculas, tildes ni signos
    alrededor»; otro comentario «no recibe nada» y «se registra igual en `interacciones`»; los mensajes directos «no
    llevan palabra clave»; «corrige §2 en esta misma tanda».
- Diseño `docs/embudo-escritura/01-diseno-construccion.md` §4.2 (línea 119: columnas de `publicaciones`; `video` =
  «nombre del archivo o URL»), §11 (línea 258: enlace base
  `/escritura?utm_source=…&utm_medium=social&utm_campaign=escritura&utm_content=e01`; línea 264: DM con
  `utm_source=ig_dm|fb_dm`) y §12.9 (líneas 361–372: el guion, ya escrito).
- `docs/embudo-escritura/06-videos-y-sesiones.md` §1 (líneas 15–18: nombres de archivo `v1-publicidad-e01.mp4`,
  `v1-publicidad-e02.mp4`, `v1-publicidad-e03.mp4`, `v2-como-funciona.mp4`; líneas 25–27: la última tanda «deja las
  publicaciones programadas»).
- Migración `supabase/migrations/20261214120000_embudo_escritura.sql` líneas 65–92 (tablas `publicaciones` e
  `interacciones`, aplicadas en producción) y 115–116 (`service_role` tiene `select, insert, update`, sin `delete`).
- **RO-02** (`docs/brain/reglas/migraciones.md`: la migración nueva lleva su fila `pendiente` en el registro en el
  mismo PR). Patrón de función y de prueba de texto: `supabase/migrations/20261221120000_lead_correo_por_email.sql` y
  `src/lib/migracion-lead-correo.test.ts`.
- Skill `plataforma-datos` (migraciones riesgo alto; RLS activo sin políticas; `grant` a `service_role` en la
  migración) y skill `plataforma-automatizacion` §Reglas (toda URL lleva sus UTM con `utm_content` propio; nunca un dato
  personal).
- Sin adjuntos. Pedidos hermanos: ninguno; `Grep "→ #142"` en `.fabrica/tareas/` no encuentra nada.

**Medición de la premisa (FA-48, 29-dic-2026):**
- `publicaciones.md` tiene las 8 filas y los `utm_content` sin repetir por red, pero **no cumple** el criterio de
  RF-57: solo la fila 1 trae el enlace entero (y sin dominio); las filas 2 a 5 y 7 usan «`…&utm_…`», y las filas 6 y 8
  van sin enlace. La cabecera (líneas 5–6) nombra el dominio de Railway y §2 (líneas 26–27) dice «también se responde a
  cualquier comentario con texto», lo contrario de R7.
- §12.9 del diseño ya trae el guion de 45 a 60 s y las variantes `e01`, `e02`, `e03`: no se reescribe.
- No existe ninguna migración con `interacciones_purgar` ni con un `insert into public.publicaciones`
  (`Grep` en `supabase/migrations/`), ni un test que lea `publicaciones.md` (`Grep` en `src/`).

## 3. Alcance
**SÍ**
- Tabla §1 de `publicaciones.md`: cada fila con su enlace completo `https://iapro.cl/escritura?utm_source=…&utm_medium=social&utm_campaign=escritura&utm_content=…`;
  LinkedIn con `utm_source=linkedin`, Instagram con `ig_dm`, Facebook con `fb_dm`; las filas 6 y 8 (instagram,
  facebook) traen los dos enlaces. Las 8 filas, sus textos, videos, `utm_content` y «Cuándo» no cambian (C1, C2).
- Cabecera de `publicaciones.md`: el dominio es `https://iapro.cl` (R1); sin el de Railway (C3).
- §2 de `publicaciones.md` reescrito con la regla R7 (C4).
- El guion de §12.9 del diseño queda como está, fijado por un test (C5).
- Migración nueva que carga las 10 filas de `publicaciones` (una por red: las filas 6 y 8 se abren en dos) como
  `borrador`, sin fecha, con el texto y el enlace literales de la tabla, sin duplicar si se vuelve a correr (C6). Es el
  modo de cumplir «`publicaciones` guarda cada publicación con su enlace y su `utm_content`» (RF-58) sin acceso a
  producción, y lo pide el issue en su paso 2.
- En la misma migración, `interacciones_purgar()`: borra de `interacciones` lo creado hace más de 90 días, devuelve
  cuántas filas borró y solo la ejecuta `service_role` (C7, C8).
- Fila `pendiente` de la migración nueva en `docs/brain/migraciones-aplicadas.md` (RO-02, C9).

**NO**
- Reescribir el guion de §12.9 o el resto de `01-diseno-construccion.md` (lo prohíbe el issue). §11 (líneas 263–266)
  sigue diciendo «comentario en una publicación de `publicaciones` → respuesta pública corta + DM»: la regla que manda
  es R7 y se construye en RF-59 (bloque 4 de esta tanda).
- Poner fecha (`programada_para`) o estado `programada` a una fila: lo hace la última tanda con los videos
  (`06-videos-y-sesiones.md` §1, líneas 25–27).
- Cambiar las tablas `publicaciones` o `interacciones` (columnas, restricciones, índices, RLS) o editar
  `20261214120000_embudo_escritura.sql`, ya aplicada en producción (issue: «No la edites»).
- Llamar a la purga una vez al día desde `embudo-salidas` y anotar en el diseño §15 lo de `pg_cron` (R2): bloque 5 de
  esta tanda (RN-23).
- Las rutas `POST /api/publicaciones/*`, `src/lib/publicaciones.ts`, el adaptador `meta-social.ts` y el workflow
  `embudo-publicaciones`: bloque 3 (RF-58).
- La decisión de responder (ESCRITURA en el código), `src/content/social.ts`, `GET|POST /api/social/meta` y el
  `og:image` de `/escritura` (R4): bloque 4 (RF-59).
- `content/legal/privacidad.md`: bloque 1 (RF-60). Marcar RF-57 en la Spec y regenerar el mapa: bloque 6 (INT-1).
- Cambiar los enlaces de otros documentos (`docs/contenido/perfil-instagram.md` y demás, que son del Diagnóstico).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `docs/embudo-escritura/publicaciones.md` | modificar | cabecera con `https://iapro.cl`, enlaces completos en §1 y §2 según R7 |
| `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` | crear | carga de las 10 filas de `publicaciones` e `interacciones_purgar()` |
| `docs/brain/migraciones-aplicadas.md` | modificar | fila `pendiente` de la migración nueva (RO-02) |
| `src/lib/publicaciones-tabla.test.ts` | crear | tests de C1..C9 (lee los dos `.md` y el `.sql` como texto) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 142`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/142/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea). «Las filas» son las líneas de la tabla de §1 de `publicaciones.md` que
empiezan con `| <n> |`; «Enlace» es su 7.ª celda y «utm_content» su 6.ª.
- **C1** · Dado `publicaciones.md` · Cuando el test toma las filas de §1 · Entonces hay exactamente 8, numeradas 1 a 8,
  y cada una trae en «Enlace» al menos un enlace entre backticks; cada enlace empieza con `https://iapro.cl/escritura?`
  y, leído con `URL`, tiene exactamente los parámetros `utm_source`, `utm_medium`, `utm_campaign` y `utm_content`, con
  `utm_medium=social`, `utm_campaign=escritura` y `utm_content` igual a la celda «utm_content» de su fila; en las filas
  de red `linkedin` (1, 4, 5, 7) un enlace con `utm_source=linkedin`; en la 2 uno con `ig_dm`; en la 3 uno con
  `fb_dm`; en las filas 6 y 8, dos enlaces: uno `ig_dm` y otro `fb_dm`
  · **Respuesta:** issue.md §Respuestas R1
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C1 · cada enlace de la tabla es completo, en iapro.cl y con sus cuatro UTM»
- **C2** · Dado las 8 filas · Cuando el test arma los pares (red, `utm_content`) de cada enlace (red `instagram` para
  `ig_dm`, `facebook` para `fb_dm`, `linkedin` para `linkedin`) · Entonces son exactamente estos 10, sin repetidos:
  linkedin·e01, instagram·e01, facebook·e01, linkedin·v2, linkedin·e02, instagram·e02, facebook·e02, linkedin·e03,
  instagram·e03, facebook·e03
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C2 · ningún utm_content se repite en una red»
- **C3** · Dado `publicaciones.md` · Cuando el test lo lee entero · Entonces no contiene `railway.app` ni `…&utm_`, y la
  cita de cabecera (líneas que empiezan con `>`) contiene `https://iapro.cl`
  · **Respuesta:** issue.md §Respuestas R1
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C3 · el dominio es iapro.cl y no queda ningún enlace abreviado»
- **C4** · Dado la sección que empieza en `## 2. Palabra clave y respuesta` y termina antes de `## 3.` · Cuando el test
  la lee · Entonces contiene `**ESCRITURA**`, `sin distinguir mayúsculas, tildes ni signos`, `no recibe nada`,
  `` `interacciones` ``, `mensajes directos` y `no llevan palabra clave`, y no contiene `cualquier comentario con texto`
  · **Respuesta:** issue.md §Respuestas R7
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C4 · la sección 2 dice que solo se responde al comentario con ESCRITURA»
- **C5** · Dado `docs/embudo-escritura/01-diseno-construccion.md` · Cuando el test toma el tramo desde
  `### 12.9 Guion del video de publicidad` hasta `## 13.` · Entonces el tramo contiene `45 a 60 s`, una fila que empieza
  con `| 0–3 |`, `` `e01` ``, `` `e02` ``, `` `e03` `` y `Comenta ESCRITURA y te mando el enlace.` (premisa medida: hoy
  ya se cumple; el test lo fija para que nadie lo reescriba)
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C5 · el guion de 12.9 sigue con sus tres variantes»
- **C6** · Dado la migración `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` · Cuando el test la
  lee · Entonces:
  (a) normalizada (minúsculas, espacios colapsados) contiene
  `insert into public.publicaciones (red, video, texto, utm_content, enlace)`,
  `as v (red, video, texto, utm_content, enlace)` y
  `where not exists (select 1 from public.publicaciones p where p.red = v.red and p.utm_content = v.utm_content)`,
  y no contiene `programada_para` ni `'programada'`;
  (b) sin normalizar contiene, cada una en una sola línea, las 10 tuplas
  `('<red>', '<video>', '<texto>', '<utm_content>', '<enlace>')` de los 10 pares de C2, donde `<texto>` es el texto entre
  «» de la celda «Texto de la publicación» de su fila (la fila 3, «igual al 2», usa el de la fila 2; la fila 1, solo el
  primer «…», sin «· primer comentario: el enlace»), `<enlace>` es el enlace de C1 con esa red, y `<video>` sale de la
  celda «Video»: `V1 e01` → `v1-publicidad-e01.mp4`, `V1 e02` → `v1-publicidad-e02.mp4`, `V1 e03` →
  `v1-publicidad-e03.mp4`, `V2` → `v2-como-funciona.mp4`;
  (c) hay exactamente 10 líneas que empiezan (tras espacios) con `('instagram'`, `('facebook'` o `('linkedin'`
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C6 · la migración carga las 10 publicaciones como borrador y sin duplicar»
- **C7** · Dado la misma migración · Cuando el test la lee normalizada · Entonces contiene
  `create or replace function public.interacciones_purgar()`, `returns integer`, `set search_path = ''`,
  `delete from public.interacciones`, `creado_en < now() - interval '90 days'`,
  `revoke execute on function public.interacciones_purgar() from public, anon, authenticated`,
  `grant execute on function public.interacciones_purgar() to service_role` y
  `grant delete on public.interacciones to service_role`
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C7 · interacciones_purgar borra lo de más de 90 días y solo la ejecuta service_role»
- **C8** · Dado la misma migración · Cuando el test la lee normalizada · Entonces no contiene `security definer`,
  `create policy`, `alter table`, `drop `, `truncate`, `update public.` ni `disable row level security`, y
  `delete from` aparece una sola vez (la de la función); y
  `git diff --name-only origin/dev...HEAD -- supabase/migrations ':(exclude).fabrica'` lista solo
  `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` (el test lo corre solo si la rama `origin/dev`
  está a mano, como `src/lib/migracion-crm-negocio.test.ts`)
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C8 · la migración no cambia tablas ni migraciones anteriores»
- **C9** · Dado `docs/brain/migraciones-aplicadas.md` · Cuando el test busca la fila de
  `` `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` `` · Entonces existe, su estado es `pendiente`
  con `—` en «Desde» o `aplicada` con una fecha `D-mmm-AAAA`, y las 5 filas anteriores siguen `aplicada`
  · **Verifica:** `src/lib/publicaciones-tabla.test.ts` › «RF-57 · C9 · la migración nueva está en el registro»

Camino de error: un documento no tiene pantalla ni usuario; su «error» es una segunda corrida de la migración en
producción, y C6 (a) exige que no duplique filas. Sin mutación desde la interfaz, no aplica el feedback de progreso.

## 6. Riesgos y supuestos
- **Riesgo de datos:** la migración escribe 10 filas en la tabla `publicaciones` de **producción** y da `delete` sobre
  `interacciones` a `service_role`: no se deshace sola. Se aplica a mano (RO-02), las filas nacen `borrador` y sin fecha
  (ningún workflow las entrega: RF-58 solo entrega las programadas vencidas) y `where not exists` evita duplicarlas. La
  función no se llama en esta tarea (la llama el bloque 5).
- **Riesgo de enlace:** los enlaces se publican y no se cambian después (R1). La fábrica no puede comprobar que
  `https://iapro.cl/escritura` responda (no lee producción); lo comprobó Sergio el 29-dic-2026 (R1). Va a «Pendientes» del PR.
- **Nivel esperado:** **alto**, por `supabase/migrations/**` (`riesgo.reglas_proyecto` de `factory.config.json`); la
  tanda ya es alta por `content/legal/**`. Lo demás (`.md`, test) es bajo.
- **S1 · el «…» de los enlaces abreviados es el resto del enlace base de la fila 1** (`utm_medium=social&utm_campaign=escritura`):
  así `…&utm_source=ig_dm&utm_content=e01` es `utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e01`.
  Fuente: `publicaciones.md` filas 1 a 3; diseño §11 línea 258; misma convención `ig_dm` + `social` en
  `docs/contenido/perfil-instagram.md` líneas 33–37 y 436. Responde la duda 5 de la recepción.
- **S2 · las filas de Instagram y Facebook guardan en `enlace` el del DM** (`ig_dm`/`fb_dm`), porque la publicación no
  lleva enlace y el DM lo manda (fila 2: «(lo manda el DM)»; Spec RF-59: DM con `utm_source=ig_dm` o `fb_dm` y el
  `utm_content` de la publicación). Las de LinkedIn guardan el del primer comentario.
- **S3 · una fila de `publicaciones` por red:** las filas 6 y 8 del documento («instagram, facebook») son dos filas en
  la base, porque `red` admite un solo valor (migración de 14-dic, línea 67). El documento sigue con 8 filas (Spec RF-57).
- **S4 · `video` guarda el nombre del archivo** de `06-videos-y-sesiones.md` §1 (diseño §4.2: «nombre del archivo o URL»).
- **S5 · `interacciones_purgar()` corre con los permisos de quien la llama** (sin `security definer`, como
  `lead_correo_por_email`), por eso la migración da `delete` sobre `interacciones` a `service_role`; la columna de los
  90 días es `creado_en` (la única fecha de llegada de la tabla, migración de 14-dic, línea 91).
- **S6 · la función de purga va en esta migración y no en el bloque 5** porque el issue la pone en el paso 2 y la
  recepción nombra el bloque 2 «tabla publicaciones y migración de purga». El bloque 5 (RN-23) la llama y no crea otra
  migración. La corrección de §2 de `publicaciones.md` (R7) va aquí porque este bloque es el que edita ese archivo; el
  bloque 4 (RF-59) construye la regla en el código.
- **S7 · R1 frente a la skill `reglas-proyecto`** («se lanza con el dominio de Railway; `iapro.cl` llega cuando el DNS
  salga de HostGator») y la Spec TBD-03 (`pendiente`): R1 no contradice la regla, dice que su condición ya se cumplió
  (iapro.cl responde desde el 29-dic-2026). Se aplica R1 y se reporta que la skill y TBD-03 quedaron atrasados.

## 7. Preguntas abiertas
- P1 · La Spec RF-59 y el diseño §11 (líneas 263–266) siguen diciendo que se responde a cualquier comentario en una
  publicación de la tabla; R7 lo cambió. ¿Sergio actualiza la Spec en el bloque de integración (la fábrica no escribe
  `docs/_md/`)? · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R7; recepción «Riesgo previsible» (INT-1).
- P2 · La skill `reglas-proyecto` («Se lanza con el dominio de Railway…») y TBD-03 siguen como si `iapro.cl` no
  respondiera. ¿Se actualizan al cerrar la tanda? · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R1.

## 8. Fuera de la Spec
- Las fechas reales del primer mes («Semana 1, martes 8:30»…): la Spec y el documento no fijan el día de partida; las
  pone la última tanda (`06-videos-y-sesiones.md` §1). No entran a esta tarea.
