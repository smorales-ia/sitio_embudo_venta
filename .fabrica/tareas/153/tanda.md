# Tanda #153 · Tanda: campaña de correo C · S3, S4 y el boletín mensual

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 3/5 «S4 y boletín mensual, con su alta desde el pie del sitio»
- **Bloques:** 5 · listos 2 · parciales 0 · bloqueados 0 · por hacer 3

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | la baja manda y los textos de S3, S4 y el boletín | RN-27 | sí | cerrada | listo | 3 | — |
| 2 | S3: cadencia, casos, invitación y pausa a 90 días | RF-65 | no | cerrada | listo | 2 | — |
| 3 | S4 y boletín mensual, con su alta desde el pie del sitio | RF-66 | no | construccion | — | 1 | — |
| 4 | medición de S2, S3 y S4 en el webhook de Brevo | RF-97 | no | spec | — | 0 | — |
| 5 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RN-27 | 1 | lista | — |
| RF-65 | 2 | lista | — |
| RF-66 | 3 | lista | — |
| RF-97 | 4 | lista | — |
| INT-1 | 5 | lista | — |

## Preguntas para Sergio
- **RN-27** · P1 · ¿Qué texto lleva cada correo quincenal de S3 (asunto por proceso, «[El caso]» y «[La idea]», y la variante por tamaño)? El diseño §6.4 solo los describe y `docs/contenido/guiones.md` trae guiones de video con el llamado «Comenta DIAGNÓSTICO», que el quincenal no puede llevar; ningún documento los tiene escritos para correo. Mientras no estén, el banco queda sin entradas y **todo quincenal y todo boletín salen con el mismo bloque genérico** (S3), es decir, la misma persona recibe el mismo contenido cada vez hasta que haya casos confirmados. La Respuesta RF-66 · P4 fija que el banco es uno solo, pero no trae sus textos · **Bloquea:** no (la Spec §2.7.1 ordena el genérico mientras tanto y el envío real empieza en la última tanda, cuando Sergio confirma los casos, diseño §9 paso 3) · **Se resuelve con:** Sergio escribe los contenidos en el diseño §6.4 (o aprueba que se redacten desde los guiones) y los confirma uno por uno.
- **RN-27** · P2 · Códigos de S3: el diseño los llama `s3-c<n>` y `s3-invita` y RF-97 los llama `s3-e<n>`; los fija el bloque 2 (RF-65) · **Bloquea:** no para este bloque (no fija códigos) · **Se resuelve con:** Spec RF-97 contra el diseño §6.4 y §6.5; `.fabrica/tareas/153/01-spec-RF-97.md` §7 P1.
- **RN-27** · P3 · **Cerrada.** Quien sale de la baja y vuelve a `s1` retoma en `correo_paso + 1` (S1, C14). La resuelve la skill `plataforma-automatizacion`, que manda sobre esta spec: la clave `secuencia:<lead>:s1-e<n>` es idempotente con `ignore-duplicates`, así que repetir `s1-e1` no manda nada; `segmentos.ts:183` ya dice «quien vuelve a S1 retoma en el mismo paso».
- **RN-27** · P4 · ¿Quien quedó en `queja` (marcó spam) y vuelve a marcar la casilla también vuelve? RN-27 solo nombra la baja; aquí sigue fuera (S2) · **Bloquea:** no · **Se resuelve con:** Spec RN-27 y RN-14.
- **RF-65** · P1 · ¿Los correos de S3 se etiquetan `s3-e<n>`, como dice la Spec RF-97, o `s3-c<n>` y `s3-invita`, como dice el diseño §6.4 y §6.5? · **Bloquea:** no · **Se resuelve con:** Spec RF-97, que manda sobre el diseño según su cabecera: `s3-e<n>` (S1). Si Sergio prefiere los del diseño, hay que cambiar también la Spec RF-97 y el bloque 4.
- **RF-65** · P2 · La invitación cada 2 meses, ¿reemplaza al quincenal de ese turno (un correo cada 15 días en total) o se suma como un correo aparte? · **Bloquea:** no · **Se resuelve con:** Spec RN-25 y diseño §10, que cuidan la frecuencia: reemplaza (S2).
- **RF-65** · P3 · La spec de integración (`01-spec-INT-1.md` §3 SÍ) también tiene en su SÍ el ajuste de `integracion-campana.test.ts` e `integracion-asistencia.test.ts`. Ahora lo hace este bloque (C16). ¿Lo deja INT-1 como «si el bloque 2 no lo hizo»? · **Bloquea:** no · **Se resuelve con:** la reescritura de `01-spec-INT-1.md` con `· respuestas: issue.md`, que ya prevé ese caso para el rebote («si el bloque 4 ya lo construyó así … esos dos archivos no cambian aquí»).
- **RF-66** · P1 · La Respuesta P2 pide «el mismo aviso de error de red que ya usa el formulario del embudo», pero ese formulario no tiene ninguno: si la red falla, la persona sigue sin aviso (`src/lib/enviarLead.ts:13-15`). Aquí se hace igual: sin red, se ve «Listo…» (S3, C8). ¿Basta así, o quieres un aviso propio? Si es así, escribe su texto · **Bloquea:** no · **Se resuelve con:** Respuesta RF-66 · P2 y el código del embudo; texto de Sergio si quiere aviso.
- **RF-66** · P2 · Si la persona no marca la casilla de marketing, se ve el resumen de errores de `/empezar` (S6, C10). ¿Basta, o quieres una frase propia bajo la casilla? · **Bloquea:** no · **Se resuelve con:** cuerpo del issue («sin la casilla no se guarda nada») y `src/content/landing.ts:77`.
- **RF-66** · P3 · Quien ya es lead con `calificacion = pendiente` (dejó `/empezar` en la primera pantalla) y se suscribe desde el pie conserva `pendiente` (Respuesta P3), y RN-24 no le da segmento: no recibe nada, tampoco el boletín. ¿Basta así? · **Bloquea:** no · **Se resuelve con:** Respuesta RF-66 · P3 y Spec RN-24.
- **RF-66** · P4 · ¿El lead nuevo del pie entra con `paso = contacto` (y `lifecyclestage = lead` en HubSpot)? La Respuesta P3 no lo dice; se supone que sí (S1) · **Bloquea:** no · **Se resuelve con:** Spec RN-04 y RF-03.
- **RF-66** · P5 · «Rotación general»: se lee como un solo orden para todos, por mes calendario (S4). Si querías que cada persona empiece por el primer caso al suscribirse, cambia C15 · **Bloquea:** no · **Se resuelve con:** Respuesta RF-66 · P4 y Spec RF-66 («igual para S4 y para quien se suscribe desde el pie»).
- **RF-66** · P6 · ¿El boletín se etiqueta `boletin-<aaaa-mm>` (diseño §6.6) o `s4-e<n>` (Spec RF-97)? Se usa el del diseño (S8); el webhook reconoce las dos · **Bloquea:** no · **Se resuelve con:** Spec RF-97 y diseño §6.6; `01-spec-RF-97.md` §7 P1.
- **RF-97** · P1 · ¿Los códigos (y `utm_content`) de los correos de S3 y S4 son los del diseño §6.4 a §6.6 (`s3-c<n>`, `s3-invita`, `boletin-<aaaa-mm>`) o los de RF-97 (`s3-e<n>`, `s4-e<n>`)? · **Bloquea:** no (el webhook reconoce las dos familias, C7 y C8; RF-65 construye S3 con `s3-e<n>` y RF-66 el boletín con `boletin-<aaaa-mm>`; queda por decidir si la otra familia se retira de la Spec o del diseño) · **Se resuelve con:** Spec RF-97 contra `docs/campana-marketing/01-diseno-construccion.md` §6.4 a §6.6, decisión de Sergio.
- **INT-1** · P1 · Quien vuelve a marcar la casilla y deja el formulario de `/empezar` en la primera pantalla queda con `calificacion = pendiente` (`leadDelContacto`, `src/lib/embudo.ts:102`). Lo mismo le pasa a un lead `pendiente` que se suscribe desde el pie y conserva su calificación (Respuesta RF-66 · P3). En los dos casos RN-24 no le da segmento (`segmentos.ts:143`) y no recibe nada, ni S3 ni el boletín. C4 recorre el formulario completo y C9 usa un lead con calificación. ¿Basta así? · **Bloquea:** no · **Se resuelve con:** Spec RN-27, RN-24 y la Respuesta RF-66 · P3; es la misma pregunta que `01-spec-RF-66.md` §7 P3.
