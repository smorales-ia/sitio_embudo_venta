# Pruebas · tarea 142 · bloque 2/6 «tabla publicaciones y migración de purga» (RF-57)

Archivo de tests: `src/lib/publicaciones-tabla.test.ts` (nuevo). Lee como texto `publicaciones.md`, el diseño §12.9, el
registro de migraciones y el `.sql`; sin red ni base.

## Cn → test

| Cn | Caso | Falla con |
|---|---|---|
| C1 | `RF-57 · C1 · cada enlace de la tabla es completo, en iapro.cl y con sus cuatro UTM` | `fila 1: /escritura?utm_source=linkedin…: expected false to be true` |
| C2 | `RF-57 · C2 · ningún utm_content se repite en una red` | `expected [ 'facebook·e01', …(5) ] to deeply equal [ Array(10) ]` |
| C3 | `RF-57 · C3 · el dominio es iapro.cl y no queda ningún enlace abreviado` | `not to contain 'railway.app'` |
| C4 | `RF-57 · C4 · la sección 2 dice que solo se responde al comentario con ESCRITURA` | `to contain 'sin distinguir mayúsculas, tildes ni …'` |
| C5 | `RF-57 · C5 · el guion de 12.9 sigue con sus tres variantes` | pasa hoy (la spec lo declara premisa ya cumplida; fija el texto) |
| C6 | `RF-57 · C6 · la migración carga las 10 publicaciones como borrador y sin duplicar` | `expected '' to contain 'insert into public.publicaciones (red…'` |
| C7 | `RF-57 · C7 · interacciones_purgar borra lo de más de 90 días y solo la ejecuta service_role` | `expected '' to contain 'create or replace function public.int…'` |
| C8 | `RF-57 · C8 · la migración no cambia tablas ni migraciones anteriores` | `expected '' to contain 'create or replace function public.int…'` |
| C9 | `RF-57 · C9 · la migración nueva está en el registro` | `fila de la migración en el registro: expected undefined to be defined` |

## Comando y resumen
`pnpm exec vitest run src/lib/publicaciones-tabla.test.ts` → 8 fallidos, 1 pasado (C5). `pnpm typecheck` → salida 0.

Que se pueden cumplir: en una copia simulada del scratchpad (documento, SQL y registro inventados según la spec) los 9
casos pasan.

## Cn sin test
Ninguno. CE1 a CE3 los mide `node scripts/fabrica/alcance.mjs verificar 142`.

## Notas para el constructor
- C6 toma el texto y el enlace de la tabla de `publicaciones.md`: en el `.sql`, cada tupla
  `('<red>', '<video>', '<texto>', '<utm_content>', '<enlace>')` va en una sola línea, con el enlace idéntico al de la tabla.
- C6 y C8 miran el `.sql` entero, comentarios incluidos: no nombrar `programada_para`, `security definer`, `alter table`,
  `drop `, `truncate`, etc. ni en un comentario, y `delete from` una sola vez.
- C8: «el diff lista solo la migración nueva» se exige mientras el diff contra `origin/dev` la trae (commiteada); después
  de llegar a `dev` solo se exige que no cambien las 5 anteriores, para no romper tareas futuras que agreguen otra.

## Candado
- `src/lib/publicaciones-tabla.test.ts`
