# Reglas de las migraciones de Supabase

- **RO-02** · Cada migración nueva se anota en el registro y se revisa antes de promover. Síntoma: la migración
  `20261214120000_embudo_escritura.sql` estuvo dos días en `dev` sin existir en la base de producción; de haber llegado
  así a `main`, la app habría fallado contra tablas y columnas que no estaban. Causa: las migraciones se aplican a mano
  en el Supabase de producción y el gate no tiene credenciales de Supabase (las pruebas nunca llaman servicios reales),
  así que ninguna prueba detecta un archivo sin aplicar y no quedaba nada escrito que lo mostrara. Regla: el PR que
  agrega un archivo a `supabase/migrations/` agrega en el mismo PR su fila al [registro](../migraciones-aplicadas.md)
  con estado `pendiente`; quien la aplica en producción cambia esa fila a `aplicada` y anota la fecha; el PR
  de `dev` a `main` no se mergea mientras un archivo de `supabase/migrations/` de `dev` falte en el registro o
  esté `pendiente`: primero se aplica y se anota. Desde 2026-12-16, #86.
