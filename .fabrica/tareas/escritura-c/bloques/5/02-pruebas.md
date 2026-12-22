# Pruebas en rojo · bloque 5/6 · RN-19 · salida de la secuencia SE y baja global

## Contrato de nombres que fijan los tests (la spec los nombra a medias; el constructor los respeta)

En `src/lib/correos/secuencia-escritura.ts`:

- `transicionSe(lead: FilaLeadSe, ahora: Date): Record<string, unknown> | null`: devuelve `null` si el lead no sale
  (y siempre para `agendo`, `convertido`, `baja`, `rebote`, `queja` y `terminado`); si sale, el cuerpo del `PATCH`. El
  test solo fija el `null` de C1 y el cuerpo escrito por la pasada (C3, C4); el resto de la forma es libre.
- La pasada aplica la salida **antes** de elegir correo, con `PATCH
  leads?id=eq.<id>&correo_secuencia=eq.se&correo_estado=eq.activo` y cuerpos exactos:
  `{correo_estado:"agendo", correo_agendo_desde:"se-e<paso>"}` (cita `agendada` o `hecha`) y
  `{correo_estado:"convertido"}` (`etapa_venta` `prueba` o `cliente`). Sin ninguna salida `salidas` esa pasada.
- `salidaSe`: la spec lo nombra, pero ningún criterio fija su forma; no se prueba directo.

En `src/lib/email/rutas.ts`:

- `BajaDeps`, `EventoBrevoDeps` y `leadDelToken` (deps) aceptan `supabase?: SupabaseConfig | null`; `PendientesEmailDeps`
  también (C13).
- `manejarBaja` con token uuid: `PATCH leads?id=eq.<id>` con `{correo_estado:"baja", consentimiento_marketing:false}`
  (cuerpo exacto, sin condición de estado), `Prefer: return=representation` para leer `correo_paso`, luego `POST
  correo_eventos` con `{lead_id, codigo:"se-e<paso>"|"se", tipo:"baja"}` (cuerpo exacto) y 200. Sin Supabase: 503 con el
  log `email_sin_config` / `falta: "SUPABASE_URL o SUPABASE_SECRET_KEY"` y ninguna llamada. Token numérico: HubSpot, igual.
- `leadDelToken` con uuid devuelve `{ ok: true, nombre, email, oferta }` leyendo Supabase (cualquier `GET leads?…` o RPC,
  sin el email en la URL); token del uso `baja`, lead inexistente o sin Supabase: `{ ok: false }`. El camino HubSpot no
  agrega nada.
- `manejarEventoBrevo` con etiqueta `se-e<n>` (en `tag` o `tags`): `hard_bounce` → `PATCH
  leads?id=eq.<id>&correo_secuencia=eq.se&correo_estado=eq.activo` `{correo_estado:"rebote"}`; `spam` → `PATCH
  leads?id=eq.<id>` `{correo_estado:"queja", consentimiento_marketing:false}`; `unsubscribed` → `PATCH leads?id=eq.<id>`
  `{correo_estado:"baja", consentimiento_marketing:false}`. Una sola fila de `correo_eventos` por evento (la de RN-20, sin
  duplicar). La búsqueda acepta la función `lead_por_email` (spec) o `lead_correo_por_email` (la que dejó RN-20): el test
  admite las dos, con `{ p_email }` en el cuerpo.
- `manejarPendientesEmail` con `supabase` configurado hace una sola lectura `GET leads?oferta=eq.escritura&select=email`
  y excluye esos emails de la S1; sin config deja `{"evento":"email_sin_supabase","ruta":"/api/email/pendientes"}`; con
  Supabase caído la S1 sigue como hoy.
- `src/app/api/email/baja/route.ts` pasa `leerConfigSupabase(process.env)`; `AgendaCorreo.tsx` usa `agendaDeOferta(` y
  `rutaGracias(`; `src/app/agendar/page.tsx` pasa Supabase a `leadDelToken` y la `oferta` a la agenda.

**Aviso (spec vs código):** la spec C8 dice `rpc/lead_por_email`, pero RN-20 ya mide los eventos `se-e<n>` con
`lead_correo_por_email`; el test acepta ambas. También edité un test del bloque 4: «RN-20 · C8» afirmaba que rebote, queja
y baja no escribían en `leads`, lo que RN-19 revierte; quité solo esa aserción.

## Tabla

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/correos/secuencia-escritura.test.ts` | `RN-19 · C1 · quien ya salió no vuelve a la secuencia` | `TypeError: transicionSe is not a function` (función nueva que crea la spec) |
| C2 | secuencia-escritura.test.ts | `RN-19 · C2 · un lead de otra secuencia no entra a SE` | `AssertionError: expected [ …(2) ] to deeply equal [ Array(1) ]` (hoy el lead de la S1 recibe se-e1) |
| C3 | secuencia-escritura.test.ts | `RN-19 · C3 · quien agenda sale con su último correo` | `AssertionError: expected [] to have a length of 1 but got +0` (no hay PATCH) |
| C4 | secuencia-escritura.test.ts | `RN-19 · C4 · quien convierte sale de la secuencia` | `AssertionError: expected [] to have a length of 1 but got +0` |
| C5 | `src/lib/email/rutas.test.ts` | `RN-19 · C5 · la baja del correo SE deja el consentimiento en false` | `AssertionError: expected 404 to be 200` (hoy busca el uuid en HubSpot) |
| C6 | rutas.test.ts | `RN-19 · C6 · la baja de la S1 no cambia` | **pasa hoy**: guardia de regresión |
| C7 | rutas.test.ts | `RN-19 · C7 · el token uuid resuelve el lead de la oferta` | `AssertionError: expected { ok: false } to match object { ok: true, … oferta }` |
| C7 | rutas.test.ts | `RN-19 · C7 · la agenda del correo usa la oferta del lead` (lectura de fuente del componente y la página) | `AssertionError: expected '"use client"…' to contain 'agendaDeOferta('` |
| C8 | rutas.test.ts | `RN-19 · C8 · un rebote duro de SE saca al lead` | `AssertionError: expected [] to have a length of 1 but got +0` (no hay PATCH) |
| C9 | rutas.test.ts | `RN-19 · C9 · una marca de spam de SE retira el consentimiento` | `AssertionError: expected [] to have a length of 1 but got +0` |
| C10 | rutas.test.ts | `RN-19 · C10 · la baja avisada por Brevo separa SE de la S1` | `AssertionError: expected [] to have a length of 1 but got +0` |
| C11 | rutas.test.ts | `RN-19 · C11 · el CRM se entera por la cola, no por la app` | `AssertionError: expected [] to have a length of 1 but got +0` (la baja aún no escribe) |
| C12 | rutas.test.ts | `RN-19 · C12 · sin Supabase la baja avisa y no promete nada` | `AssertionError: expected 404 to be 503` |
| C13 | rutas.test.ts | `RN-19 · C13 · un lead de la oferta escritura no entra a la S1` | `AssertionError: expected [ 's1-e1' ] to deeply equal []` |

## Comando y resumen

`pnpm exec vitest run src/lib/email/rutas.test.ts src/lib/correos/secuencia-escritura.test.ts`

Resultado: 62 tests, 13 fallidos (C1 a C5, C7 ×2, C8 a C13) y 49 pasan, incluido C6 (guardia). Con `src/lib/email` y
`src/lib/correos` completos: 94 tests, 13 fallidos, 81 pasan; los de RF-36/37/38, RF-53 y RN-20 siguen verdes.

`pnpm typecheck`: el único error es de mi archivo y es el import que aún no existe (`transicionSe`, TS2305); lo crea la
spec, así que se resuelve al construir.

## Cn sin test

- **C14** (la S1 no se toca): se verifica con `git diff origin/dev...HEAD -- 'src/lib/email/secuencia.ts'
  ':(exclude).fabrica'` (ninguna línea eliminada) y `pnpm vitest run src/lib/email`; no es un caso de vitest.
- La página `/email/baja?…&error=1` y el calendario de `AgendaCorreo` no se renderizan con vitest en ambiente node: C12 afirma
  el 303 de la ruta, el literal del texto y el log; C7 afirma por lectura de fuente que el componente usa `agendaDeOferta(` y
  `rutaGracias(`. El reconocimiento visual queda al revisor-ui.

## Vuelta 2 (pendiente del aprobador)

Corregida una aserción vieja en `src/lib/correos/secuencia-escritura.test.ts` («RF-53 · C7 · se-e5 a los 7 días y nunca con prueba»):
el lead con `etapa_venta="prueba"` y `correo_estado="activo"` ahora afirma el PATCH `[{ correo_estado: "convertido" }]` (RN-19 · C4) en lugar de cero parches.
Comando: `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts` → 26 pasados / 0 fallidos. `pnpm typecheck` sin errores.

## Candado (archivos de test creados o tocados; el constructor no puede editarlos)

- `src/lib/correos/secuencia-escritura.test.ts`
- `src/lib/email/rutas.test.ts`
