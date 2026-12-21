# Construcción · tarea escritura-c · bloque 3/6 (RF-53) · vuelta 3
Estado: LISTA

En esta vuelta se tocaron **dos archivos**, con los tres pendientes del aprobador y nada más (FA-128). Lo demás del
bloque quedó como en las vueltas 1 y 2 y se vuelve a listar para el aprobador.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | M (vuelta 3) | **Pendiente 1:** `urlLeads(config, ahora)` acota la página con `or=(and(correo_estado.is.null,creado_en.gte.<ahora-7d ISO>),correo_estado.eq.activo,and(etapa_venta.eq.demo_hecha,or(correo_paso.is.null,correo_paso.lt.5)))` (línea 123) y ordena `order=creado_en.desc` (línea 124), manteniendo `oferta=eq.escritura`, `calificacion=eq.califica`, `consentimiento_marketing=is.true` y `limit=50` (sin tocar `MAX_LEADS_POR_PASADA`). **Pendiente 2:** se quitó `import { RUTA_BAJA } from "@/lib/email/rutas"` y la ruta de API vive ahora en este archivo (`RUTA_BAJA_API`, línea 54), con el comentario que cita `src/lib/email/rutas.ts:40` |
| `src/content/email-escritura.ts` | M (vuelta 3) | **Pendiente 3:** la apertura de `se-e1` dice «Solo queda elegir la hora de la demo» (línea 286); asunto y rótulo del botón de §12.7 intactos |
| `src/lib/correos/secuencia-escritura.ts` | M (vuelta 2) | `or=` y orden de la página (reemplazados en esta vuelta); guardia `ETAPAS_CONVERTIDAS`; cabecera `List-Unsubscribe` a la ruta de API |
| `src/lib/correos/secuencia-escritura.ts` | A (vuelta 1) | La decisión pura (`siguienteCorreoSe`, `marcaDelEnvio`), el armado (`armarSalidaSecuencia`) y la pasada (`pasadaSecuenciaEscritura`): una sola lectura de `leads` con `citas` y `lead_eventos` embebidas, encola la salida `correo`/`secuencia` con clave recalculable, marca `leads.correo_*` e inserta la fila de `correo_eventos` |
| `src/content/email-escritura.ts` | M (vuelta 1) | Los cinco correos `se-e1..se-e5` (asunto y rótulo del botón literales del diseño §12.7) y `armarCorreoSe(numero, datos)` |
| `src/content/email-s1.ts` | M (vuelta 1) | Solo líneas agregadas al final (reexporta el armado y el pie legal). Ningún texto de la S1 cambia (C16) |
| `src/lib/email/token.ts` | M (vuelta 1) | `firmarToken`/`leerToken` aceptan el uuid del lead de Supabase además del id numérico (S7) |
| `src/lib/salidas.ts` | M (vuelta 1) | `manejarPendientesSalidas` recibe `sitio?` y corre `pasadaSecuenciaEscritura` en la misma pasada; sin `sitio` deja `secuencia_sin_config` |
| `src/app/api/salidas/pendientes/route.ts` | M (vuelta 1) | Pasa `sitio: urlSitio()` |

## Pendientes del aprobador → cómo se atendió
1. **[rev-codigo] `urlLeads` dejaba que filas inelegibles taparan la página de 50.** El `or=` quedó tal cual lo pide el
   pendiente: cada rama lleva su tope (quien no empezó la secuencia solo cuenta dentro de la ventana de 7 días desde
   `creado_en`; quien está en `demo_hecha`, solo mientras le quede algún correo, `correo_paso < 5`) y el orden pasó a
   `order=creado_en.desc`, así un lead nuevo entra siempre en la página y `se-e1` no deja de salir. La fecha de corte se
   calcula con el mismo `ahora` de la pasada (`ENTRADA_DESDE_MS`), que ahora recibe `urlLeads`. El `5` del
   `correo_paso.lt.` se escribe con la constante `TOTAL_CORREOS_SE` (mismo valor, sin número suelto). **Verificado:**
   `grep -n "or=(\|order=" src/lib/correos/secuencia-escritura.ts` → líneas 123 y 124; `pnpm exec vitest run
   src/lib/correos/secuencia-escritura.test.ts src/lib/salidas.test.ts` verde; `pnpm typecheck` limpio.
   **No pude sumar la afirmación de la URL al test** (ver «Tests que creo mal»): `src/lib/correos/secuencia-escritura.test.ts`
   está en la lista «Candado» de `02-pruebas.md` y el hook bloquea además **cualquier** archivo `*.test.ts` nuevo, y un
   archivo de test propio rompería CE1 (no está en ninguna §4 de la tanda). Queda para el probador-rojo.
2. **[rev-codigo] el import de `@/lib/email/rutas` metía HubSpot en el grafo de la cola.** Se eliminó el import y la
   ruta de API se declara en el propio archivo como `const RUTA_BAJA_API = "/api/email/baja"` (línea 54), con el
   comentario que cita `src/lib/email/rutas.ts:40` como fuente canónica y explica por qué se duplica. La cabecera
   `List-Unsubscribe` (línea 290) y el pie con la página `/email/baja` (línea 271) quedaron igual. No se creó módulo
   nuevo ni se editó `rutas.ts` (ninguno está en §4, FA-128). **Verificado:** `grep -n "email/rutas"
   src/lib/correos/secuencia-escritura.ts` solo devuelve el **comentario** de la línea 50 (ningún import; el comentario
   lo pedía el propio pendiente); `grep -n "api/email/baja"` devuelve la constante y el comentario de la cabecera;
   `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/n8n-sin-negocio.test.ts` verde.
3. **[rev-ux] la apertura de `se-e1` culpaba a la persona.** «Solo te faltó elegir la hora de la demo» → «Solo queda
   elegir la hora de la demo» (`src/content/email-escritura.ts:286`). **Verificado:** `grep -n "Solo te faltó"
   src/content/email-escritura.ts` no devuelve nada; `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts`
   verde (C10 fija asuntos y botones, que no cambian).

Los dos `descartes` de `06-aprobacion.json` (la baja de punta a punta con el token uuid → bloque 5 e INT-1; el evento
`enviado` escrito al encolar → bloque 4 o INT-1) siguen fuera de alcance y no se tocaron.

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/email/token.test.ts
src/lib/salidas.test.ts src/lib/n8n-sin-negocio.test.ts` → **4 archivos, 52 tests, todos verdes**.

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
- C11 → … › «C11 · enlaces con token y UTM, sin datos personales» y `src/lib/email/token.test.ts` › «C11 · firma y lee
  el id uuid de un lead de Supabase»
- C12 → … › «C12 · botón al SaaS sin token y caso solo confirmado»
- C13 → … › «C13 · lo que viene del lead va escapado»
- C14 → `src/lib/salidas.test.ts` › «C14 · si Supabase falla la pasada sigue y el lead no avanza»
- C15 → `src/lib/salidas.test.ts` › «C15 · sin sitio la cola sigue funcionando»
- C16 → `git diff origin/dev...HEAD -- 'src/content/email-s1.ts' ':(exclude).fabrica'` → **0 líneas eliminadas**;
  `pnpm exec vitest run src/lib/email` → verde
- Enganche por la ruta → `src/lib/salidas.test.ts` › «C1 · la pasada de n8n encola se-e1 y marca el lead»
- Estándar → `node scripts/fabrica/alcance.mjs verificar escritura-c` → CE1 OK (107 archivos) · CE2 OK · CE3 OK ·
  CE4 no aplica (`base-vigente.mjs revisar --spec` → «SIN PLANTILLAS», salida 0)

Además: `pnpm typecheck` limpio · `pnpm lint` 0 errores (20 avisos, todos preexistentes y en otros archivos) ·
`pnpm test` **41 archivos / 462 tests verdes** (incluida la guardia `n8n-sin-negocio.test.ts`) · `pnpm build` OK.

## Desvíos
- **Ninguno fuera de alcance.** Dos detalles de esta vuelta:
  - El `correo_paso.lt.5` del `or=` se escribe con `TOTAL_CORREOS_SE` en vez del número suelto: el texto que viaja a
    PostgREST es idéntico (`correo_paso.lt.5`), pero un `grep "correo_paso.lt.5"` sobre el archivo no lo encuentra; se
    ve en la línea 123 con la constante.
  - La fecha de corte del `or=` se calcula con `ENTRADA_DESDE_MS` y el `ahora` de la pasada, para que el filtro del
    servidor y la decisión de la app (`siguienteCorreoSe`) usen la misma ventana de 7 días y no se separen.
- De las vueltas anteriores siguen vigentes: un botón por correo (§12.7), el `<title>` fijo del HTML de SE,
  `correo_clics = 0` e `interes = frio` en el primer correo de SE del lead, y la rama `demo_hecha` sin paso previo
  recibiendo `se-e4` (S4).

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/correos/secuencia-escritura.test.ts` › «C1 · quién entra a SE recibe se-e1» **le falta** la afirmación que
  pide el pendiente 1 del aprobador (que la URL de lectura contenga `creado_en.gte.` y `correo_paso.lt.5`): el `fetch`
  simulado devuelve las filas sin mirar el filtro, así que el filtro del servidor no está cubierto por ningún test y el
  mismo error de la vuelta 2 podría volver sin que la suite se entere. **No lo puedo escribir:** el archivo está en la
  lista «Candado» de `02-pruebas.md` y el hook del candado bloquea además cualquier `*.test.ts` nuevo
  («es un test de la etapa 2»), y un archivo propio tampoco serviría porque rompería CE1 (ninguna §4 de la tanda lo
  lista). **Propongo:** que el probador-rojo agregue en ese caso
  `expect(lectura[0]).toContain("creado_en.gte.")` y `expect(lectura[0]).toContain("correo_paso.lt.5")`.

## Notas para el responsable (fuera de alcance, FA-128)
1. **La baja de un correo de SE todavía no funciona de punta a punta.** La cabecera de un clic apunta a
   `POST /api/email/baja`, pero esa ruta (y la página) resuelven el contacto en HubSpot por el id del token: con el uuid
   de Supabase no lo encuentran. La lectura del token uuid es del **bloque 5** (RN-19), así que **SE no debe activarse
   en producción antes de ese bloque** (ley 21.719, innegociable 1 de `CLAUDE.md`).
2. **Variable que mirar en Railway:** sin `SITIO_URL` (ni `RAILWAY_PUBLIC_DOMAIN`, ni `publico.sitioUrl`) la secuencia
   no manda nada y deja `{"evento":"secuencia_sin_config","falta":"sitio"}` en cada pasada. No es un secreto y ya la
   usa la S1.
3. **Textos de los cinco cuerpos (P1, P2, S9):** asunto y rótulo del botón son literales del diseño §12.7; los párrafos
   salen de la «idea del cuerpo», sin ninguna cifra que el diseño no traiga. El caso del estudio de Valparaíso de
   `se-e2` queda escrito pero apagado (`casoConfirmado` por defecto `false`, P3). Sergio puede reescribir cualquier
   párrafo en la revisión del PR.
4. **Ruta de baja duplicada:** `RUTA_BAJA_API` repite el valor de `src/lib/email/rutas.ts:40` a propósito (pendiente 2).
   Si algún día esa ruta cambia, hay que cambiar los dos lugares; la salida de fondo es sacar las constantes de ruta de
   `rutas.ts` a un módulo sin HubSpot, que no está en el alcance de esta tanda.
