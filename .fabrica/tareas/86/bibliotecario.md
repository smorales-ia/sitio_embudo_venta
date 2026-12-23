# Bibliotecario · tarea #86 (borrador para el barrido, no es decisión)

Capturas leídas: 4 (00-recepcion, 01-redactor-spec, 03-constructor-vuelta1, 09-director), todas válidas. Tarea
`bloqueada` en construcción: C6 falla porque «de `dev` a `main`» quedó partida entre las líneas 9 y 10 de
`docs/brain/reglas/migraciones.md`. Este borrador reemplaza al anterior (sus firmas del candado ya no están en las capturas).

| ítem | firma | ¿existe? | destino propuesto (escalera) | evidencia |
|---|---|---|---|---|
| recepcion-01 | supabase/migraciones-sin-aplicar | alias de `migraciones/ro-02` (sembrada 2026-12-18) | suma ocurrencia a RO-02; ya está en regla | 00-recepcion.json:45 · issue.md:18 |
| redactor-spec-01 | brain/migraciones-aplicacion-manual | nueva | `plataforma:supabase` → buzón de salida, `enviada` (la copia no edita `plataformas/`) | 01-redactor-spec.json:42-43 · ficha.json:15 · skill.md:27 |
| redactor-spec-02 | brain/migraciones-fecha-inicial | nueva | solo captura; Duda para Sergio (P1: fecha de la fila `20261128200000_leads.sql`) | 01-redactor-spec.json:61-62 |
| redactor-spec-03 | brain/promocion-sin-revision-migraciones | alias de `migraciones/ro-02` | suma ocurrencia; P2 (casilla en `puesta-en-marcha.md` §A) queda como Duda | 01-redactor-spec.json:79 · puesta-en-marcha.md:40 |
| redactor-spec-04 | brain/criterios-sin-codigo-con-brain-check | nueva | `factory`, tiene síntoma y causa pero no `prevencion` → captura, no viaja todavía | 01-redactor-spec.json:98 |
| constructor-01 | proyecto/literal-de-criterio-partido-por-salto-de-linea | nueva (Grep sin regla previa en brain, bitácora ni skills) | bitácora; con director-01 es la misma causa → fundir firmas | 03-constructor-vuelta1.json:30 |
| constructor-02 | fabrica/medir-premisa-antes-de-construir | alias de `metodo/premisa-medida` (`regla_aplicada`) | cuenta como cita, sin texto | 03-constructor-vuelta1.json:44 |
| director-01 | desbloqueo/verificar-criterios-literales | nueva; misma causa que constructor-01 | `factory` sin `sintoma`/`prevencion` propios → captura; verificable con código → candidato a issue `aprendizaje-a-codigo` (correr los `grep -cF` de la spec en el desbloqueo) solo vía buzón, la copia no pide código a la fábrica | 09-director.json:24 (comando `grep -cF`, salida 0) |

## Notas para el barrido
- **Arreglo que desbloquea #86:** reacomodar el salto de línea de RO-02 (mismo texto) para que «de `dev` a `main`»
  quede en una línea. Es `docs/brain/reglas/`, así que va por el carril reglas con el botón de Sergio (FA-03), en un
  commit propio; RO-02 ya tiene su lección (`migraciones/ro-02`), no hace falta sembrar.
- Costo: 1 vuelta y 2 bloqueos de construcción por el mismo archivo bajo candado; números exactos con
  `recolectar-senales.mjs tarea 86`.
- Ninguna fuga: RO-02 nació en esta tarea (#93).

## Capturas inválidas
Ninguna.

## lecturas.no_encontrado (índice + pregunta para la batería, carril reglas)
- 00-recepcion: «¿Dónde se registra qué migraciones están aplicadas en producción?» → ya resuelto: INDICE.md:14.
- 00-recepcion: «¿Hay paso de revisión de migraciones en la promoción dev → main?» → INDICE.md:15 (RO-02); falta el
  puntero en `puesta-en-marcha.md` §A (P2, Duda). Pregunta de batería candidata, `ambito: brain`.
- 01-redactor-spec: «¿Quién marca una migración aplicada y quién revisa antes de dev → main?» → RO-02 lo dice ahora.
