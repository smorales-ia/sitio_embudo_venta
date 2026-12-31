# Reglas de HubSpot del proyecto

- **RO-05** · Un objeto nuevo de HubSpot exige revisar los alcances del token. Síntoma: en #117 la pasada horaria de
  etapas (RF-52) respondía 502 en producción y nadie lo vio durante horas: el token de la app privada «Embudo iapro»
  solo tenía permiso sobre contactos, y RF-51 y RF-52 leen y escriben negocios. Causa: la guía de puesta en marcha
  creaba el token con los alcances de contactos y «nada más» (`docs/guias/tus-pasos.md` §2a), ninguna tarea los volvió
  a mirar al sumar negocios, y ninguna prueba puede verlo porque el token no entra a los tests. Regla: cuando una tarea
  hace que la app use un objeto de HubSpot que no usaba (negocios, pipelines u otro), la spec nombra el alcance que
  necesita y lo compara con los que piden `docs/guias/tus-pasos.md` §2a y la skill `plataforma-datos` §Token y
  ambientes; si falta, actualiza esos dos textos y deja como paso de Sergio, con su botón exacto, sumar el alcance a la
  app privada antes de publicar. Desde 2026-12-22, #117.
