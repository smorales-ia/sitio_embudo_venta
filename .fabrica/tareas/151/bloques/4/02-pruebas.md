# Pruebas · tarea 151 · bloque 4/4 · INT-1 · vuelta 0

**Ojo, director:** hay un rojo real (C4) y se arregla fuera de la §4 de INT-1, en `src/lib/correos/secuencia-escritura.ts`
(bloque 2). No hay ningún otro archivo de código que construir.

## Casos

Todos en `src/lib/integracion-campana.test.ts`, con los nombres de la spec. INT-1 no agrega comportamiento, así que lo
normal es que nazcan en verde.

| Cn | Caso | Estado / falla con |
|---|---|---|
| C1 | `INT-1 · C1 · la importación llega antes que el segmento y S1 sigue donde iba` | ya pasa |
| C2 | `INT-1 · C2 · cada segmento queda guardado con su fila de historial` | ya pasa |
| C3 | `INT-1 · C3 · si la importación se atrasa, nadie pierde su paso ni recibe un correo repetido` | ya pasa |
| C4 | `INT-1 · C4 · el código puede llegar antes que la migración sin escribir nada ni parar SE` | **falla**: `{"evento":"secuencia_supabase_fallido","status":400}: expected [] to deeply equal [ "secuencia:…07:se-e1" ]` |
| C5 | `INT-1 · C5 · seis semanas de pasadas: nunca dos correos en menos de 2 días y S1 termina en s3` | ya pasa |
| C6 | `INT-1 · C6 · de s3 a SE y de vuelta a s3; quien no cumple la entrada se queda en s3` | ya pasa |
| C7 | `INT-1 · C7 · la copia al CRM lleva el segmento y el estado con valores que HubSpot acepta` | ya pasa (ver «Choque spec y código») |
| C8 | `INT-1 · C8 · el correo de S1 sale armado para Brevo y su apertura y su clic vuelven a Supabase y a la copia` | ya pasa |
| C9 | `INT-1 · C9 · los enlaces del correo llevan a la agenda de Ana y la baja la saca de todo` | ya pasa |
| C10 | `INT-1 · C10 · cada puerta acepta solo su firma o su token` | ya pasa |
| C11 | `INT-1 · C11 · con Supabase caído todo responde 502 sin datos de la persona ni secretos` | ya pasa |

## El rojo de C4 (defecto medido)

- La lectura de SE pide `lead_eventos(etapa_venta,correo_secuencia,creado_en)` (`secuencia-escritura.ts:167`). En
  `origin/dev` pide `lead_eventos(etapa_venta,creado_en)`.
- `lead_eventos.correo_secuencia` la crea la migración `20261230120000`. Si el código llega antes, PostgREST responde
  400 (42703), la lectura de SE falla y **SE, que ya está en producción, deja de enviar** hasta aplicar la migración.
- C4 y la respuesta INT-1 · P1 piden lo contrario. El resto de las aserciones de C4 pasa.
- Arreglo posible (lo decide el constructor o el director): ante `codigo = 42703`, repetir la lectura sin
  `correo_secuencia` en `lead_eventos`.
- Alcance: el archivo no está en la §4 de INT-1 y §3 NO dice que un criterio roto «se arregla en su bloque».

## Choque spec y código (C7)

- C7 dice «ningún email aparece en una URL hacia `api.hubapi.com`». `upsertContacto` lee el contacto con
  `GET /crm/v3/objects/contacts/<email>?idProperty=email` (RF-43, ya estaba en `origin/dev`; C12 prohíbe tocar
  `hubspot.ts`).
- El test aparta **solo** esa lectura, por método y forma, y exige que ninguna otra URL lleve un email. Queda como
  pendiente para Sergio: C7 al pie de la letra no se cumple.

## Comandos y resumen

- `pnpm exec vitest run src/lib/integracion-campana.test.ts` → 10 pasados, 1 fallido (C4).
- C12, primer comando (el de la spec, con `pnpm vitest run …`) → 25 archivos: 311 pasados, 1 fallido (C4).
- C12, segundo comando (`git diff --name-only origin/dev...HEAD -- …`) → sin salida.
- `pnpm typecheck` sin errores · `eslint` del archivo sin avisos.

## Sin caso de vitest

- **C12:** son dos comandos sobre la suite y el diff de la rama; se corrieron arriba.

## Sin medir

- Sin la migración, el motor viejo de S1 sigue mandando correos con etiqueta `s1-e<n>`. Al leer el código, la apertura
  de uno escribiría `correo_ultima_apertura` (columna nueva) y la ruta respondería 502. Ningún criterio lo cubre y no
  lo probé.

## Candado

- `src/lib/integracion-campana.test.ts` (nuevo)
