# Reglas de las pruebas del proyecto

- **RO-03** · Una prueba «tal cual» compara cada texto con el documento del que de verdad sale. Síntoma: en la tanda B
  (#74) siete capturas chocaron con pruebas que exigían todos los textos de `src/content/escritura.ts` en el diseño §12,
  y en #106 los textos de `/escritura/videos` hicieron fallar «RF-45 · C1» porque salen de
  `docs/embudo-escritura/04-prompts-v0.md` §5 (Spec RF-56), no de §12. Causa: la prueba y la skill `reglas-proyecto`
  daban un solo documento como fuente de todo el archivo de textos, aunque la Spec nombra otro para una pantalla.
  Regla: antes de agregar textos a `src/content/`, el redactor busca en la Spec de qué documento y sección sale cada
  pantalla; si no es el que ya prueba el archivo, la spec de la tarea separa esa parte, con su propia prueba «tal cual»
  contra su documento, y la prueba vieja la excluye por nombre. Desde 2026-12-21, #74 y #106.
