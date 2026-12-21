# Construcción · tarea escritura-c · bloque 3/6 (RF-53) · vuelta 2
Estado: LISTA

En esta vuelta se tocó **un solo archivo** (`src/lib/correos/secuencia-escritura.ts`), con los tres pendientes del
aprobador y nada más (FA-128). Lo demás del bloque quedó como en la vuelta 1 y se vuelve a listar para el aprobador.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | M (vuelta 2) | **Pendiente 1:** `urlLeads` acota la página con `or=(correo_estado.is.null,correo_estado.eq.activo,etapa_venta.eq.demo_hecha)` y ordena por `correo_ultimo_envio.asc.nullsfirst,creado_en.asc` (antes `order=creado_en.asc`), manteniendo `oferta=eq.escritura`, `calificacion=eq.califica`, `consentimiento_marketing=is.true` y `limit=50`. **Pendiente 2:** guardia nueva `ETAPAS_CONVERTIDAS` (`prueba`, `cliente`) al inicio de `siguienteCorreoSe`, antes de cualquier rama. **Pendiente 3:** la cabecera `List-Unsubscribe` usa `${sitio}${RUTA_BAJA}` (`/api/email/baja`, importado de `src/lib/email/rutas.ts`) y el cuerpo y el pie siguen con la página `${sitio}/email/baja?t=`; el token de baja es el mismo para las dos |
| `src/lib/correos/secuencia-escritura.ts` | A (vuelta 1) | La decisión pura (`siguienteCorreoSe`, `marcaDelEnvio`), el armado (`armarSalidaSecuencia`) y la pasada (`pasadaSecuenciaEscritura`): una sola lectura de `leads` por PostgREST con `citas` y `lead_eventos` embebidas, encola la salida `correo`/`secuencia` con clave recalculable, marca `leads.correo_*` e inserta la fila de `correo_eventos` |
| `src/content/email-escritura.ts` | M (vuelta 1) | Los cinco correos `se-e1..se-e5` (asunto y rótulo del botón literales del diseño §12.7) y `armarCorreoSe(numero, datos)`; el `escapar` local se reemplazó por el de la S1, que era idéntico (FA-125) |
| `src/content/email-s1.ts` | M (vuelta 1) | Solo líneas agregadas al final (`export { ESTILO_P, FIRMA, bloqueHtml, bloqueTexto, escapar, pieHtml, pieTexto, saludo }` y `export type { Bloque }`), para reutilizar el armado y el pie legal. Ningún texto de la S1 cambia (C16) |
| `src/lib/email/token.ts` | M (vuelta 1) | `firmarToken`/`leerToken` aceptan el uuid del lead de Supabase además del id numérico de HubSpot (S7); cualquier otro texto sigue lanzando |
| `src/lib/salidas.ts` | M (vuelta 1) | `manejarPendientesSalidas` recibe `sitio?` y corre `pasadaSecuenciaEscritura` en la misma pasada (como ya hace con `crm`); sin `sitio` deja `secuencia_sin_config` y la cola sigue igual |
| `src/app/api/salidas/pendientes/route.ts` | M (vuelta 1) | Pasa `sitio: urlSitio()` (el `secreto` ya viajaba) |

## Pendientes del aprobador → cómo se atendió
1. **[rev-codigo] `urlLeads`: la página de 50 leads se tapaba y `se-e1` dejaba de salir.** La lectura ahora trae solo a
   quien todavía puede recibir un correo (`correo_estado` nulo, `activo`, o `etapa_venta = demo_hecha`) y pone primero a
   quien hace más rato que no recibe nada (`correo_ultimo_envio.asc.nullsfirst`, desempate `creado_en.asc`). Así un lead
   `terminado` o fuera de la ventana de 7 días ya no ocupa cupo. Se mantuvieron los tres filtros de siempre y `limit=50`
   (no se tocó `MAX_LEADS_POR_PASADA`, Spec RF-44) y no se agregó paginación: con el filtro, 50 por pasada cada 10
   minutos alcanza de sobra. **Verificado:** `grep -n "correo_estado\|order=" src/lib/correos/secuencia-escritura.ts` →
   líneas 113 y 114 con el filtro y el orden nuevos; suites del bloque en verde (el `fetch` simulado devuelve las filas
   sin mirar el filtro y C1 solo afirma `oferta=eq.escritura` y `limit=50`: ningún test del candado cambia).
2. **[rev-codigo] `siguienteCorreoSe` le mandaba `se-e1`/`se-e2`/`se-e3` a quien ya convirtió.** Se agregó
   `ETAPAS_CONVERTIDAS = new Set(["prueba", "cliente"])` y la guardia `if (ETAPAS_CONVERTIDAS.has(lead.etapa_venta ?? ""))
   return null;` justo después de la de `ESTADOS_FUERA`, antes de las tres ramas. Ahora el código hace lo que decía su
   comentario y ningún correo de prospección sale a un cliente (RF-53 · RN-19). **Verificado:**
   `grep -n "prueba\|cliente" src/lib/correos/secuencia-escritura.ts` → la guardia en la línea 154; C6 y C7 siguen
   cubriendo la rama `demo_hecha` y la suite queda en verde.
3. **[probador-rojo] `List-Unsubscribe` apuntaba a la página, que no atiende POST (RFC 8058, ley 21.719).** Ahora la
   cabecera lleva `<${sitio}${RUTA_BAJA}?t=<token de baja>>` con `RUTA_BAJA` importado de `src/lib/email/rutas.ts` (la
   misma constante que usa la S1: una sola fuente, FA-125), y el cuerpo HTML, el texto y el pie legal siguen con la
   página `${sitio}/email/baja?t=` y no nombran `/api/email/baja`. El token es el mismo (`firmarToken(lead.id, "baja",
   secreto)`), calculado una sola vez. **Verificado:** `grep -n "List-Unsubscribe\|email/baja"` muestra la cabecera con
   `RUTA_BAJA` (línea 280) y la página en el pie (línea 261); el C11 del candado, que esta vuelta exigía la ruta de API,
   pasa.

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/email/token.test.ts src/lib/salidas.test.ts`
→ **3 archivos, 41 tests, todos verdes** (en la vuelta 1 el C11 de la cabecera quedaba rojo).

- C1 → `src/lib/correos/secuencia-escritura.test.ts` › «C1 · quién entra a SE recibe se-e1»
- C2 → … › «C2 · quién no entra a SE»
- C3 → … › «C3 · idempotente por clave y marca en Supabase»
- C4 → … › «C4 · se-e2 a los 3 días»
- C5 → … › «C5 · se-e3 a los 7 días y cierra la rama»
- C6 → … › «C6 · rama demo hecha manda se-e4»
- C7 → … › «C7 · se-e5 a los 7 días y nunca con prueba»
- C8 → … › «C8 · nunca dos correos con menos de 2 días»
- C9 → … › «C9 · RN-11 horario hábil de Chile»
- C10 → … › «C10 · asuntos y botones literales del diseño §12.7»
- C11 → … › «C11 · enlaces con token y UTM, sin datos personales» (incluye la cabecera corregida) y
  `src/lib/email/token.test.ts` › «C11 · firma y lee el id uuid de un lead de Supabase»
- C12 → … › «C12 · botón al SaaS sin token y caso solo confirmado»
- C13 → … › «C13 · lo que viene del lead va escapado»
- C14 → `src/lib/salidas.test.ts` › «C14 · si Supabase falla la pasada sigue y el lead no avanza»
- C15 → `src/lib/salidas.test.ts` › «C15 · sin sitio la cola sigue funcionando»
- C16 → `git diff origin/dev...HEAD -- 'src/content/email-s1.ts' ':(exclude).fabrica'` → **0 líneas eliminadas**;
  `pnpm exec vitest run src/lib/email` → verde
- Enganche por la ruta → `src/lib/salidas.test.ts` › «C1 · la pasada de n8n encola se-e1 y marca el lead»
- Estándar → `node scripts/fabrica/alcance.mjs verificar escritura-c` → CE1, CE2, CE3 OK · CE4 no aplica

Además: `pnpm typecheck` limpio · `pnpm lint` 0 errores (20 avisos, todos preexistentes y en otros archivos) ·
`pnpm test` **41 archivos / 462 tests verdes** (incluida la guardia `n8n-sin-negocio.test.ts`) · `pnpm build` OK.

## Desvíos
- **Ninguno fuera de alcance.** Dos decisiones de detalle de esta vuelta:
  - El orden lleva un desempate (`,creado_en.asc`) que el pendiente no pedía: sin él, dos leads con el mismo
    `correo_ultimo_envio` (o ambos sin ninguno) quedaban en orden indefinido y la página podía variar entre pasadas.
  - Para la cabecera se **importó** `RUTA_BAJA` de `src/lib/email/rutas.ts` en vez de repetir el literal
    `/api/email/baja` (FA-125). Nota para el revisor: eso suma un import de un módulo de la S1 al grafo de la pasada;
    la guardia `n8n-sin-negocio.test.ts` (C8) mira solo los imports directos de `src/lib/salidas.ts` y de las rutas de
    `src/app/api/salidas/`, que no cambian, y la suite sigue verde. La alternativa era duplicar la ruta.
- De la vuelta 1 siguen vigentes: un botón por correo (§12.7), el `<title>` fijo del HTML de SE («Escritura en un clic»,
  porque C12 exige que el HTML de `se-e2` sin caso confirmado no diga «Valparaíso» y el asunto sí lo nombra),
  `correo_clics = 0` e `interes = frio` en el primer correo de SE del lead (no solo en `se-e1`), y la rama `demo_hecha`
  sin paso previo recibiendo `se-e4` (S4).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. El único que señalé en la vuelta 1 (la cabecera `List-Unsubscribe` de «C11») ya lo corrigió el probador-rojo
  en esta vuelta y el código lo cumple.

## Notas para el responsable (fuera de alcance, FA-128)
1. **La baja de un correo de SE todavía no funciona de punta a punta.** La cabecera de un clic ya apunta a
   `POST /api/email/baja`, pero esa ruta (y la página) resuelven el contacto en HubSpot por el id del token: con el uuid
   de Supabase no lo encuentran. La lectura del token uuid es del **bloque 5** (RN-19), así que **SE no debe activarse en
   producción antes de ese bloque** (ley 21.719, innegociable 1 de `CLAUDE.md`).
2. **Variable que mirar en Railway:** sin `SITIO_URL` (ni `RAILWAY_PUBLIC_DOMAIN`, ni `publico.sitioUrl`) la secuencia no
   manda nada y deja `{"evento":"secuencia_sin_config","falta":"sitio"}` en cada pasada. No es un secreto y ya la usa la S1.
3. **Textos de los cinco cuerpos (P1, P2, S9):** asunto y rótulo del botón son literales del diseño §12.7; los párrafos
   salen de la «idea del cuerpo», sin ninguna cifra que el diseño no traiga. El caso del estudio de Valparaíso de
   `se-e2` queda escrito pero apagado (`casoConfirmado` por defecto `false`, P3). Sergio puede reescribir cualquier
   párrafo en la revisión del PR.
4. **Pipeline y workflows:** esta pieza no necesita workflow nuevo ni cambio en `embudo-salidas` (la etiqueta `se-e<n>`
   ya viaja en la carga de la salida).
