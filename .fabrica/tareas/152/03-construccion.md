# Construcción · tarea 152 · bloque 2/4 (RF-63) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/email/token.ts | M | uso `"asistencia"` al final de `USOS_TOKEN` (orden que fija `enlaces-saas.test.ts:73`) y su comentario (RN-13) |
| src/lib/correos/asistencia.ts | A | `pasadaAvisoAsistencia` (lee `citas` con `leads(…)` embebido, vuelve a comprobar oferta, estado, ventana 30 min–72 h desde el fin y la marca contra el `inicio` en `tocaAviso`; encola `correo`/`aviso_asistencia` con clave `aviso_asistencia:<cita>` y después hace el `PATCH` de `asistio_aviso_en`), `cargaAvisoAsistencia` (asunto con el primer nombre, cuerpo con el nombre completo, botones con token «asistencia» y UTM, sin teléfono, sin baja, sin `cabeceras`), `manejarAsistencia` (503 sin secreto · 401 token · 400 `r` con zod · 503 sin Supabase · `PATCH …&asistio=is.null` con `return=representation`; vacío → lectura → `ya_marcada` o 404; caído → 502), `resultadoPantalla` y `armarPantallaAsistencia` (los cinco casos de §6.8, sin base) |
| src/lib/salidas.ts | M | `PendientesSalidasDeps.emailDueno` y la llamada a la pasada del aviso dentro del bloque que ya exige `sitio` y `secreto`, después de las secuencias |
| src/app/api/salidas/pendientes/route.ts | M | pasa `emailDueno: process.env.EMAIL_AVISOS_DUENO` |
| src/app/api/cita/asistencia/route.ts | A | solo `POST`, sin `runtime`; lee `t`, `r` y `origen` del formulario o de la query; con `origen=pagina` responde 303 a `/cita/asistencia?resultado=…` o, con 502/503, a `?t=<mismo token>`; sin `origen`, JSON con el código |
| src/app/cita/asistencia/page.tsx | A | pantalla con `TituloPaso`, el texto y, solo en «Antes de marcar», un formulario `POST` con `t`, `origen=pagina` y dos botones `name="r"` (`si` / `no`); `robots: { index: false }`; textos solo desde `pantallaAsistencia` |

`src/content/email-campana.ts` y su test no se tocaron: el bloque 1 ya dejó todos los textos de §6.7 y §6.8.

## Criterios → test que lo cubre
Todos en `src/lib/correos/asistencia.test.ts`, verdes con
`pnpm exec vitest run src/lib/correos/asistencia.test.ts src/lib/enlaces-saas.test.ts` (2 archivos, 24 de 24).
- C1 → «C1 · un token de baja no sirve para marcar asistencia, ni al revés» (+ `enlaces-saas.test.ts` › «C4 · el token se verifica con el propósito saas…»)
- C2 → «C2 · el aviso sale a los 30 minutos del fin de la cita» y «C2 · la ruta de la cola le pasa EMAIL_AVISOS_DUENO a la pasada»
- C3 → «C3 · antes de los 30 minutos del fin no sale»
- C4 → «C4 · el aviso sale una sola vez por cita»
- C5 → «C5 · el aviso lleva los datos y los botones, sin baja ni teléfono»
- C6 → «C6 · los dos botones llevan el token de asistencia»
- C7 → «C7 · ni escritura, ni canceladas, ni citas viejas»
- C8 → «C8 · sin EMAIL_AVISOS_DUENO no se lee ni se encola nada»
- C9 → «C9 · si Supabase falla, la cola sigue y nada queda marcado»
- C10 → «C10 · el clic escribe asistio y asistio_en»
- C11 → «C11 · dos clics dejan una sola marca»
- C12 → «C12 · 401 con token inválido»
- C13 → «C13 · marcar asistencia nunca da de baja ni toca el CRM»
- C14 → «C14 · sin configuración o con Supabase caído no marca»
- C15 → «C15 · la ruta responde 303 a la pantalla y no tiene GET»
- C16 → «C16 · la pantalla muestra cada caso y el GET no escribe»

Además: suite completa `pnpm exec vitest run` 61 archivos, 733 pruebas en verde (ninguna prueba existente cambió de
resultado); `pnpm typecheck` sin errores; `eslint` sin errores en los seis archivos; `pnpm spec:check` y
`pnpm brain:check` con 0 errores; `base-vigente.mjs revisar` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- INT-1 · P2 (asunto con el primer nombre y cuerpo con el completo): `armarAvisoAsistencia` recibe un solo `nombre`, así
  que `cargaAvisoAsistencia` lo llama dos veces (una con `primerNombre`, otra con el nombre completo) y deja en el
  `<title>` del HTML el mismo asunto que va en la carga. No se cambió `email-campana.ts`.
- Un token de asistencia con un id que no es uuid (un id numérico de HubSpot) responde 401: la marca solo existe en
  `leads` de Supabase. La spec no lo nombraba; no cambia ningún criterio.
- Si el `PATCH` de `asistio_aviso_en` falla, el log es `aviso_asistencia_sin_marca` (con ids de la cita y del lead). La
  spec solo nombra los eventos de lectura y de cola; este tercero no está en ningún criterio.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el PR (fuera de alcance, FA-128)
- Al encender en producción, la primera pasada encola un aviso por cada cita `agendada` del Diagnóstico que terminó en
  las últimas 72 horas (spec §6, «Al encender»).
- RF-63 · P1 sigue abierta: si la persona reagenda tras una reunión ya marcada, nadie vuelve `asistio` a nulo y el clic de
  la cita nueva ve «Ya estaba marcada» (para el bloque 3 o INT-1).
