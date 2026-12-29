# Tanda #142 · Tanda: escritura E · redes: publicaciones, respuesta automática y privacidad

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 6 · listos 0 · parciales 0 · bloqueados 0 · por hacer 6
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | privacidad: Meta en la política | RF-60 | no | spec | — | 0 | — |
| 2 | tabla publicaciones y migración de purga | RF-57 | sí | spec | — | 0 | — |
| 3 | publicar: rutas y workflow | RF-58 | no | spec | — | 0 | — |
| 4 | respuesta automática de Meta | RF-59 | no | spec | — | 0 | — |
| 5 | purga a 90 días y aviso de LinkedIn | RN-23 | no | spec | — | 0 | — |
| 6 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-60 | 1 | lista | — |
| RF-57 | 2 | lista | — |
| RF-58 | 3 | lista | — |
| RF-59 | 4 | lista | — |
| RN-23 | 5 | lista | — |
| INT-1 | 6 | lista | — |

## Preguntas para Sergio
- **RF-60** · P1 · La política promete en §8 publicar cada cambio «con su fecha de actualización». `fechaActualizacion` en `src/config/empresa.ts` dice hoy «29 de diciembre de 2026». ¿Se mueve al día en que se mezcle esta tanda? · **Bloquea:** no · **Se resuelve con:** decisión de Sergio al revisar el PR (riesgo alto, lo mezcla él); RF-60 no lo pide.
- **RF-60** · P2 · La política no tiene, en §2, una fila para «comentarios y mensajes que nos dejas en Instagram y Facebook», ni, en §3, la base legal de responderlos (¿«Tu solicitud», porque pediste el enlace, o «Interés legítimo»?). RF-60 pide solo la fila de proveedores. ¿Se agregan las dos filas y con qué base legal? · **Bloquea:** no · **Se resuelve con:** decisión de Sergio (texto legal); puede pedirlas al revisar el PR.
- **RF-57** · P1 · La Spec RF-59 y el diseño §11 (líneas 263–266) siguen diciendo que se responde a cualquier comentario en una publicación de la tabla; R7 lo cambió. ¿Sergio actualiza la Spec en el bloque de integración (la fábrica no escribe `docs/_md/`)? · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R7; recepción «Riesgo previsible» (INT-1).
- **RF-57** · P2 · La skill `reglas-proyecto` («Se lanza con el dominio de Railway…») y TBD-03 siguen como si `iapro.cl` no respondiera. ¿Se actualizan al cerrar la tanda? · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R1.
- **RF-58** · P1 · ¿Quién construye `src/lib/proveedores/meta-social.ts` y qué devuelve al «armar»? El issue lo pone en este bloque, pero la Spec RF-58 no lo nombra, la Respuesta RF-43 · P3 dice que el adaptador de redes solo arma y no envía (skill `plataforma-automatizacion`), y `ProveedorSocial.publicarVideo` devuelve un `idExterno` que en este flujo recién llega después, por `/api/publicaciones/hecha`. · **Bloquea:** no · **Se resuelve con:** Spec RNF-08 (pendiente, fuera de esta tanda) y `.fabrica/tareas/66/01-spec-RF-43.md` S9 («qué `idExterno` devuelven al armar lo fija la tanda que los construya»); queda para RF-59 (bloque 4), que usa `responderComentario` y `enviarMensaje`, o para INT-1.
- **RF-58** · P2 · ¿El asunto del aviso de publicación asistida es «Publicación asistida en LinkedIn · {utm_content}» (S1)? · **Bloquea:** no · **Se resuelve con:** Sergio en la revisión del PR (riesgo alto, lo mezcla él); si cambia, se cambia solo `src/content/publicaciones.ts`.
- **RF-59** · P1 · ¿Qué `utm_content` lleva el enlace de un DM espontáneo, que no viene de ninguna publicación? Esta spec usa `dm` (C12) · **Bloquea:** no · **Se resuelve con:** Spec RF-59 y skill `plataforma-automatizacion` §Reglas («utm_content propio de cada publicación o correo»). Ninguna nombra el DM espontáneo.
- **RF-59** · P2 · ¿Cada mensaje nuevo de una misma conversación recibe otra vez el texto espontáneo? Esta spec sigue la Spec al pie de la letra («un mensaje directo → respuesta»): cada `mid` nuevo responde. Así, el «gracias» de alguien que ya recibió el enlace vuelve a recibirlo · **Bloquea:** no · **Se resuelve con:** Spec RF-59 y R7 («se manda igual que antes»).
- **RF-59** · P3 · ¿«escrituras» (plural) o «reescritura» cuentan como la palabra clave? Esta spec exige la palabra completa ESCRITURA y solo ignora mayúsculas, tildes y signos alrededor (C10) · **Bloquea:** no · **Se resuelve con:** R7 («sin distinguir mayúsculas, tildes ni signos alrededor»).
- **RF-59** · P4 · ¿Por qué canal llega a la app un comentario de LinkedIn para avisar a `EMAIL_AVISOS_DUENO`? LinkedIn no tiene API ni app aprobada (TBD-18). La recepción dejó «aviso de LinkedIn» en el bloque 5. Este bloque solo deja el asunto en `social.ts` · **Bloquea:** no · **Se resuelve con:** Spec RF-59 (última oración), TBD-18, diseño §12.8. Lo cruza INT-1.
- **RF-59** · P5 · R7 contradice el texto de la Spec RF-59 («un comentario en una publicación de `publicaciones` → … respuesta»). La fábrica no edita `docs/_md/**`, así que Sergio tiene que actualizar ese criterio al marcar RF-59 como construido (INT-1) · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R7.
- **RN-23** · P1 · La recepción llama a este bloque «purga a 90 días y aviso de LinkedIn», pero la Spec pone el aviso de LinkedIn en RF-58 (con su prueba «linkedin sin app queda asistida y avisa») y en RF-59. Las specs de los bloques 3 y 4 aún no existen: la de integración (INT-1) debe comprobar que lo tienen en su SÍ · **Bloquea:** no · **Se resuelve con:** Spec §6.9 RF-58 y RF-59; `01-spec-RF-58.md` y `01-spec-RF-59.md` cuando estén.
- **RN-23** · P2 · La skill `plataforma-automatizacion` («Los workflows de hoy») dice que `embudo-salidas` corre cada 10 minutos y nada más. Con este bloque también llama a la purga cada día a las 4:00. Ningún agente toca `.claude/`: ¿lo actualiza Sergio o el bibliotecario al cerrar la tanda? · **Bloquea:** no · **Se resuelve con:** issue.md §Respuestas R2.
- **RN-23** · P3 · Si el bloque 4 necesita una columna para guardar la decisión de R7 (por ejemplo `decision`), esa columna exige una migración que hoy no existe y entraría a la lista de C1. ¿La integración lo concilia? · **Bloquea:** no · **Se resuelve con:** S5 (la decisión se lee de `respuesta` vacía) y la spec del bloque 4.
- **INT-1** · P1 · La Spec RF-59 dice «Un comentario en LinkedIn no se responde: se avisa a `EMAIL_AVISOS_DUENO` con la respuesta sugerida», pero LinkedIn no tiene API ni app aprobada (TBD-18) y nada trae ese comentario a la app; RF-58, RF-59 y RN-23 lo dejan fuera y solo queda el asunto «Comentario en LinkedIn · {publicación}» en `src/content/social.ts`. ¿Se saca esa oración de RF-59 (Sergio responde en LinkedIn a mano con la respuesta pública de §12.8) o se define un canal (por ejemplo, que Sergio reenvíe el comentario)? · **Bloquea:** no (para INT-1, que no agrega comportamiento; sí para marcar RF-59 completo en el paso 3) · **Se resuelve con:** decisión de Sergio; Spec §6.9 RF-59 y §5 TBD-18; diseño §11 línea 267 y §12.8 línea 359.
- **INT-1** · P2 · ¿El `id` que devuelve `POST /me/videos` de Facebook (RF-58 lo guarda en `publicaciones.id_externo`) coincide con el `post_id` del aviso de un comentario (RF-59 busca por él)? Si no, los comentarios de Facebook no se responden. · **Bloquea:** no · **Se resuelve con:** la primera publicación real de Facebook (paso 7); si no calza, una tarea suelta que ajuste RF-58 o RF-59 (riesgo alto si toca `n8n/**`).
- **INT-1** · P3 · El issue pide que la integración marque las cinco filas en la Spec y regenere el mapa, pero `docs/_md/**` está bajo candado para todo agente. Se deja como paso 3 de Sergio, igual que en la tanda D. ¿Basta así? · **Bloquea:** no · **Se resuelve con:** `.claude/hooks/candado.mjs:107`; precedente de #125, Respuesta INT-1 · P1.
