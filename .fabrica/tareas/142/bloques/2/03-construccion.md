# Construcción · tarea 142 · bloque 2/6 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `docs/embudo-escritura/publicaciones.md` | M | Cabecera con el dominio `https://iapro.cl` (R1), sin el de Railway. Columna «Enlace» de las 8 filas con el enlace completo `https://iapro.cl/escritura?utm_source=…&utm_medium=social&utm_campaign=escritura&utm_content=…` (supuesto S1: el «…» era el resto del enlace base); las filas 6 y 8 traen dos enlaces (`ig_dm` · `fb_dm`). Red, video, texto, `utm_content` y «Cuándo» sin cambios. §2 reescrita con la regla R7 (solo se responde al comentario con ESCRITURA; los demás no reciben nada y quedan en `interacciones`; los mensajes directos no llevan palabra clave) |
| `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` | A | `insert … select … from (values …) as v (…) where not exists (…)` con las 10 filas (una por red; S3), nacen `borrador` por el default de la tabla y sin fecha; `video` = nombre del archivo (S4); `enlace` = el del DM en Instagram y Facebook, el del primer comentario en LinkedIn (S2). `interacciones_purgar()` en plpgsql, `returns integer`, `set search_path = ''`, sin privilegios propios (S5), borra `creado_en < now() - interval '90 days'` y devuelve `row_count`; `revoke execute` a `public, anon, authenticated`, `grant execute` y `grant delete on public.interacciones` a `service_role`. No toca columnas, políticas ni migraciones anteriores |
| `docs/brain/migraciones-aplicadas.md` | M | Fila `pendiente` con `—` de la migración nueva (RO-02) |

`src/lib/publicaciones-tabla.test.ts` es del candado (lo escribió la etapa 2): no lo toqué.

## Criterios → test que lo cubre
Todos en `src/lib/publicaciones-tabla.test.ts`, verdes en local con `pnpm exec vitest run src/lib/publicaciones-tabla.test.ts` (9 de 9):
- RF-57 · C1 → «RF-57 · C1 · cada enlace de la tabla es completo, en iapro.cl y con sus cuatro UTM»
- RF-57 · C2 → «RF-57 · C2 · ningún utm_content se repite en una red»
- RF-57 · C3 → «RF-57 · C3 · el dominio es iapro.cl y no queda ningún enlace abreviado»
- RF-57 · C4 → «RF-57 · C4 · la sección 2 dice que solo se responde al comentario con ESCRITURA»
- RF-57 · C5 → «RF-57 · C5 · el guion de 12.9 sigue con sus tres variantes» (no se tocó el diseño)
- RF-57 · C6 → «RF-57 · C6 · la migración carga las 10 publicaciones como borrador y sin duplicar»
- RF-57 · C7 → «RF-57 · C7 · interacciones_purgar borra lo de más de 90 días y solo la ejecuta service_role»
- RF-57 · C8 → «RF-57 · C8 · la migración no cambia tablas ni migraciones anteriores» (la parte del diff solo ve lo commiteado: hoy la migración está sin commit, así que mide que las 5 anteriores no cambian)
- RF-57 · C9 → «RF-57 · C9 · la migración nueva está en el registro»

Otras verificaciones: `pnpm typecheck` salida 0; `node scripts/fabrica/alcance.mjs verificar 142` CE1, CE2 y CE3 OK (carril `sin-ui`); `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/142/01-spec.md` salida 0 («SIN PLANTILLAS»); los 7 tests vecinos que leen `supabase/migrations/` o el registro (`migracion-*.test.ts`, `integracion-*.test.ts`, `salidas.test.ts`) siguen verdes (71 de 71).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno. Detalle de forma: `where not exists (…)` va en una sola línea y sin espacios dentro de los paréntesis porque C6 (a) busca ese texto normalizado tal cual. El comentario de cabecera del `.sql` evita las palabras que C6 y C8 prohíben (lo advierte `02-pruebas.md`).

## Notas fuera de alcance (FA-128)
- El diseño `01-diseno-construccion.md` §11 (líneas 263–266) y la Spec RF-59 siguen diciendo que se responde a cualquier comentario de una publicación de la tabla; R7 lo cambió. No los toqué (alcance NO): el código va en el bloque 4 y la Spec en INT-1 (pregunta P1 de la spec).
- La skill `reglas-proyecto` («Se lanza con el dominio de Railway…») y TBD-03 quedaron atrasados respecto de R1 (S7, P2). La skill es ruta fija del candado: la actualiza Sergio o el bloque de integración.
- La migración se aplica a mano en el Supabase **iapro** de **PRODUCCIÓN** (RO-02) y escribe 10 filas y un permiso de borrado: va a «Pendientes» del PR, con el cambio de la fila del registro a `aplicada`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
