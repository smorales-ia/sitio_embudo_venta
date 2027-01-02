# Spec · tarea 186 · [decisión] ¿Paso a la Spec tus respuestas de la tanda A y confirmas sus 5 supuestos?

Estado: LISTA

- **Interfaz:** APP · **Tipo:** docs · **Scope:** embudo-iapro · **Issue:** #186

## 1. Objetivo
Dejar comprobado que la Spec ya recoge lo que Sergio confirmó en este issue: las respuestas de la tanda A de escritura
(#66) sobre RF-43, RF-44, RF-51 y RN-15 y los 5 supuestos con que se construyó. Así las tandas siguientes de la oferta
`escritura` leen la decisión en la Spec y no la vuelven a preguntar. La premisa medida (FA-48) es que **ya está hecho**:
el texto entró a la Spec con el PR #214 y esta tarea no cambia ningún archivo fuera de su carpeta.

## 2. Contexto (fuentes)
- Spec, cabecera «Precisado en 0.4.0 · 1-ene-2027» (línea 9): registra la decisión y cita «su confirmación en el issue #186».
- RF-42 (Spec §6.3): quien vuelve a `/empezar` conserva la oferta `escritura` (supuesto 1).
- RF-43 (Spec §6.3): el rol de la oferta vive solo en Supabase; los adaptadores de correo y redes solo arman (supuesto 3).
- RF-44 (Spec §6.3): las salidas `crm` las manda la propia app con su `HUBSPOT_TOKEN`; n8n solo entrega `correo` y
  `social`; el horario hábil de los correos de marketing lo aplica la app (supuesto 5).
- RN-15 (Spec §6.3): la regla se lee «en la app».
- RF-50 (Spec §6.4): un lead cuenta en el mes en que llegó (supuesto 4).
- RF-51 (Spec §6.5): nombre del negocio y, sin empresa ni nombre, el negocio no se crea y la salida queda pendiente (supuesto 2).
- Ninguno de los seis IDs tiene ⚠ en `docs/brain/spec-mapa.md` (filas RF-42, RF-43, RF-44, RF-50, RF-51 y RN-15).
- Respuesta de Sergio: `issue.md:32-46` («Sí: pasa todo esto a la Spec. Los 5 supuestos quedan confirmados tal cual,
  sin cambios»). Viene como texto al final del cuerpo, sin el título «Respuestas»; se aplica igual (skill `spec-factory` §Respuestas).
- Skills de proyecto: `plataforma-automatizacion` §«La cola de salida» (el destino `crm` lo entrega la propia app) y
  `plataforma-datos` §HubSpot (sin propiedades nuevas); las dos ya dicen lo mismo que la Spec.

## 3. Alcance
**SÍ**
- Comprobar, con un comando por requisito, que la Spec contiene la letra de cada respuesta y de cada supuesto confirmado
  (RF-42, RF-43, RF-44, RN-15, RF-50, RF-51) y el registro de la decisión en su cabecera.
- Comprobar que la rama no cambia ningún archivo fuera de la carpeta de la tarea: la decisión ya está en la Spec y no
  queda texto que escribir ni código que construir.

**NO**
- Editar la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`): ya tiene el texto; tocarla sube el riesgo a alto.
- Regenerar `docs/brain/spec-mapa.md`: la Spec no cambia.
- Tocar código, pruebas, migraciones o workflows de n8n: los seis requisitos dicen «construido» en la Spec y la
  cabecera de la línea 9 aclara que ninguna conducta cambia.
- Sumar a la Spec la respuesta RF-43 · P4 del issue #66 (al cancelar, el negocio no se mueve): la Spec la descarta a
  propósito, porque la reemplazó la decisión del issue #100 que está en §6.1 (cabecera, línea 9).
- Reescribir `docs/embudo-escritura/01-diseno-construccion.md`: no contradice la Spec (medido: ninguna frase dice que
  n8n entregue al CRM).
- Cambiar skills, agentes o archivos de la fábrica (`.claude/`, `.fabrica/brain/`).

## 4. Archivos a tocar
<!-- Ninguno: la decisión ya está en la Spec (PR #214). El diff de la tarea queda solo en su carpeta. -->
| Ruta | Acción | Qué |
|---|---|---|

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 186`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/186/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (carril sin código: cada criterio se verifica con un comando, no con vitest; medidos el 2-ene-2027):
- **C1** · Dado la Spec de la rama · Cuando se busca la respuesta RF-42 · P1 · Entonces la fila de RF-42 dice que
  quien vuelve a `/empezar` **conserva** `escritura` y lo atribuye a «respuesta RF-42 · P1 del issue #66»
  · **Respuesta:** issue.md:42 (supuesto 1)
  · **Verifica:** `grep -cF 'respuesta RF-42 · P1 del issue #66' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
- **C2** · Dado la Spec de la rama · Cuando se busca la respuesta RF-43 · P1 y P3 · Entonces la fila de RF-43 trae las
  dos frases «vive **solo en Supabase**: no se agregan opciones a la propiedad de rol de HubSpot» y «solo **arman** la
  salida para la cola; el envío real lo hace n8n»
  · **Respuesta:** issue.md:37 y issue.md:44 (supuesto 3)
  · **Verifica:** `grep -cF 'vive **solo en Supabase**: no se agregan opciones a la propiedad de rol de HubSpot' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
  y `grep -cF 'solo **arman** la salida para la cola; el envío real lo hace n8n' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
- **C3** · Dado la Spec de la rama · Cuando se busca la respuesta RF-44 · P1 · Entonces la fila de RF-44 dice que
  `POST /api/salidas/pendientes` devuelve solo los destinos `correo` y `social`, que las salidas `crm` «las manda la
  propia app** en esa misma pasada» y que el «**horario hábil** de los correos de marketing lo aplica la app en esa
  ruta, nunca n8n»
  · **Respuesta:** issue.md:36 y issue.md:46 (supuesto 5)
  · **Verifica:** `grep -cF 'las manda la propia app** en esa misma pasada' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`;
  `grep -cF '**horario hábil** de los correos de marketing lo aplica la app en esa ruta, nunca n8n' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`;
  `grep -cF '**de los destinos' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
- **C4** · Dado la Spec de la rama · Cuando se busca la respuesta RN-15 · P1 · Entonces la fila de RN-15 dice
  «RN-15 se lee **«en la app»**»
  · **Respuesta:** issue.md:38
  · **Verifica:** `grep -cF 'RN-15 se lee **«en la app»**' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
- **C5** · Dado la Spec de la rama · Cuando se busca el supuesto 4 · Entonces la fila de RF-50 dice «Un lead cuenta en
  el mes en que **llegó**, no en el que cambió de oferta»
  · **Respuesta:** issue.md:45 (supuesto 4)
  · **Verifica:** `grep -cF 'Un lead cuenta en el mes en que **llegó**, no en el que cambió de oferta' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
- **C6** · Dado la Spec de la rama · Cuando se busca la respuesta RF-43 · P2 y el supuesto 2 · Entonces la fila de
  RF-51 atribuye el nombre del negocio a «respuesta RF-43 · P2 del issue #66» y dice que sin empresa ni nombre «el
  negocio **no se crea** y la salida queda pendiente para el reintento»
  · **Respuesta:** issue.md:37 y issue.md:43 (supuesto 2)
  · **Verifica:** `grep -cF 'respuesta RF-43 · P2 del issue #66' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
  y `grep -cF 'el negocio **no se crea** y la salida queda pendiente para el reintento' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
- **C7** · Dado la Spec de la rama · Cuando se busca el registro de la decisión · Entonces la cabecera «Precisado en
  0.4.0 · 1-ene-2027» cita «con su confirmación en el issue #186»
  · **Respuesta:** issue.md:32
  · **Verifica:** `grep -cF 'con su confirmación en el issue #186' docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → `1`
- **C8** · Dado la rama de la tarea frente a `dev` · Cuando se listan los archivos cambiados fuera de la fábrica ·
  Entonces la lista sale vacía: ni la Spec, ni el mapa, ni código, ni pruebas
  · **Verifica:** `git diff --name-only origin/dev...HEAD -- . ':(exclude).fabrica'` → salida vacía

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguno. No hay escrituras a Supabase, a HubSpot ni a n8n; la tarea no cambia ningún archivo
  fuera de su carpeta.
- **Nivel esperado:** `bajo` (el diff queda solo en `.fabrica/tareas/186/`, que el contrato de riesgo cuenta aparte). Lo
  subiría a `alto` cualquier cambio en `docs/_md/**` (contrato de riesgo, `referencia.md`), y a `medio` o `alto` tocar
  `src/lib/salidas.ts`, `src/app/api/**` o `n8n/**` (skills `plataforma-datos` y `plataforma-automatizacion`); los tres
  están en el NO.
- **Aviso al director:** la tabla §4 no tiene filas, así que `alcance.mjs` calculará el carril `completo` («no hay
  archivos que clasificar»). No hay nada que probar en rojo ni que construir: los C1..C8 se comprueban con los comandos
  de arriba, sin vitest.
- **S1** · La Spec de la rama es la de `dev` después del PR #214 (commit `f3c2518`). Fuente: `estado.json`
  (desbloqueo del 2-ene-2027) y `bibliotecario.md` de esta tarea; lo confirman C1..C7, medidos en la carpeta de trabajo.
- **S2** · La respuesta de Sergio al final del cuerpo del issue (`issue.md:32-46`) vale como «Respuestas» aunque no
  lleve ese título. Fuente: skill `spec-factory` §Respuestas (cada respuesta manda) y `estado.json` (Sergio confirmó el
  sí también en el chat).

## 7. Preguntas abiertas
- Ninguna. La única decisión de producto del issue ya está contestada (`issue.md:32`) y en la Spec (C1..C7).

## 8. Fuera de la Spec
- «Con esto, las tandas B, C y E ya no tienen que volver a preguntar lo mismo» (`issue.md:48`): es una consecuencia,
  no un requisito; esas tandas no tienen número en el issue y no se les deja nada.
- La cita «Spec línea 283» del cuerpo del issue (`issue.md:18`) quedó vieja: RF-44 hoy está en la línea 325. No se
  corrige nada; los criterios citan por ID.
