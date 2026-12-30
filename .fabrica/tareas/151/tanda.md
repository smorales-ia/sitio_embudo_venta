# Tanda #151 · Tanda: campaña de correo A · un solo motor (S1 a Supabase y el segmento)

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 1/4 «un solo motor de S1 (migración y copia)»
- **Bloques:** 4 · listos 0 · parciales 0 · bloqueados 0 · por hacer 4

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | un solo motor de S1 (migración y copia) | RF-61 | sí | construccion | — | 3 | — |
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
- **RF-61** · P1 en C3, C5, C6 y S1;
- **RF-61** · P2 en C1 a C3, C5, C17, C19, C21 (e) y S3;
- **RF-61** · P3 en C13 y S2;
- **RF-61** · P4 en §3 SÍ «Copia al CRM»;
- **RF-61** · P5 en §3 NO;
- **RF-61** · P6 en §2.
- **RF-62** · P1 · Una persona de `s3` o `s4` cuyo lead se creó hace más de 7 días pide `escritura` y califica. Con S3 no entra a SE, porque la ventana de RF-53 se mide desde `creado_en`. ¿Debe medirse desde que pidió `escritura`? · **Bloquea:** no (S3: se aplica RF-53 tal cual; la Respuesta RF-62 · P2 solo exceptúa RN-19) · **Se resuelve con:** Spec §6.6 RF-53 y el texto de RN-24 que la sesión local escriba al cerrar la tanda.
- **RN-24** · P1 · Una persona de `s3` o `s4` que pide la oferta `escritura` y no califica allí, o que no alcanza a entrar a SE en su ventana, queda con `oferta = escritura` y conserva `s3` o `s4` (C2 c). Lo mismo quien volvió de SE a `s3` (C17). ¿Debe seguir recibiendo S3 o el boletín cuando exista #153? Supuesto: sí, porque su segmento no cambia. · **Bloquea:** no · **Se resuelve con:** Spec RN-24, RF-65 y RF-66; #153.
- **RN-24** · P2 · Quien llegó a `s3` después de S2 tiene una cita del Diagnóstico que quedó `agendada` (nadie escribe `hecha`), y RF-53 no deja entrar a SE a quien tiene una cita `agendada` o `hecha`. Así, esa persona no entra a SE aunque pida la oferta. Supuesto: la regla de citas de RF-53 queda igual (`01-spec-RF-62.md` §3: «todas las demás condiciones de RF-53 siguen iguales»). · **Bloquea:** no · **Se resuelve con:** Spec RF-53 y Respuesta RF-62 · P2.
- **RN-24** · La pregunta de la versión anterior sobre desde cuándo contar la ventana de 7 días de SE para quien viene de `s3` o `s4` es la misma que `01-spec-RF-62.md` P1, con su supuesto (desde `leads.creado_en`). No se repite aquí.
