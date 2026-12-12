# Reglas de la Spec del proyecto

- **RO-01** · Las skills de proyecto y el `CLAUDE.md` raíz siguen a la Spec. Síntoma: en las tareas #8 y #9, doce
  capturas de cinco agentes chocaron con skills que describían la versión anterior («3 llamadas a HubSpot», «único
  secreto `HUBSPOT_TOKEN`», TBD-07 ya retirado) y cada agente tuvo que decidir solo cuál mandaba. Causa: la Spec subió
  de versión sin revisar las 4 skills de proyecto ni el `CLAUDE.md` raíz. Regla: el PR que sube la versión de la Spec
  (o cambia una RF, un secreto de RNF-02 o una ruta) revisa en el mismo PR `CLAUDE.md` y las skills `reglas-proyecto`,
  `plataforma-datos`, `plataforma-automatizacion` y `stack-app`; mientras no calcen, manda la Spec y el choque se
  anota. Desde 2026-12-07, #8 y #9.
