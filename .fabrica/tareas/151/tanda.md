# Tanda #151 · Tanda: campaña de correo A · un solo motor (S1 a Supabase y el segmento)

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 4 · listos 0 · parciales 0 · bloqueados 0 · por hacer 4
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | un solo motor de S1 (migración y copia) | RF-61 | sí | spec | — | 0 | — |
| 2 | segmentos y transiciones | RF-62, RN-24 | no | spec | — | 0 | — |
| 3 | frecuencia y copia al CRM | RN-25 | no | spec | — | 0 | — |
| 4 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-61 | 1 | lista | — |
| RF-62 | 2 | lista | — |
| RN-24 | 2 | lista | — |
| RN-25 | 3 | lista | — |
| INT-1 | 4 | lista | — |

## Preguntas para Sergio
- **RF-61** · P1 · ¿Sirve que la copia del estado de S1 la haga la app una sola vez (S1)? Leería HubSpot con el adaptador del CRM y escribiría con la función de la migración. La otra opción, exportar un CSV de HubSpot y pegarlo en Supabase, sería trabajo de Sergio, y la decisión D8 la descarta. · **Bloquea:** no · **Se resuelve con:** diseño §1 «Regla de la tanda A» y §9; `src/lib/email/rutas.ts:226`.
- **RF-61** · P2 · ¿Puede quedar congelada en HubSpot `iapro_email_ultima_apertura` (S3)? Si Sergio la quiere al día, hace falta una columna `correo_ultima_apertura` que el diseño §4 no trae. · **Bloquea:** no · **Se resuelve con:** Spec §2.1.1, fila de `iapro_email_ultima_apertura` («solo referencia»).
- **RF-61** · P3 · RN-13 dice «token `<id de HubSpot>.<firma>`», pero con RF-61 S1 firma el uuid del lead (S2). Conviene ajustar ese texto de la Spec al cerrar la tanda. · **Bloquea:** no · **Se resuelve con:** Spec RF-61 («con el modelo de RF-53») y RF-53 («enlaces con token (RN-13)»).
- **RF-61** · P4 · Aviso para quien redacte RN-25 (bloque 3, «frecuencia y copia al CRM»): la copia al CRM ya entra en esta spec. Es texto de RF-61 («cada cambio de estado encola una salida `crm` que las escribe») y una RF no se parte entre bloques, así que RN-25 no la repite. · **Bloquea:** no · **Se resuelve con:** Spec RF-61; nota de los bloques en `00-recepcion.md`.
- **RF-61** · P5 · Las tandas B y C ya tienen número: #152 y #153 (plan §5, «Ya creado (30-dic-2026)»). La recepción las dio por «sin número». · **Bloquea:** no · **Se resuelve con:** `docs/campana-marketing/02-plan-construccion-tandas.md`, líneas 148 y 166.
- **RF-61** · P6 · `docs/brain/spec-mapa.md` (línea 131) marca RF-61 como «retirada», pero la fila de la Spec (línea 204) dice `pendiente`, y esta spec la trata como pendiente. Conviene revisar el generador del mapa: lo más probable es que lea «quedan retiradas» dentro del texto de la fila. · **Bloquea:** no · **Se resuelve con:** Spec §2.7, línea 204.
- **RF-62** · P1 · Un lead `califica` con la casilla de marketing que nunca entró a S1 (llegó hace más de 7 días) no queda en ningún segmento: ¿debe ir a `s3`? · **Bloquea:** no (S3: no se le escribe, igual que hoy) · **Se resuelve con:** Spec §2.7 RN-24 (condición de `s3`).
- **RF-62** · P2 · Una persona en `s3` o `s4` del Diagnóstico que después pide la oferta `escritura` y califica: ¿entra a SE? Hoy RN-19 la deja fuera (S4, C15) · **Bloquea:** no · **Se resuelve con:** Spec §6.6 RN-19 y §2.7 RN-24.
- **RN-24** · P1 · Quien calificó, aceptó marketing, no tiene cita y nunca entró a S1 porque su ventana de 7 días ya cerró (por ejemplo, un lead anterior a S1), ¿queda sin segmento (como hoy, sin correos) o pasa a `s3`? Supuesto: sin segmento (`null`, C3). · **Bloquea:** no · **Se resuelve con:** Spec RN-24 (no lo nombra) y diseño §3 líneas 97-103.
- **RN-24** · P2 · Desde `s3`, ¿solo una cita con fecha futura lleva a `s2`? Supuesto: sí (C11), porque la cita de la reunión anterior sigue `agendada` (nadie escribe `hecha`) y, leída al pie de la letra, devolvería a S2 para siempre a quien ya terminó S2. · **Bloquea:** no · **Se resuelve con:** Spec RN-24 («s2 quien tiene cita agendada o hecha» y «s3 quien terminó S2 sin agendar») y diseño §3 línea 100 («Reagenda → vuelve a S2»).
- **RN-24** · P3 · Quien canceló sin haber recibido ningún correo de S1 y con su ventana de 7 días ya cerrada, ¿«le quedan correos»? Supuesto: no, pasa a `s3` (C13 b), porque RN-09 ya no lo deja entrar. · **Bloquea:** no · **Se resuelve con:** Spec RN-24 («vuelve a s1 si le quedan correos, y si no, a s3») y RN-09.
- **RN-24** · P4 · Un rebote duro con el consentimiento todavía en `true` no cambia de segmento (C14); el diseño §3 línea 116 dice que rebote, baja y queja dejan `consentimiento_marketing = false`, pero eso es RN-27 (tanda C). · **Bloquea:** no · **Se resuelve con:** Spec RN-27 y RN-19.
- **RN-25** · P1 · La recepción nombra el bloque 3 «frecuencia y copia al CRM», pero la salida `crm` que copia las `iapro_email_*` es texto de RF-61 («cada cambio de estado encola una salida `crm` que las escribe»), que es entera del bloque 1; esta spec la deja ahí y la spec INT-1 debería probar que esa copia existe · **Bloquea:** no · **Se resuelve con:** Spec §2.7 RF-61 (línea 204) y la tabla «Bloques de la tanda» de la recepción.
- **RN-25** · P2 · El nombre de la función de la pasada de S1 y su fixture de entrada los fija el bloque 1 (RF-61), que todavía no tiene spec; C2, C3, C5 y C6 se escriben con ese fixture cuando exista · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-61.md` de esta tanda.
- **INT-1** · P1 · ¿Basta con que la migración se aplique antes de mezclar a `main` (§6, paso 1)? Si el código llegara antes, la pasada de segmentos escribiría sin que exista la fila de la importación, y C3 no lo cubre. · **Bloquea:** no · **Se resuelve con:** RO-02 (`docs/brain/migraciones-aplicadas.md`) y diseño §9.1.
- **INT-1** · P2 · La tanda termina RF-61, RF-62, RN-24 y RN-25 y retira RF-34 y RF-35, pero `docs/_md/**` está bajo candado para todo agente. Queda como paso 4 de Sergio, igual que en las tandas D y E. ¿Basta así? · **Bloquea:** no · **Se resuelve con:** `.claude/hooks/candado.mjs:107`; precedente `.fabrica/tareas/142/01-spec-INT-1.md` P3.
