# Tanda #escritura-c · Tanda: escritura C · seguimiento: negocio en el CRM y secuencia de correo SE

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 6 · listos 0 · parciales 0 · bloqueados 0 · por hacer 6
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | negocio en «Demo agendada» y movimientos | RF-51 | no | spec | — | 0 | — |
| 2 | etapas desde el CRM y orden de avance | RF-52, RN-18 | no | spec | — | 0 | — |
| 3 | secuencia SE: entrada, mínimos y armado de 5 correos | RF-53 | no | spec | — | 0 | — |
| 4 | medición por clic de la secuencia | RN-20 | no | spec | — | 0 | — |
| 5 | baja global y salida de la secuencia | RN-19 | no | spec | — | 0 | — |
| 6 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-51 | 1 | lista | — |
| RF-52 | 2 | lista | — |
| RN-18 | 2 | lista | — |
| RF-53 | 3 | lista | — |
| RN-20 | 4 | lista | — |
| RN-19 | 5 | lista | — |
| INT-1 | 6 | lista | — |

## Preguntas para Sergio
- **RF-51** · P1 · El negocio se asocia al contacto leyendo su `hs_object_id` por email; si el contacto todavía no está en HubSpot (RF-15 falló y su salida `upsert_contacto` sigue pendiente), ¿el negocio se crea igual sin asociación o espera? Esta spec lo resuelve esperando: `crearNegocio` rechaza y la salida se reintenta en la pasada siguiente, donde el `upsert_contacto` —encolado antes, y la lectura va por `creado_en.asc`— ya habrá corrido. · **Bloquea:** no · **Se resuelve con:** Spec RF-51 («asociado a su contacto») y RN-16.
- **RF-51** · P2 · Una salida `negocio` que quedó `fallida` tras 5 intentos no la reintenta nadie y su negocio no existirá en el CRM: ¿basta con que el responsable lo cree a mano, o la tanda D necesita una reencolada? · **Bloquea:** no · **Se resuelve con:** Spec RF-44 (5 intentos y `fallida`) · queda para el PR como pendiente.
- **RF-52** · P1 · ¿La respuesta de la ruta debe informar algo más que `{ ok, negocios, aplicados }` (por ejemplo los omitidos por retroceso) para que Sergio lo vea en los logs? · **Bloquea:** no · **Se resuelve con:** Spec §6.5 RF-52 no fija el cuerpo de la respuesta; el contador elegido basta para los criterios y no lleva datos personales.
- **RF-52** · P2 · ¿Un negocio del pipeline sin contacto asociado (hoy el adaptador lo descarta, `hubspot-crm.ts`) debería dejar un aviso a `EMAIL_AVISOS_DUENO`? · **Bloquea:** no · **Se resuelve con:** Spec §6.5 no lo pide; RF-48 limita los avisos al dueño a la demo agendada y cancelada.
- **RN-18** · P1 · ¿Quién pone `etapa_venta = calificado`? Hoy ninguna RF lo asigna: RF-47 pone `demo_agendada` y solo la cancelación deja `calificado`, así que un lead que califica y no agenda nunca pasa por esa etapa. Esta spec fija el orden, no quién escribe cada etapa · **Bloquea:** no · **Se resuelve con:** Spec §6.4 RN-17 y §6.5 RN-18 (misma pregunta abierta en `.fabrica/tareas/74/01-spec-RN-17.md` P1).
- **RN-18** · P2 · Si el responsable mueve un negocio de «Perdido» a «Prueba» a mano en el CRM, ¿la app debe seguirlo (supuesto S2: sí) o `perdido` es definitivo? · **Bloquea:** no · **Se resuelve con:** Spec §6.5 RN-18 («`perdido` lo pone el responsable») y §6.7 RF-55.
- **RN-18** · P3 · ¿Qué hace la app si el CRM manda una etiqueta que no es ninguna de las seis del pipeline (una etapa nueva que creó el responsable)? Esta spec la descarta sin escribir nada (C9); el aviso de ese descarte, si hace falta, es de RF-52 · **Bloquea:** no · **Se resuelve con:** Spec §6.5 RF-52 («mapea la etiqueta de la etapa a `etapa_venta`»).
- **RF-53** · P1 · ¿El cuerpo redactado de los cinco correos queda como está o Sergio reescribe algún párrafo? · **Bloquea:** no · **Se resuelve con:** el diseño §12.7 fija asunto, botón y la idea; lo demás se revisa en el PR (S9).
- **RF-53** · P2 · `se-e1` promete «la cuenta: tiempo por operación hoy vs. con el sistema». ¿Con qué cifra de «hoy» se hace esa cuenta? · **Bloquea:** no · **Se resuelve con:** mientras no haya una cifra validada, se escribe sin número (S10, Spec §6.1 «nunca cifras sin validar»).
- **RF-53** · P3 · ¿El caso del estudio de Valparaíso de `se-e2` ya está confirmado por el cliente? · **Bloquea:** no · **Se resuelve con:** Spec RF-53 («el caso de `se-e2` solo con `confirmado: true`; mientras, el bloque genérico»), aplicado en C12.
- **RF-53** · P4 · ¿La SE debe pausarse cuando `etapa_venta = perdido`? · **Bloquea:** no · **Se resuelve con:** RN-19 no lo nombra; esta spec no lo agrega y queda cubierto por la salida de la secuencia del bloque 5.
- **RN-20** · P1 · ¿Un clic que no cuenta (filtro de seguridad, baja o política) debería quedar igual como fila de `correo_eventos` para poder auditar cuántos descarta el filtro? · **Bloquea:** no · **Se resuelve con:** Spec RN-12 y RN-20 (hoy se aplica S2, el mismo criterio que la S1).
- **RN-20** · P2 · ¿El decaimiento lo aplica la pasada de la secuencia SE (RF-53, C10) o una pasada propia con su horario? · **Bloquea:** no · **Se resuelve con:** Spec RN-20 y RF-53, que no nombran la pasada; se usa la de RF-53, igual que la S1 lo hace en `manejarPendientesEmail` (`src/lib/email/rutas.ts:192`).
- **RN-20** · P3 · ¿Conviene una clave única en `correo_eventos` (lead + código + tipo + momento) para que un evento repetido de Brevo no sume otro clic? · **Bloquea:** no · **Se resuelve con:** Spec §6.3, que define la tabla sin esa clave; cambiarla es otra migración.
- **RN-19** · P1 · Un lead de la oferta `escritura` que ya está `activo` en la S1 (entró antes de este cambio) ¿se queda hasta terminar sus 7 correos del Diagnóstico o se pausa? · **Bloquea:** no · **Se resuelve con:** RN-19 no lo nombra y la S1 no se toca hasta TBD-20 (`issue.md:17`, diseño §16): C13 solo evita entradas nuevas y quien ya está activo termina.
- **RN-19** · P2 · Cuando un lead sale de SE, ¿hay que anular la salida `correo` de tipo `secuencia` que quedó `pendiente` en la cola (se puede enviar hasta 10 minutos después)? · **Bloquea:** no · **Se resuelve con:** Spec RF-44 no tiene estado `cancelada` y RN-19 no lo pide; queda fuera del alcance.
- **RN-19** · P3 · El texto de `/email/baja` dice «Si tienes un diagnóstico agendado, igual te llegan los recordatorios de esa reunión»; para la oferta `escritura` sería «demo». ¿Se deja igual? · **Bloquea:** no · **Se resuelve con:** el diseño §12.7 («Pie legal igual a S1») lo deja igual; cambiarlo es decisión de Sergio sobre `docs/decisiones-equipo.md`.
- **INT-1** · P1 · Si un lead sale de SE (`agendo`, `baja`) mientras su salida `correo` de tipo `secuencia` sigue `pendiente` en la cola, ese correo se envía igual hasta 10 minutos después. ¿Hace falta un estado `cancelada` en `salidas`? · **Bloquea:** no · **Se resuelve con:** Spec RF-44 no tiene ese estado y RN-19 no lo pide (misma pregunta en `01-spec-RN-19.md` P2); queda para el PR como pendiente.
- **INT-1** · P2 · El recorrido de C1 deja al mismo lead con `correo_agendo_desde = "se-e1"` y después activo otra vez en `se-e4`. ¿Sergio quiere ver esos dos momentos separados en alguna parte, o basta con `correo_eventos`? · **Bloquea:** no · **Se resuelve con:** Spec RN-19 solo exige guardar el último correo al salir; la vista `embudo_metrica` (RF-50) no mira la secuencia.
- **INT-1** · P3 · ¿La pasada de `POST /api/salidas/pendientes` (cada 10 minutos, hasta 50 salidas) aguanta la secuencia SE, las salidas `crm` y los avisos juntos cuando haya volumen? · **Bloquea:** no · **Se resuelve con:** Spec RF-44 fija los límites y no pide medirlos; con el volumen del MVP no se mide hasta tener datos reales.
