# Spec · tarea 153 · bloque 1 · RN-27 · la baja manda y los textos de S3

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** embudo-iapro · **Issue:** #153 (tanda, bloque 1 de 5, base)

## 1. Objetivo
Quien se dio de baja de los correos de marketing no vuelve a ningún segmento del Diagnóstico aunque llene el formulario
otra vez sin la casilla, y vuelve solo si la marca de nuevo: hoy esa segunda parte no pasa (`correo_estado = baja` lo
deja fuera para siempre). El celular nunca llega a un correo. Este bloque deja además, como base de la tanda, los textos
de S3 (el correo quincenal y la invitación bimestral) en `src/content/email-campana.ts`, con su prueba «tal cual».

## 2. Contexto (fuentes)
- **Spec RN-27** (§2.7): con `correo_estado = baja` la persona no vuelve a entrar a ningún segmento aunque llene el
  formulario de nuevo sin marcar la casilla; solo vuelve si marca la casilla otra vez (eso deja
  `consentimiento_marketing = true` con su fecha, RF-22, y «la saca de `baja`»). El celular nunca se envía a Brevo ni
  entra a ninguna campaña (RN-09). Su prueba nombrada: `src/lib/correos/secuencia-diagnostico.test.ts` («RN-27»), con
  `fetch` simulado.
- **Spec RN-24** (§2.7): el segmento lo decide la app (`segmentoDe` en `src/lib/correos/segmentos.ts`); `ninguna` sin
  `consentimiento_marketing`. **RF-62**: lo guarda la pasada de segmentos de la cola, sin ruta nueva. **RN-14** (§2.6):
  la baja pone el consentimiento en `false`. **RN-05** (§1.3) y **RF-22** (§3): sin privacidad no se guarda nada; la
  casilla de marketing guarda su fecha.
- **Spec RF-65** (§2.7) y **§2.7.1**: S3 manda «un caso y una idea según el proceso principal» cada 15 días y una
  invitación cada 2 meses; textos en `src/content/email-campana.ts`, literales del diseño §6, con el saludo, el pie
  legal, la baja y el escape de §2.6.1; «un caso real solo se usa con `confirmado: true`; mientras tanto va el bloque
  genérico».
- **Diseño** `docs/campana-marketing/01-diseno-construccion.md` (la Spec manda sobre él, línea 10): §3 tabla de
  transiciones (línea 120: «cualquiera → fuera … `correo_estado` y `consentimiento_marketing = false` (RN-27)»); §6
  (líneas 170-177: reglas de lectura, tono, pie de §2.6.1); §6.4 (líneas 247-270: plantilla quincenal, vista previa,
  línea final «Recibes esto porque pediste ideas y casos…», «Sin botón de agenda»); §6.5 (líneas 272-290: `s3-invita`
  completo); §8 (líneas 361-365: el celular nunca sale; la baja manda).
- **Cuerpo del issue** («Notas»): «Un caso solo se envía con confirmado: true; mientras tanto va el bloque genérico,
  igual que en el correo 2 de S1. Los correos quincenales de S3 NO llevan botón de agenda … La baja manda: con
  correo_estado = baja nadie vuelve a entrar a ningún segmento aunque llene el formulario de nuevo».
- **Código medido (FA-48):**
  - Todo camino que escribe `correo_estado = baja` deja también `consentimiento_marketing = false`: `salidaSe`
    (`src/lib/correos/secuencia-escritura.ts:330`), `manejarBaja` (`src/lib/email/rutas.ts:190`), `transicionS1`
    (`secuencia-diagnostico.ts:207`, solo si ya no es `true`), `transicionSegmento` (`segmentos.ts:174`, ídem) y la
    importación de S1 (`supabase/migrations/20261230120000_campana_segmentos.sql:87-89`). Por eso `baja` con
    `consentimiento_marketing = true` solo existe si la persona volvió a marcar la casilla.
  - Llenar el formulario sin la casilla ya no la saca de la baja: `leadDelContacto` (`src/lib/embudo.ts:88-106`) manda
    `consentimientoMarketing: false` y `toLeadRow` (`src/lib/supabase.ts:27-63`) no escribe ninguna columna `correo_*`;
    `segmentoDe` la deja en `ninguna` (regla 2, `segmentos.ts:130`).
  - Marcarla otra vez **no** la saca hoy: `segmentoDe` devuelve `null` para todo estado de `ESTADOS_FUERA`
    (`segmentos.ts:132`; `secuencia-escritura.ts:67`: `baja`, `rebote`, `queja`, `convertido`). Eso es lo que falta.
  - Ni `src/content/email-campana.ts` ni `src/lib/correos/segmentos.ts` ni `src/lib/correos/secuencia-diagnostico.ts`
    nombran `telefono` ni `celular` (Grep, 31-dic-2026); las lecturas de `leads` no piden esa columna.
  - `varianteCorreo2(undefined)` (`src/content/email-s1.ts:156-159`, ya exportada) devuelve el bloque genérico del
    correo 2 de S1 (`docs/email/secuencia-s1.md:169`). El armado de S2 de `email-campana.ts` (líneas 148-177) y su prueba
    «tal cual» (`email-campana.test.ts:40-68`) son la base que este bloque repite para S3.
- **Specs hermanas:** `.fabrica/tareas/153/01-spec-RF-66.md` (bloque 3) tiene en su SÍ el correo del boletín (línea
  42) y deja a este bloque «la baja definitiva y la vuelta con la casilla marcada otra vez» (línea 59).
  `.fabrica/tareas/153/01-spec-RF-97.md` (bloque 4) deja los códigos de S3 y S4 a los bloques 2 y 3 (línea 63).
  `.fabrica/tareas/151/01-spec-RF-62.md:123` deja a #153 «la baja definitiva» (RN-27): está en el SÍ.
  `.fabrica/tareas/152/01-spec-RF-64.md:59` deja a #153 los textos de S3, S4 y el boletín: S3 está en el SÍ y el
  boletín en el de RF-66.
- RO-03 (`docs/brain/reglas/tests.md`): prueba «tal cual» contra el documento de origen. Skills `reglas-proyecto`
  (§Ley 21.719, §Textos y tono) y `plataforma-datos` (PostgREST, el email nunca en la URL).
- Sin ⚠ en el mapa para RN-27 ni RF-65. Sin adjuntos. La sección «Respuestas» del issue está vacía.

## 3. Alcance
**SÍ**
- **Sin la casilla, la baja se queda:** un lead con `correo_estado = baja` que vuelve a mandar el formulario sin marcar
  la casilla de marketing sigue en `baja`, con `consentimiento_marketing = false`, en `ninguna`, y ninguna pasada de
  correo le encola nada.
- **Con la casilla, vuelve:** en la pasada de segmentos, un lead de la oferta `diagnostico` con `correo_estado = baja` y
  `consentimiento_marketing = true` sale de la baja: el `PATCH` deja `correo_estado = null` y, si cambia, el
  `correo_secuencia` que RN-24 da a ese mismo lead ya sin estado (supuesto S1).
- `rebote`, `queja` y `convertido` siguen fuera aunque el consentimiento sea `true` (RN-27 solo nombra la baja), y un
  lead de la oferta `escritura` no cambia (S2).
- **El celular nunca sale:** ninguna carga de una salida `correo` ni ninguna lectura de `leads` de las pasadas de
  segmentos y de correo del Diagnóstico lleva el teléfono.
- **Textos de S3** en `src/content/email-campana.ts`, literales del diseño §6.4 y §6.5, con el saludo, la firma, el pie
  legal con la baja y el escape de HTML de S1:
  - la invitación bimestral `s3-invita` completa (asunto con y sin nombre, vista previa, dos párrafos, botón «Elegir mi
    hora» al enlace de agenda);
  - la plantilla quincenal: asunto del contenido, vista previa fija, saludo, el caso, la idea, la firma y la línea
    «Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.», **sin** botón ni
    enlace de agenda;
  - el catálogo de contenidos de S3 por proceso principal (los 6 valores de `PROCESOS`), cada uno con asunto, caso,
    idea y `confirmado`, y la elección del contenido número `n` de un proceso entre los confirmados, en orden y volviendo
    a empezar al terminar; sin ninguno confirmado, va el bloque genérico (supuesto S3). Ningún contenido se inventa: el
    catálogo solo trae entradas cuyo texto está en el diseño §6 (hoy ninguna, P1).

**NO**
- Cuándo sale cada correo de S3 (cada 15 días, la invitación cada 2 meses, la pausa a los 90 días sin clic y la vuelta
  con un clic), qué número `n` de contenido le toca a cada lead, los códigos y la etiqueta de cada correo de S3 y sus
  enlaces con token y UTM (→ #153 bloque 2 · Spec RF-65 y §2.7.1; el issue pide «2 S3 cada 15 días, invitación bimestral
  y pausa a los 90 días» y `01-spec-RF-97.md:63` deja ahí los códigos). Ver P2.
- El correo del boletín de S4 y del pie del sitio, el formulario del pie y su alta por `POST /api/lead` (→ #153
  bloque 3 · Spec RF-66; en el SÍ de `.fabrica/tareas/153/01-spec-RF-66.md:42` y `:51`). Ese bloque solo respeta
  `ESTADOS_FUERA`; lo que hace con un email en `baja` que marca la casilla en el pie lo resuelve esta regla en la pasada
  de segmentos.
- Que la baja o la queja que avisa Brevo para un correo de S2, S3 o S4 deje `baja` (→ #153 bloque 4 · Spec RF-97; en el
  SÍ de `.fabrica/tareas/153/01-spec-RF-97.md:50`).
- Variantes por tamaño de empresa de S3 (diseño §6.4 «y el tamaño»): el diseño no trae ningún texto para ellas (P1).
- Sacar de `rebote` o `queja` a quien vuelve a marcar la casilla, o cambiar SE (`secuencia-escritura.ts`) y su lista
  `ESTADOS_FUERA`.
- Cambiar `src/lib/embudo.ts`, `src/lib/lead.ts`, `src/lib/supabase.ts`, `src/lib/registroLead.ts`, `src/app/api/**`,
  `src/lib/salidas.ts`, una migración, `n8n/**`, HubSpot o `content/legal/privacidad.md` (Brevo ya está, TBD-12).
- Cambiar un texto de S1 (`email-s1.ts`), de S2 o del aviso de asistencia; tocar la Spec, el diseño o `docs/brain/`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `src/lib/correos/segmentos.ts` | modificar | `segmentoDe` / `transicionSegmento`: la salida de `baja` con el consentimiento marcado otra vez (oferta `diagnostico`); `correo_estado` puede quedar `null` |
| `src/lib/correos/secuencia-diagnostico.test.ts` | modificar | `describe("RN-27 · …")` con C1 a C6 |
| `src/content/email-campana.ts` | modificar | textos de S3 (§6.4 y §6.5), catálogo con `confirmado`, elección del contenido `n` y armado de los dos correos |
| `src/content/email-campana.test.ts` | modificar | pruebas de C7 a C12 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 153`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados): `ahora` = 2027-01-05T14:00:00Z (martes 11:00 de Chile, hábil). Lead `L` =
`{ id: "00000000-0000-4000-8000-000000000027", oferta: "diagnostico", calificacion: "califica",
consentimiento_marketing: false, correo_secuencia: "ninguna", correo_estado: "baja", correo_paso: 3,
correo_agendo_desde: null, etapa_venta: null, creado_en: "2026-12-01T13:00:00Z", citas: [], lead_eventos: [] }`; en las
pasadas, la fila trae además `email: "ana@empresa-prueba.cl"`, `nombre: "Ana Prueba"`, `empresa: "Empresa Prueba"`,
`telefono: "+56900000000"`. Las pasadas usan `fetch` simulado (sin red), `importacionS1Hecha: true`,
`sitio = https://sitio-prueba.cl` y un secreto de prueba. «Ninguna salida» = ningún `POST /rest/v1/salidas`, ningún
`PATCH /rest/v1/leads` y ningún `POST /rest/v1/correo_eventos`.

- **C1** · Dado el contacto `{ nombre: "Ana Prueba", email: "ana@empresa-prueba.cl", empresa: "Empresa Prueba",
  consentimientoMarketing: false }` · Cuando se arma `toLeadRow(leadSchema.parse(leadDelContacto(contacto,
  "2027-01-05T14:00:00.000Z", null, "diagnostico")))` · Entonces la fila tiene `consentimiento_marketing: false` y no
  tiene ninguna clave que empiece con `correo_`; y `transicionSegmento(L, ahora)` es `null`, y con
  `correo_secuencia: "s1"` es exactamente `{ correo_secuencia: "ninguna" }` (sin `correo_estado`)
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C1 · sin la casilla, la baja se queda»
- **C2** · Dado el `fetch` simulado que responde a todo `GET /rest/v1/leads?` con dos filas: `L` con
  `correo_secuencia: "s1"`, `consentimiento_marketing: true` y `creado_en: "2027-01-02T14:00:00Z"`, y `L` (otro `id`)
  con `correo_secuencia: "s2"`, `consentimiento_marketing: false` y una cita `{ estado: "agendada", inicio:
  "2027-01-04T13:00:00Z" }` · Cuando corre `pasadaSecuenciaDiagnostico` · Entonces no hay ninguna salida
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C2 · ningún correo para quien está en baja»
- **C3** · Dado `L` con `consentimiento_marketing: true` en cuatro casos · Cuando se llama `transicionSegmento(…, ahora)`
  · Entonces devuelve exactamente:
  (a) tal cual: `{ correo_secuencia: "s3", correo_estado: null }`;
  (b) con `creado_en: "2027-01-02T14:00:00Z"`: `{ correo_secuencia: "s1", correo_estado: null }`;
  (c) con `calificacion: "no_es_para_ti"` y `correo_secuencia: "s4"`: `{ correo_estado: null }`;
  (d) con `calificacion: "no_es_momento"`: `{ correo_secuencia: "s3", correo_estado: null }`;
  y `segmentoDe` del caso (a) es `"s3"`
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C3 · con la casilla marcada otra vez sale de la baja»
- **C4** · Dado `L` con `consentimiento_marketing: true` y, en cada caso, `correo_estado` `"rebote"`, `"queja"` o
  `"convertido"`; además `L` con `oferta: "escritura"`, `correo_secuencia: "se"` y `correo_estado: "baja"`; y `L` con
  `consentimiento_marketing: null` · Cuando se llama `transicionSegmento(…, ahora)` · Entonces devuelve `null` en los
  cinco casos
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C4 · rebote, queja, convertido y SE no cambian»
- **C5** · Dado el `fetch` simulado que responde a `GET /rest/v1/leads?` con `L` con `consentimiento_marketing: true` y
  con `L` (otro `id`) tal cual · Cuando corre `pasadaSegmentos` · Entonces hay un solo `PATCH`, a
  `/rest/v1/leads?id=eq.00000000-0000-4000-8000-000000000027`, con cuerpo exacto
  `{ correo_secuencia: "s3", correo_estado: null }`, y ninguna URL pedida contiene `@` ni `%40`; y si ese `PATCH`
  responde 500, la pasada no lanza y deja un log JSON con `evento: "segmento_no_marcado"` y ese `lead_id` que no
  contiene `ana@empresa-prueba.cl` ni «Ana»
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C5 · la pasada de segmentos guarda la vuelta»
- **C6** · Dado el `fetch` simulado que responde a `GET /rest/v1/leads?` con `L` con `consentimiento_marketing: true`,
  `correo_estado: null`, `correo_secuencia: "s1"`, `correo_paso: null` y `creado_en: "2027-01-02T14:00:00Z"` ·
  Cuando corre `pasadaSecuenciaDiagnostico` · Entonces encola `s1-e1` y ni el cuerpo de ninguna petición ni ninguna URL
  contienen `+56900000000`, `56900000000` ni `telefono`; y
  `grep -nE "telefono|celular" src/content/email-campana.ts src/lib/correos/segmentos.ts src/lib/correos/secuencia-diagnostico.ts`
  no imprime nada
  · **Verifica:** `src/lib/correos/secuencia-diagnostico.test.ts` › «RN-27 · C6 · el celular nunca va en un correo» y
  ese comando (el grep mide el código, no una ejecución)
- **C7** · Dado el diseño `docs/campana-marketing/01-diseno-construccion.md` §6 leído del disco y normalizado como en
  `disenoNormalizado` de `email-campana.test.ts` · Cuando se recorre cada texto fijo de S3 de `email-campana.ts` (asunto
  de `s3-invita` con `{nombre}` y sin nombre, las dos vistas previas, los dos párrafos y el botón de la invitación, y la
  línea final del quincenal) y cada `asunto`, `caso` e `idea` de toda entrada del catálogo de S3 · Entonces cada uno
  aparece en ese texto normalizado; los textos que vienen de S1 y de S2 (bloque genérico, pie, firma) no entran
  · **Verifica:** `src/content/email-campana.test.ts` › «RN-27 · C7 · los textos de S3 están tal cual en el diseño §6.4 y §6.5»
- **C8** · Dado `DATOS` de `email-campana.test.ts` (nombre «Ana», empresa «Empresa Prueba», `enlaceAgenda`,
  `enlaceBaja`, `enlacePrivacidad`) · Cuando se arma la invitación `s3-invita` · Entonces el asunto es «Ana, ¿lo vemos
  juntos en 30 minutos?», la vista previa «Gratis, por videollamada, sin preparar nada.», el texto empieza con «Hola
  Ana:» y contiene, en este orden, «Si quieres verlo aplicado a Empresa Prueba, hacemos un diagnóstico de 30 minutos por
  videollamada», «Es gratis, no tienes que preparar nada y no hay nada que firmar después.», «Elegir mi hora: » seguido
  de `enlaceAgenda`, «Equipo iapro», `enlaceBaja`, `enlacePrivacidad` y la razón social de `src/config/empresa.ts`; el
  HTML contiene `href="` con `enlaceAgenda` escapado; con nombre «» el asunto es «¿Lo vemos juntos en 30 minutos?» y el
  texto empieza con «Hola:»; con empresa «» contiene «aplicado a tu empresa,» (supuesto S4)
  · **Verifica:** `src/content/email-campana.test.ts` › «RN-27 · C8 · la invitación bimestral de S3»
- **C9** · Dado `DATOS` y el contenido inventado `{ asunto: "Asunto de prueba", caso: "Caso de prueba.", idea: "Idea de
  prueba." }` · Cuando se arma el correo quincenal de S3 · Entonces el asunto es «Asunto de prueba», la vista previa
  «Un caso y una idea, en dos minutos de lectura.», y el texto contiene, en este orden, «Hola Ana:», «Caso de prueba.»,
  «Idea de prueba.», «Equipo iapro», «Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un
  clic abajo.» y `enlaceBaja`; ni el texto ni el HTML contienen `enlaceAgenda`, `/agendar` ni «Elegir»
  · **Verifica:** `src/content/email-campana.test.ts` › «RN-27 · C9 · el quincenal de S3 no lleva botón de agenda»
- **C10** · Dado un catálogo de prueba inyectado con `atencion` = [A1 `confirmado: true`, A2 `confirmado: false`, A3
  `confirmado: true`] y los otros 5 procesos sin entradas · Cuando se pide el contenido `n` = 0, 1, 2 y 3 de
  `atencion`, el `n` = 0 de `ventas` y el `n` = 0 sin proceso · Entonces `atencion` da A1, A3, A1 y A3 (nunca A2);
  `ventas` y sin proceso dan el genérico: asunto «Una tarea repetida, resuelta», caso igual a
  `varianteCorreo2(undefined).bloque` de `email-s1.ts` e idea con «Una idea mientras tanto:» en negrita y «la tarea que
  más conviene automatizar casi nunca es la más difícil, es la que se repite todos los días sin cambiar.» (supuesto S3)
  · **Verifica:** `src/content/email-campana.test.ts` › «RN-27 · C10 · el caso sin confirmar no sale y la rotación vuelve a empezar»
- **C11** · Dado el catálogo de S3 que exporta `email-campana.ts` · Cuando se leen sus claves y, para cada uno de los
  6 `PROCESOS` y sin proceso, se arma el quincenal con el contenido `n` = 0 · Entonces el catálogo tiene exactamente
  las 6 claves de `PROCESOS` (`src/lib/lead.ts`) y cada correo armado sale con asunto, caso e idea no vacíos
  · **Verifica:** `src/content/email-campana.test.ts` › «RN-27 · C11 · todo proceso tiene su correo quincenal»
- **C12** · Dado `DATOS` con nombre `<img src=x onerror="alert(1)">` y empresa `<b>Hack</b>`, y después cada uno de los
  6 `PROCESOS` y sin proceso, con y sin nombre y empresa · Cuando se arman la invitación y el quincenal (contenido 0) ·
  Entonces ningún HTML contiene `<img src=x` ni `<b>Hack</b>` y la invitación contiene `&lt;b&gt;Hack&lt;/b&gt;`; y el
  asunto, la vista previa y el texto de todos no contienen `!`, `¡`, `{`, `}`, `[DATO REAL` ni `[Variante`
  · **Verifica:** `src/content/email-campana.test.ts` › «RN-27 · C12 · escape del HTML, sin exclamaciones ni marcadores»

## 6. Riesgos y supuestos
- **Riesgo de datos y legal (ley 21.719):** la pasada de segmentos escribe en `leads` del Supabase de producción en cada
  pasada de la cola, y el trigger `leads_crm_cambio` copia el cambio a HubSpot. Sacar de `baja` a quien no volvió a
  marcar la casilla haría que le lleguen correos de marketing a alguien que los rechazó, y eso no se deshace. Lo
  contiene que solo sale de `baja` con `consentimiento_marketing = true`, valor que ningún camino de baja deja (§2,
  código medido), y C1, C2 y C4. Las pruebas usan solo `fetch` simulado; ninguna toca Supabase, HubSpot ni Brevo.
- **Nivel esperado:** el script da **bajo** para estos archivos (`src/lib/correos/**` y `src/content/**` no están en
  `riesgo.reglas_proyecto`); el juicio lo sube a **medio** porque cambia quién vuelve a recibir correos de la cola
  (skill `plataforma-automatizacion`, «revisor-riesgo»). La tanda entera es **alta**: el plan
  `docs/campana-marketing/02-plan-construccion-tandas.md` §1 la fija «riesgo alto siempre» (correo saliente que el gate
  no verifica) y el bloque 3 toca la capa de servidor. Lo subiría tocar `supabase/migrations/**`, `n8n/**`,
  `src/lib/salidas.ts` o `content/legal/`.
- **S1** · «La saca de `baja`» = `correo_estado` vuelve a `null`, como quien nunca recibió nada, y el segmento lo decide
  RN-24 con ese lead en la misma pasada. Consecuencia: quien vuelve dentro de los 7 días de RN-09 y califica entra a
  `s1` y recibe otra vez desde `s1-e1` (C3 b, C6); quien vuelve después entra a `s3` por el quincenal. Fuente: Spec
  RN-27 y RN-24; el diseño no trae la transición de vuelta (§3, línea 120). Ver P3.
- **S2** · RN-27 vale para los segmentos del Diagnóstico (`s1` a `s4`, Spec §2.7); SE de la oferta `escritura` sigue
  con sus reglas (RN-19), y `rebote`, `queja` y `convertido` siguen fuera (RN-27 solo nombra la baja). Fuente: Spec
  §2.7 párrafo de entrada y RN-27.
- **S3** · El bloque genérico del quincenal mientras ningún caso está confirmado: asunto y caso del genérico del correo
  2 de S1 (`docs/email/secuencia-s1.md:169`, `varianteCorreo2(undefined)`), como pide el issue («igual que en el correo
  2 de S1»), e idea «Una idea mientras tanto: …» de `s2-e2` (diseño §6.2, ya en `email-campana.ts:124-127`), porque el
  diseño no trae un genérico para «[La idea]». Fuente: Spec §2.7.1, cuerpo del issue, diseño §6.2. Ver P1.
- **S4** · Sin empresa, «{empresa}» se cambia por «tu empresa» y sin nombre el asunto usa la forma «Sin nombre» del
  diseño y el saludo es «Hola:», como en S1 y S2 (`email-campana.ts:81`). Fuente: diseño §6.5 y precedente de S2.
- **S5** · La invitación no lleva la línea «Recibes esto porque pediste ideas…»: el diseño §6.5 no la trae; sí lleva
  el pie legal de §2.6.1 con la baja, como todo correo de marketing (diseño §6, línea 177).

## 7. Preguntas abiertas
- P1 · ¿Qué texto lleva cada correo quincenal de S3 (asunto por proceso, «[El caso]» y «[La idea]», y la variante por
  tamaño)? El diseño §6.4 solo los describe y `docs/contenido/guiones.md` trae guiones de video con el llamado
  «comenta DIAGNÓSTICO», que el quincenal no puede llevar; ningún documento los tiene escritos para correo. Mientras no
  estén, el catálogo queda sin entradas y **todo quincenal sale con el mismo bloque genérico** (S3), es decir, la misma
  persona recibe el mismo contenido cada 15 días hasta que haya casos confirmados · **Bloquea:** no (la Spec §2.7.1
  ordena el genérico mientras tanto y el envío real empieza en la última tanda, cuando Sergio confirma los casos, diseño
  §9 paso 3) · **Se resuelve con:** Sergio escribe los contenidos en el diseño §6.4 (o aprueba que se redacten desde los
  guiones) y los confirma uno por uno.
- P2 · Códigos de S3: el diseño los llama `s3-c<n>` y `s3-invita` y RF-97 los llama `s3-e<n>`; los fija el bloque 2
  (RF-65) · **Bloquea:** no para este bloque (no fija códigos) · **Se resuelve con:** Spec RF-97 contra el diseño
  §6.4 y §6.5; `.fabrica/tareas/153/01-spec-RF-97.md` §7 P1.
- P3 · Quien vuelve a marcar la casilla dentro de los 7 días de RN-09, ¿recibe S1 desde el correo 1 (como se
  escribió, S1) o retoma donde iba? · **Bloquea:** no · **Se resuelve con:** Spec RN-27 («la saca de `baja`») y RN-24.
- P4 · ¿Quien quedó en `queja` (marcó spam) y vuelve a marcar la casilla también vuelve? RN-27 solo nombra la baja;
  aquí sigue fuera (S2) · **Bloquea:** no · **Se resuelve con:** Spec RN-27 y RN-14.

## 8. Fuera de la Spec
- Nada del pedido queda fuera de la Spec en este bloque. Lo que falta son textos (P1): el diseño describe el caso y la
  idea de S3 pero no los escribe, y aquí no se inventan.
