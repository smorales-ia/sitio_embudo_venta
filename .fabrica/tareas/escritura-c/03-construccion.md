# Construcción · tarea escritura-c · bloque 3/6 (RF-53) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | A | La decisión pura (`siguienteCorreoSe`, `marcaDelEnvio`), el armado del correo (`armarSalidaSecuencia`) y la pasada (`pasadaSecuenciaEscritura`): una sola lectura de `leads` por PostgREST con `citas` y `lead_eventos` embebidas, encola la salida `correo`/`secuencia` con clave recalculable, marca `leads.correo_*` e inserta la fila de `correo_eventos` |
| `src/content/email-escritura.ts` | M | Los cinco correos `se-e1..se-e5` (asunto y rótulo del botón literales del diseño §12.7) y `armarCorreoSe(numero, datos)`; además se borró el `escapar` local y ahora se usa el de la S1 (era idéntico, FA-125) |
| `src/content/email-s1.ts` | M | Solo líneas agregadas al final: `export { ESTILO_P, FIRMA, bloqueHtml, bloqueTexto, escapar, pieHtml, pieTexto, saludo }` y `export type { Bloque }`, para que SE reutilice el armado y el pie legal. Ningún texto ni línea de la S1 cambia (C16: 0 líneas eliminadas en su diff) |
| `src/lib/email/token.ts` | M | `firmarToken`/`leerToken` aceptan el uuid del lead de Supabase además del id numérico de HubSpot (S7); cualquier otro texto sigue lanzando |
| `src/lib/salidas.ts` | M | `manejarPendientesSalidas` recibe `sitio?` y corre `pasadaSecuenciaEscritura` en la misma pasada (como ya hace con `crm`); sin `sitio` deja `secuencia_sin_config` y la cola sigue igual |
| `src/app/api/salidas/pendientes/route.ts` | M | Pasa `sitio: urlSitio()` (el `secreto` ya viajaba) |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/email/token.test.ts src/lib/salidas.test.ts` → **3 archivos, 41 tests, todos verdes**.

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
- C11 → … › «C11 · enlaces con token y UTM, sin datos personales» y `src/lib/email/token.test.ts` › «C11 · firma y lee el id uuid de un lead de Supabase»
- C12 → … › «C12 · botón al SaaS sin token y caso solo confirmado»
- C13 → … › «C13 · lo que viene del lead va escapado»
- C14 → `src/lib/salidas.test.ts` › «C14 · si Supabase falla la pasada sigue y el lead no avanza»
- C15 → `src/lib/salidas.test.ts` › «C15 · sin sitio la cola sigue funcionando»
- C16 → `git diff origin/dev...HEAD -- 'src/content/email-s1.ts' ':(exclude).fabrica'` → **0 líneas eliminadas**; `pnpm vitest run src/lib/email` → 4 archivos, 51 tests verdes
- Enganche por la ruta → `src/lib/salidas.test.ts` › «C1 · la pasada de n8n encola se-e1 y marca el lead»
- Estándar → `node scripts/fabrica/alcance.mjs verificar escritura-c` → CE1, CE2, CE3 OK; CE4 no aplica (`base-vigente.mjs revisar` → «SIN PLANTILLAS»)

Además, sin tocar nada de lo suyo: `pnpm typecheck` limpio, `pnpm lint` sin errores (0 avisos en los archivos tocados), `pnpm test` **41 archivos / 462 tests verdes** (incluida la guardia `n8n-sin-negocio.test.ts` y la integración `integracion-cerebro.test.ts`) y `pnpm build` OK.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: es la vuelta 1.

## Desvíos
- Ninguno en el alcance. Decisiones de detalle que la spec dejaba abiertas:
  - **Un botón por correo** (diseño §12.7 «un valor, un botón»): `se-e3` y `se-e4` llevan solo el botón al SaaS, sin un segundo enlace a `/agendar`.
  - **El `<title>` del HTML de SE es fijo** («Escritura en un clic») y no el asunto, porque C12 exige que el HTML de `se-e2` sin caso confirmado no contenga «Valparaíso» y el asunto sí lo nombra. Por eso el armazón HTML de SE no se tomó tal cual del de la S1.
  - **Filtros del servidor en la lectura**: `oferta=eq.escritura`, `calificacion=eq.califica` y `consentimiento_marketing=is.true` (nunca cambian de respuesta); el resto del filtro (citas, ventana de 2 h a 7 días, `correo_estado`, mínimos) se decide en la app, como exige el contrato de pruebas y RN-15.
  - **`correo_clics = 0` e `interes = frio`** se escriben en el primer correo de SE del lead (`correo_secuencia !== "se"`), no solo en `se-e1`: quien agendó de inmediato y entra directo por `se-e4` también estrena su medición.
  - **Rama `demo_hecha` sin haber pasado por SE**: un lead con `etapa_venta = demo_hecha` y sin `correo_paso` recibe `se-e4` (RF-53: «quien llega a `demo_hecha` sin `prueba` recibe `se-e4`»; a `demo_hecha` se llega habiendo agendado, S4).

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/correos/secuencia-escritura.test.ts` › «C11» exige que la cabecera `List-Unsubscribe` lleve `https://ejemplo.cl/email/baja?t=…`, que es la **página** de baja (es lo que dice el criterio C11 de la spec, así que el test está alineado con ella). La S1 pone ahí la **ruta de API** (`${sitio}/api/email/baja?t=…`, `src/lib/email/rutas.ts`) justamente porque RFC 8058 manda un `POST` a esa dirección: un cliente de correo que use «baja en un clic» con la página recibiría 405 y la baja no se registraría. **Propongo** para la vuelta siguiente o para el bloque 5: cambiar el criterio C11 y el test a `${sitio}/api/email/baja?t=<token de baja>` en la cabecera, dejando el enlace de la página en el pie (como la S1). No lo cambié: es el candado y además roza la decisión del bloque 5.

## Notas para el responsable (fuera de alcance, FA-128)
1. **La baja de un correo de SE todavía no funciona de punta a punta.** `/email/baja` y `POST /api/email/baja` resuelven el contacto en HubSpot por el id del token; con el uuid de Supabase no lo van a encontrar y la persona verá el aviso de error de la página. La spec lo deja fuera a propósito (→ bloque 5, RN-19), pero **la secuencia SE no debería activarse en producción antes de ese bloque**, porque un correo de marketing sin baja efectiva choca con la ley 21.719.
2. **Variable nueva que mirar en Railway:** sin `SITIO_URL` (ni `RAILWAY_PUBLIC_DOMAIN`, ni `publico.sitioUrl`) la secuencia no manda nada y deja `{"evento":"secuencia_sin_config","falta":"sitio"}` en cada pasada. No es un secreto y ya la usa la S1; conviene confirmarla en el ambiente de producción antes de encender SE.
3. **Textos de los cinco cuerpos (P1, P2, S9):** el asunto y el rótulo del botón son literales del diseño §12.7; los párrafos los redacté desde la «idea del cuerpo», sin ninguna cifra que el diseño no traiga («menos de 5 minutos», «14 días gratis, sin tarjeta»). El caso del estudio de Valparaíso de `se-e2` queda escrito pero **apagado** (`casoConfirmado` por defecto `false`, P3): se enciende pasando `casoConfirmado: true` cuando el cliente lo confirme. Sergio puede reescribir cualquier párrafo en la revisión del PR.
4. **Pipeline y workflows:** esta pieza no necesita ni un workflow nuevo ni un cambio en `embudo-salidas` (la etiqueta `se-e<n>` ya viaja en la carga de la salida, `armarSalida`). Lo que n8n ya hace cada 10 minutos basta.
