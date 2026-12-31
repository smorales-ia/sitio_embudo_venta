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

- **RO-06** · Un webhook que responde 502 para que el emisor reintente debe poder repetirse paso por paso. Síntoma: en
  la tanda D (#125, bloque 2) `POST /api/conversion` escribía la etapa del lead antes de encolar su negocio del CRM; si
  la cola fallaba respondía 502 y, en el reintento del SaaS, la etapa ya estaba escrita, RN-18 no la volvía a aprobar
  y el negocio no se encolaba nunca. Costó una vuelta del aprobador. En escritura-c el aviso por lotes de Brevo tenía
  el borde contrario: un 502 a mitad del lote hacía que el reintento repitiera lo ya escrito. Causa: la idempotencia
  se apoyó en una marca que se escribe a mitad de camino, y las pruebas no simulaban un fallo en cada paso intermedio
  seguido de la segunda llamada. Regla: lo que no se recalcula solo (encolar una salida) va **antes** de escribir el
  dato que lo condiciona y lleva una `clave` que absorba la repetición; si el dato ya quedó escrito por un intento
  anterior y el efecto falta, se vuelve a pedir (como `src/lib/calendly-webhook.ts` y `src/lib/conversion.ts:307`); y
  la spec y las pruebas cubren un fallo en cada escritura intermedia seguido del reintento (`src/lib/conversion.test.ts`
  RF-55 · S5). Desde 2026-12-23, #125.

- **RO-08** · La `clave` de una salida cambia con cada evento que debe llegar a la herramienta. Síntoma: en #173 el
  movimiento del negocio a «Lead» al cancelar llevaba la clave `mover_negocio:<lead>:<etapa>`; la segunda vez que el
  mismo lead cancelaba y reagendaba, `ignore-duplicates` descartaba la salida sin error y el negocio quedaba en Demo
  agendada. En #66 la clave `crm:<id>:<actualizado_en>` solo cambia porque un trigger toca `actualizado_en` en cada
  update: sin él, los cambios dejarían de encolarse. Causa: la clave se armó con lo que identifica al lead y no con lo
  que identifica al evento, y la repetición que se descarta no deja rastro. Regla: la clave lleva el id del evento que
  la origina (la cita, el instante del cambio) si ese evento puede repetirse en otro ciclo; la prueba recorre el ciclo
  dos veces y espera dos salidas (`src/lib/salidas.test.ts` «#173 · C8»); quien cambie un trigger o una columna que
  arma una clave revisa que siga cambiando. Desde 2026-12-31, #173 (y #66).
