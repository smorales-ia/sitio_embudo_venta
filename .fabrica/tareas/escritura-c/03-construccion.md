# Construcción · tarea escritura-c · bloque 5/6 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | M | Reglas puras de salida de SE (`transicionSe`, `salidaSe`) y su escritura en Supabase (`aplicarSalidaSe`, `bajaSeDelLead`, `escribirEventoCorreo`); la pasada aplica la salida **antes** de elegir correo (`aplicarTransicion`), la entrada deja fuera a quien ya está en otra secuencia y `medirEventoSe` saca de SE al que rebota, se queja o se da de baja |
| `src/lib/email/rutas.ts` | M | `manejarBaja` y `leadDelToken` atienden el token con uuid contra Supabase (el camino de los ids numéricos de HubSpot no cambia); `manejarPendientesEmail` excluye de la S1 a los leads de la oferta `escritura` con una sola lectura por pasada |
| `src/app/api/email/baja/route.ts` | M | Pasa `supabase: leerConfigSupabase(process.env)` a `manejarBaja` |
| `src/app/api/email/brevo/route.ts` | — | **Sin cambios:** ya pasaba `leerConfigSupabase(process.env)` desde el bloque 4 (premisa medida, FA-48) |
| `src/app/agendar/page.tsx` | M | Pasa la config de Supabase a `leadDelToken` y la `oferta` del lead a la agenda |
| `src/components/funnel/AgendaCorreo.tsx` | M | Recibe `oferta` y usa `agendaDeOferta` y `rutaGracias` (Spec RF-47 · RF-49) |

No se tocó ningún archivo de test (candado), ninguna migración, ningún workflow de n8n, ningún texto de `src/content/`
ni nada de la secuencia S1 (`src/lib/email/secuencia.ts`, `src/content/email-s1.ts`). Sin dependencias nuevas.

## Criterios → test que lo cubre
- **RN-19 · C1** → `src/lib/correos/secuencia-escritura.test.ts` › «RN-19 · C1 · quien ya salió no vuelve a la secuencia» (verde)
- **RN-19 · C2** → secuencia-escritura.test.ts › «RN-19 · C2 · un lead de otra secuencia no entra a SE» (verde)
- **RN-19 · C3** → secuencia-escritura.test.ts › «RN-19 · C3 · quien agenda sale con su último correo» (verde)
- **RN-19 · C4** → secuencia-escritura.test.ts › «RN-19 · C4 · quien convierte sale de la secuencia» (verde)
- **RN-19 · C5** → `src/lib/email/rutas.test.ts` › «RN-19 · C5 · la baja del correo SE deja el consentimiento en false» (verde)
- **RN-19 · C6** → rutas.test.ts › «RN-19 · C6 · la baja de la S1 no cambia» (verde; guardia de regresión)
- **RN-19 · C7** → rutas.test.ts › «RN-19 · C7 · el token uuid resuelve el lead de la oferta» y «RN-19 · C7 · la agenda del correo usa la oferta del lead» (verdes)
- **RN-19 · C8** → rutas.test.ts › «RN-19 · C8 · un rebote duro de SE saca al lead» (verde)
- **RN-19 · C9** → rutas.test.ts › «RN-19 · C9 · una marca de spam de SE retira el consentimiento» (verde)
- **RN-19 · C10** → rutas.test.ts › «RN-19 · C10 · la baja avisada por Brevo separa SE de la S1» (verde)
- **RN-19 · C11** → rutas.test.ts › «RN-19 · C11 · el CRM se entera por la cola, no por la app» (verde)
- **RN-19 · C12** → rutas.test.ts › «RN-19 · C12 · sin Supabase la baja avisa y no promete nada» (verde)
- **RN-19 · C13** → rutas.test.ts › «RN-19 · C13 · un lead de la oferta escritura no entra a la S1» (verde)
- **RN-19 · C14** → `git diff origin/dev...HEAD --stat -- 'src/lib/email/secuencia.ts'` sale vacío (ninguna línea, ni agregada ni eliminada) y `pnpm exec vitest run src/lib/email` queda en verde (49 tests)
- **CE1 · CE2 · CE3** → `node scripts/fabrica/alcance.mjs verificar escritura-c` → «Criterios estándar: CUMPLE» (139 archivos, sin secretos, `brain:check` con 0 errores). CE4 no aplica.

Comandos corridos: `pnpm exec vitest run src/lib/email/rutas.test.ts src/lib/correos/secuencia-escritura.test.ts`
(62 tests: 61 pasan, 1 falla — ver abajo) · `pnpm test` (493 tests: 492 pasan, 1 falla) · `pnpm typecheck` (limpio) ·
`pnpm lint` (0 errores, 22 avisos, todos del estilo que ya traía la rama) · `pnpm brain:check` (0 errores).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: es la vuelta 1.

## Desvíos
- **`src/app/api/email/brevo/route.ts` no se modificó** (la spec §4 lo listaba): ya pasaba la config de Supabase desde el
  bloque 4. Medido antes de tocarlo (FA-48).
- **La salida por aviso de Brevo se escribe dentro de `medirEventoSe`**, no en `rutas.ts`: esa función es la única que ya
  resolvió el uuid del lead (función RPC `lead_correo_por_email`), así que resolverlo en la ruta habría repetido la
  búsqueda y arriesgado dos filas de `correo_eventos` por evento. El contrato de `02-pruebas.md` pide exactamente una.
  Por eso la rama de Brevo de `rutas.ts` quedó igual y el cambio está en el módulo que gobierna el estado de SE.
- **`transicionSe(lead, _ahora)` recibe el reloj y no lo usa**: la firma la fija el contrato de `02-pruebas.md`. Queda
  como `_ahora` con su comentario; eslint lo reporta como aviso, igual que otros `_` que ya existen en la rama (0 errores).
- **`src/lib/email/rutas.ts` importa `pedirSupabase` de `@/lib/salidas`** para leer el lead del token y los emails de la
  oferta. La guardia `src/lib/n8n-sin-negocio.test.ts` exige lo contrario (que `salidas.ts` y las rutas de
  `src/app/api/salidas/` no importen HubSpot ni un adaptador) y sigue verde; `rutas.ts` ya tenía ese módulo en su grafo
  a través de `secuencia-escritura.ts`.
- **`AgendaCorreo` toma también su título y su texto de `agendaDeOferta`** (antes los tomaba de `pasoAgenda` directo).
  No cambia ningún texto: `flujoDe(undefined).agenda` son `pasoAgenda.titulo` y `pasoAgenda.texto`. Era necesario para
  que la oferta `escritura` muestre los suyos sin que un componente escriba texto propio.
- **Un lead `activo` en la rama post-demo (`etapa_venta = demo_hecha`) con una cita que ocupa** se marca `agendo` en esa
  pasada y recibe su `se-e4` o `se-e5` en la siguiente (la rama de RF-53 admite `agendo`): pierde 10 minutos, no un
  correo. Se prefirió la regla uniforme de RN-19 antes que una excepción por etapa.

## Tests que creo mal (no los toqué: decide el aprobador)
- **`src/lib/correos/secuencia-escritura.test.ts:274`** · «RF-53 · C7 · se-e5 a los 7 días y nunca con prueba» ·
  `expect(parchesDe(f, uid(2))).toHaveLength(0)`.
  **Por qué:** ese lead es `correo_secuencia = "se"`, `correo_estado = "activo"` y `etapa_venta = "prueba"`, es decir
  exactamente el caso que **RN-19 · C4** manda marcar con `PATCH {"correo_estado":"convertido"}`. La aserción se escribió
  en el bloque 3, cuando todavía nadie escribía la salida de la secuencia, y es colateral: lo que «C7 · nunca con prueba»
  prueba de verdad (que no se le manda `se-e5`) ya lo afirma `expect(claves(f)).toEqual([...uid(1)...])`, que sigue
  verde. Los dos casos no se pueden distinguir con ninguna señal del dominio: solo cambian `correo_paso` (4 contra 2) y
  `lead_eventos`, y condicionar la salida a eso sería un parche para el test, no una regla.
  **Qué propongo:** cambiar esa línea por la salida que RN-19 exige —
  `expect(parchesDe(f, uid(2)).map((p) => p.body)).toEqual([{ correo_estado: "convertido" }])` — o quitarla, como el
  probador ya hizo con la aserción equivalente de «RN-20 · C8» (lo dejó anotado en `02-pruebas.md`, §Aviso). Es un
  archivo del candado: no lo edité.
  **Efecto hoy:** `pnpm test` queda 492/493. Es el único rojo de toda la suite; los 13 criterios de RN-19 están verdes.
