# Reglas de la cola de salida del proyecto

- **RO-04** · Una salida que crea algo que no se deshace se cierra igual y deja rastro. Síntoma: en la tanda C
  (escritura-c, bloque 1) la salida `negocio` creaba el negocio en HubSpot y, si Supabase no respondía al guardar
  `crm_negocio_id`, quedaba para reintentar: la pasada siguiente habría creado un segundo negocio, que no se borra
  solo. Costó una vuelta del aprobador y lo marcaron seguridad y riesgo. Causa: la cola reintenta toda salida que no
  termina bien (Spec RF-44) y nada distinguía una escritura que no se puede repetir. Regla: antes de crear, se mira si
  el lead ya tiene el id; tras crear algo que no se deshace en una herramienta externa (hoy, el negocio del CRM en
  `entregarNegocio` de `src/lib/salidas.ts`), la salida se marca `hecha` con su `id_externo` aunque falle guardar el id
  en `leads`, y ese fallo deja un log de error con los ids que lo unen (de la salida, del lead y el externo), nunca el
  email ni un valor de la carga. Hoy el log de `src/lib/salidas.ts:350` no lleva el id del lead. Desde 2026-12-22,
  escritura-c.
