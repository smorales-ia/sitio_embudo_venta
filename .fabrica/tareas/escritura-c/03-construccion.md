# Construcción · tarea escritura-c · bloque 5/6 · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| — | — | **Ninguno.** El único pendiente del aprobador era una aserción de un archivo de test del candado; la corrigió el probador-rojo (commit `4c3a654`, anotado en `02-pruebas.md` §Vuelta 2). El código de la vuelta 1 ya cumplía los 14 criterios: no hizo falta tocar nada |

Los archivos de la vuelta 1 siguen tal cual: `src/lib/correos/secuencia-escritura.ts`, `src/lib/email/rutas.ts`,
`src/app/api/email/baja/route.ts`, `src/app/agendar/page.tsx` y `src/components/funnel/AgendaCorreo.tsx`
(`src/app/api/email/brevo/route.ts` ya pasaba la config de Supabase desde el bloque 4; ver §Desvíos de la vuelta 1,
conservados abajo). Sin tests tocados, sin migraciones, sin workflows de n8n, sin textos de `src/content/`, sin
cambios en la S1 y sin dependencias nuevas.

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
- **RN-19 · C14** → `git diff origin/dev...HEAD -- 'src/lib/email/secuencia.ts' ':(exclude).fabrica'` sale vacío (ni una
  línea, agregada ni eliminada) y `pnpm exec vitest run src/lib/email` queda en verde
- **CE1 · CE2 · CE3** → `node scripts/fabrica/alcance.mjs verificar escritura-c` → «Criterios estándar: CUMPLE»
  (149 archivos, sin secretos, `brain:check` con 0 errores). CE4 no aplica (ninguna plantilla copia de producción).

Comandos corridos en esta vuelta: `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts
src/lib/email/rutas.test.ts` (**62/62**, 0 fallidos) · `pnpm test` (**493/493**, 0 fallidos) · `pnpm typecheck`
(limpio) · `node scripts/fabrica/alcance.mjs verificar escritura-c` (CUMPLE).

## Pendientes del aprobador (vuelta 2 o 3)
- **[probador-rojo] `src/lib/correos/secuencia-escritura.test.ts:274` — cambiar `expect(parchesDe(f, uid(2))).toHaveLength(0)`
  por `expect(parchesDe(f, uid(2)).map((p) => p.body)).toEqual([{ correo_estado: "convertido" }])`** → **atendido por el
  probador-rojo, no por mí**: es un archivo del candado (está en la lista «Candado» de `02-pruebas.md`), así que el
  constructor no lo edita. El cambio ya está en la rama (commit `4c3a654` «test(embudo-iapro): corrige prueba de
  #escritura-c en la vuelta 2 · bloque 5/6») y la línea 274 hoy dice exactamente lo que pidió el aprobador. Verificado en
  este mismo turno: `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts` → **26/26**; con `rutas.test.ts`,
  62/62; `pnpm test` → **493/493**; `pnpm typecheck` sin errores. El paso `test` del gate, que en la vuelta 1 fue el
  único rojo (492/493), queda en verde. **No hubo ningún cambio de código en esta vuelta**: el aprobador ya había
  dictaminado que «el código está bien y el test quedó viejo desde el bloque 3».

## Desvíos
- **En esta vuelta, ninguno**: no se tocó código.
- Los de la vuelta 1 siguen en pie y no cambiaron (se repiten para que el gate y los revisores no pierdan el hilo):
  1. `src/app/api/email/brevo/route.ts` no se modificó aunque §4 lo lista: ya pasaba `leerConfigSupabase(process.env)`
     desde el bloque 4 (premisa medida, FA-48).
  2. La salida por aviso de Brevo se escribe dentro de `medirEventoSe` de `secuencia-escritura.ts`, no en `rutas.ts`:
     es la única función que ya resolvió el uuid del lead (`rpc/lead_correo_por_email`), así que resolverlo otra vez en
     la ruta habría duplicado la búsqueda y arriesgado dos filas de `correo_eventos` por evento, y el contrato de
     `02-pruebas.md` pide exactamente una.
  3. `transicionSe(lead, _ahora)` recibe el reloj y no lo usa: la firma la fija el contrato de `02-pruebas.md`.
  4. `src/lib/email/rutas.ts` importa `pedirSupabase` de `@/lib/salidas` para leer el lead del token y los emails de la
     oferta; la guardia `src/lib/n8n-sin-negocio.test.ts` sigue verde (su regla es la contraria: que `salidas.ts` y las
     rutas de `src/app/api/salidas/` no importen HubSpot ni un adaptador).
  5. `AgendaCorreo` toma también su título y su texto de `agendaDeOferta`; ningún texto cambia
     (`flujoDe(undefined).agenda` son `pasoAgenda.titulo` y `pasoAgenda.texto`).
  6. Un lead `activo` en la rama post-demo con una cita que ocupa se marca `agendo` en esa pasada y recibe su `se-e4` o
     `se-e5` en la siguiente: pierde 10 minutos, no un correo. Se prefirió la regla uniforme de RN-19.

## Tests que creo mal (no los toqué: decide el aprobador)
- **Ninguno.** El único que señalé en la vuelta 1 (`secuencia-escritura.test.ts:274`, «RF-53 · C7 · se-e5 a los 7 días y
  nunca con prueba») ya está corregido por quien manda en ese archivo. Revisé el resto de los dos archivos del candado y
  no veo otra aserción que choque con RN-19.
