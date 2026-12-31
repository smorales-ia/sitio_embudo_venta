# Construcción · tarea 151 · bloque 4/4 · INT-1 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/secuencia-escritura.ts | M | Arregla el rojo de C4. `urlLeads` recibe `conSegmento` (por defecto `true`): con `false` pide `lead_eventos(etapa_venta,creado_en)`, como en `origin/dev`. `pasadaSecuenciaEscritura` hace la lectura de siempre y, solo si PostgREST responde con `codigo = 42703` (columna que no existe: la migración `20261230120000` todavía no está aplicada), deja el log `secuencia_sin_migracion` (sin datos) y repite la lectura sin `lead_eventos.correo_secuencia`. Sin esa columna, `estuvoEnSe` da `false`, y eso es correcto antes de la migración: sin ella la pasada de segmentos no escribe, así que nadie pudo volver de SE a `s3`. Cualquier otro fallo sigue como antes (`secuencia_supabase_fallido`). La constante `COLUMNA_QUE_NO_EXISTE = "42703"` pasa a vivir aquí, exportada |
| src/lib/correos/segmentos.ts | M | Borra su copia local de `COLUMNA_QUE_NO_EXISTE` y la importa de `secuencia-escritura.ts`, que ya importaba (FA-125: una sola constante; no se importa al revés porque `segmentos.ts` ya depende de `secuencia-escritura.ts` y eso armaría un ciclo). El comportamiento no cambia |
| .fabrica/tareas/151/03-construccion.md | A | Este informe |

`src/lib/integracion-campana.test.ts` (el candado del bloque) no se tocó.

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/integracion-campana.test.ts src/lib/correos` da 6 archivos y 100 tests; la suite completa `pnpm exec vitest run` da 59 archivos y 699 tests. `pnpm typecheck` sin errores. `pnpm exec eslint src/lib/correos` da 0 errores y 2 avisos que ya existían (`_ahora` de `transicionSe` y `ENLACE_AGENDA` del test).
- INT-1 · C1 → `src/lib/integracion-campana.test.ts` › «INT-1 · C1 · la importación llega antes que el segmento y S1 sigue donde iba»
- INT-1 · C2 → › «INT-1 · C2 · cada segmento queda guardado con su fila de historial»
- INT-1 · C3 → › «INT-1 · C3 · si la importación se atrasa, nadie pierde su paso ni recibe un correo repetido»
- INT-1 · C4 → › «INT-1 · C4 · el código puede llegar antes que la migración sin escribir nada ni parar SE» (antes en rojo, ahora verde: Gloria recibe `se-e1` sin la migración)
- INT-1 · C5 → › «INT-1 · C5 · seis semanas de pasadas: nunca dos correos en menos de 2 días y S1 termina en s3»
- INT-1 · C6 → › «INT-1 · C6 · de s3 a SE y de vuelta a s3; quien no cumple la entrada se queda en s3»
- INT-1 · C7 → › «INT-1 · C7 · la copia al CRM lleva el segmento y el estado con valores que HubSpot acepta»
- INT-1 · C8 → › «INT-1 · C8 · el correo de S1 sale armado para Brevo y su apertura y su clic vuelven a Supabase y a la copia»
- INT-1 · C9 → › «INT-1 · C9 · los enlaces del correo llevan a la agenda de Ana y la baja la saca de todo»
- INT-1 · C10 → › «INT-1 · C10 · cada puerta acepta solo su firma o su token»
- INT-1 · C11 → › «INT-1 · C11 · con Supabase caído todo responde 502 sin datos de la persona ni secretos»
- INT-1 · C12 → los dos comandos de la spec:
  - el primero (`pnpm vitest run src/lib/integracion-campana.test.ts src/lib/correos … src/lib/integracion-redes.test.ts`) da 25 archivos y 312 tests, todos pasados, ninguno `failed`;
  - el segundo (`git diff --name-only origin/dev...HEAD -- 'n8n' 'src/content' … ':(exclude).fabrica'`) no imprime nada.
- Estándar: `node scripts/fabrica/alcance.mjs verificar 151` → «Criterios estándar: CUMPLE» (CE1: 109 archivos, todos en las §4 de la tanda; carril `sin-ui`). `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/151/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Arreglo fuera de la §4 de INT-1 (FA-128):** la §4 de INT-1 solo trae el test, y su §3 NO dice que un criterio roto «se arregla en su bloque». Pero los bloques 1 a 3 están cerrados y el rojo de C4 es un defecto del bloque 2 (RF-62 sumó `correo_secuencia` a la lectura de SE). Lo arreglé aquí, con el mínimo que pone C4 en verde, porque los dos archivos están en la §4 de la tanda (`secuencia-escritura.ts` en RF-61, RF-62 y RN-25; `segmentos.ts` en RF-62 y RN-24). Con eso CE1 se cumple y la respuesta INT-1 · P1 («el código puede llegar primero sin romper nada») vale también para SE. El probador-rojo lo anticipó en `02-pruebas.md` («Ojo, director») y propuso este mismo arreglo.
- No sumé un test unitario en `secuencia-escritura.test.ts`: es un test de un bloque cerrado («sus tests no se tocan»). El camino lo cubre C4 de punta a punta, con el 400/42703 que simula el modelo.

## Notas fuera de alcance (FA-128, sin cambio)
- **Sin medir (de `02-pruebas.md`):** sin la migración, el motor viejo de S1 (`embudo-email-envios`) sigue mandando correos con etiqueta `s1-e<n>`. Una apertura de uno de esos correos haría que `medirEventoSe` escriba `correo_ultima_apertura`, una columna nueva. Supabase respondería 400 y `POST /api/email/brevo` respondería 502, así que Brevo reintentaría. Ningún criterio lo pide. El arreglo, si se quiere, es el mismo: ante 42703 en ese `PATCH`, acusar sin escribir. Se evita del todo si Sergio aplica la migración antes de mezclar (§6, paso 1).
- **C7 al pie de la letra (de `02-pruebas.md`):** `upsertContacto` lee el contacto con `GET /crm/v3/objects/contacts/<email>?idProperty=email`, que ya estaba en `origin/dev` y que C12 no deja tocar (`hubspot.ts`). El test deja fuera solo esa lectura. Queda para Sergio.
- `brain:check` avisa que `.claude/agents/revisor-ux.md` tiene 61 líneas (máximo 60). No es de esta tarea, y `.claude/` no se puede tocar desde aquí.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
