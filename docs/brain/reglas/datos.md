# Reglas de los datos compartidos en Supabase

- **RO-07** · Antes de escribir una columna o cambiar un trigger que otro motor ya lee, se buscan sus lectores y cada
  uno lleva su caso. Síntoma: en la tanda #151, al pasar la secuencia S1 a las columnas `correo_*` de `leads` (que la
  secuencia SE ya leía), SE empezó a leer el paso de S1; devolver un lead de SE a `s3` le reabrió una rama terminada;
  un filtro dejó fuera a quien terminó S1; y sumar una condición al trigger de `lead_eventos` repitió filas que la
  vista `embudo_metrica` y el reloj de `se-e4` leen como hechos nuevos. Costó 4 vueltas extra del aprobador. Causa:
  las specs cuidaron al otro motor solo corriendo su suite vieja, que no tenía filas del motor nuevo, y nadie buscó
  quién leía la columna o la tabla. Regla: la spec que empieza a escribir una columna de `leads`, cambia su valor o
  cambia un trigger que inserta en una tabla de historial busca cada lector (en `src/lib/` y en las vistas de
  `supabase/migrations/`) y, por cada uno, pide un caso con la fila nueva o dice por qué no cambia; si el lector es
  una vista, la nombra en su §4. Desde 2026-12-31, #151 (antes, #82).
