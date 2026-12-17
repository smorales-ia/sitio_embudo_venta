# Bibliotecario · tarea #86 (borrador para el barrido, no es decisión)

Capturas leídas: 4 (00-recepcion, 01-redactor-spec, 03-constructor-vuelta1, 09-director). Todas válidas. Ninguna firma existe en `registro.json` ni como alias. Tarea `bloqueada` en construcción (la RO-02 cae bajo el candado).

| ítem | firma | ¿existe? | destino propuesto (escalera) | evidencia |
|---|---|---|---|---|
| recepcion-01 | supabase/migraciones-sin-aplicar | nueva | registro `docs/brain/migraciones-aplicadas.md` + RO-02 (costo alto: base de producción) | 00-recepcion.json:~50 · issue.md:18 |
| redactor-spec-01 | brain/migraciones-aplicacion-manual | nueva | alcance `plataforma:supabase`: buzón de salida, firma `enviada`, sin propuesta (copia no edita la fábrica) | 01-redactor-spec.json · plataformas/supabase/ficha.json:15 |
| redactor-spec-02 | brain/migraciones-fecha-inicial | nueva | solo captura; duda para Sergio (fecha de la primera fila) | 01-redactor-spec.json · spec v0.4.0:123 · infra-y-cuentas.md:43 |
| redactor-spec-03 | brain/promocion-sin-revision-migraciones | nueva | misma RO-02 (quién marca y quién revisa antes de dev → main); carril reglas | puesta-en-marcha.md:40 |
| redactor-spec-04 | brain/criterios-sin-codigo-con-brain-check | nueva | alcance `factory`: buzón, `enviada` | scripts/brain/verificar-brain.mjs:608 |
| constructor-01 | fabrica/spec-ruta-bajo-candado-reglas-ro | nueva; duplica a director-01 | alcance `factory`: buzón, `enviada` | .claude/hooks/candado.mjs:110 |
| director-01 | spec/ruta-cerrada-por-candado | alias de la anterior (misma causa) | fundir bajo una sola firma; no viaja dos veces | 09-director.json (comando Write, candado) |

## Notas para el barrido
- Fuga/costo: la tarea se bloqueó por una ruta que el candado niega al constructor; es de la fábrica, no del proyecto. Un solo pedido en `para-la-fabrica.json` (verificable con código: cruzar «Archivos a tocar» con FIJAS de `candado.mjs`).
- La RO-02 y el registro `migraciones-aplicadas.md` los escribe el bibliotecario (carril reglas, botón de Sergio). Al agregarla, correr `sembrar-registro.mjs --escribir` y llevar `registro.json`.
- Posible issue pedido `aprendizaje-a-codigo`: ninguno claro (verificar lo aplicado en la base exige leer producción).

## Capturas inválidas
Ninguna.

## lecturas.no_encontrado (corrección del índice + pregunta para la batería, en el carril reglas)
- 00-recepcion: «¿Dónde se registra qué migraciones de Supabase están aplicadas en producción?» (INDICE, infra-y-cuentas §3, plataforma-datos).
- 00-recepcion: «¿Hay un paso de revisión de migraciones en la promoción dev → main?» (puesta-en-marcha §A, reglas/).
- 01-redactor-spec: «¿Quién marca una migración aplicada y quién revisa antes de dev → main?»; respuesta hallada: no está escrito (supuestos S3 y S4 de la spec).
