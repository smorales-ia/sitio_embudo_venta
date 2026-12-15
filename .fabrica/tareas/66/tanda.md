# Tanda #66 · Tanda: escritura A · cerebro: Supabase, adaptadores y cola de salida

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 4 · listos 0 · parciales 0 · bloqueados 0 · por hacer 4
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | migración y campo oferta | RF-42, RF-50 | sí | spec | — | 0 | — |
| 2 | adaptadores, batería de contrato y HubSpot con negocios | RF-43 | no | spec | — | 0 | — |
| 3 | cola de salida, rutas firmadas y workflow embudo-salidas | RF-44, RN-15, RN-16 | no | spec | — | 0 | — |
| 4 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-42 | 1 | lista | — |
| RF-50 | 1 | lista | — |
| RF-43 | 2 | lista | — |
| RF-44 | 3 | lista | — |
| RN-15 | 3 | lista | — |
| RN-16 | 3 | lista | — |
| INT-1 | 4 | lista | — |

## Preguntas para Sergio
- **RF-42** · P1 · Una persona que ya dejó su correo en `/empezar` y después entra a `/escritura/empezar` con el mismo correo queda en una sola fila de `leads` (upsert por email, RF-31): `oferta` pasa a `escritura` y `rol`/`plazo` se reescriben con los de la oferta. ¿Basta así o la misma persona debe poder estar en las dos ofertas a la vez? · **Bloquea:** no (se construye con una fila por email, como hoy) · **Se resuelve con:** Spec §2.5 RF-31 y una línea nueva en §6.3 si Sergio quiere las dos.
- **RF-42** · P2 · RN-23 (Spec §6.9) dice que de cada interacción se guarda también «el enlace», pero la tabla `interacciones` del diseño §4.2 no trae `enlace`. Este RF sigue el diseño §4.2 (lo que cita RF-42); la tanda E puede sumar la columna con su propia migración · **Bloquea:** no · **Se resuelve con:** RN-23 y diseño §4.2.
- **RF-43** · P1 · ¿Se agregan a la propiedad «Embudo iapro: rol» de HubSpot las opciones de rol de escritura (titular, abogado, procurador, otro), o el rol de esa oferta queda solo en Supabase? · **Bloquea:** no · **Se resuelve con:** Spec §6.1 y §2.1.1; skill `plataforma-datos` (una opción nueva se crea antes en HubSpot con el OK de Sergio). Mientras, S3.
- **RF-43** · P2 · ¿Qué nombre lleva cada negocio en el pipeline «Escritura en un clic» (el estudio, la persona)? · **Bloquea:** no · **Se resuelve con:** Spec RF-51 (tanda C). Mientras, S5.
- **RF-43** · P3 · Correo y redes: las interfaces piden `enviar` y `responderComentario` en la app, pero `BREVO_API_KEY` y `META_PAGE_TOKEN` viven solo en n8n (Spec RNF-02, RNF-07 y RF-44). ¿Los adaptadores de Brevo y Meta de la app solo arman la salida para la cola? · **Bloquea:** no (esta RF solo define las interfaces) · **Se resuelve con:** Spec RF-43, RNF-07 y RNF-08 antes de las tandas C y E.
- **RF-43** · P4 · Si se cancela la demo (`demo_agendada` → `calificado`, RF-47), ¿el negocio se mueve a alguna etapa? Hoy `calificado` no tiene etapa y el adaptador rechaza (C13) · **Bloquea:** no · **Se resuelve con:** Spec RF-51 y RN-18 (tanda C).
- **RF-44** · P1 · ¿Las salidas al CRM las manda la app con su `HUBSPOT_TOKEN` (supuesto S1: el token no sale de Railway) o n8n con una copia del token de HubSpot (como dice la letra de RF-44, lo que obliga a cambiar RNF-02 y el `CLAUDE.md`)? · **Bloquea:** no · **Se resuelve con:** Spec RNF-02 y `CLAUDE.md` Innegociable 2 (mandan hoy); si Sergio elige n8n, es un cambio de Spec antes de la última tanda.
- **RF-44** · P2 · Las salidas `crm` de tipo `negocio` que encole la tanda B (RF-47) antes de la C esperan `pendiente` hasta que la tanda C (RF-51) las ejecute; esta pasada no las toca. · **Bloquea:** no · **Se resuelve con:** Spec RF-51 (dueña del tipo `negocio`) y el orden de tandas del plan.
- **RN-15** · P1 · RN-15 dice «cambiar uno toca solo su adaptador y su variable», pero RF-44 deja las credenciales de Brevo y de Meta solo en n8n (`BREVO_API_KEY`, `META_PAGE_TOKEN`) y el workflow `embudo-salidas` llama a esas API: cambiar de herramienta de correo tocaría también el workflow. Esta spec lee RN-15 como «en la app» y no vigila hosts dentro de `n8n/` · **Bloquea:** no · **Se resuelve con:** Spec RF-44 (nombra explícitamente las credenciales en n8n y manda sobre la lectura amplia de RN-15); si Sergio quiere lo contrario, es un cambio de Spec.
- **INT-1** · P1 · Heredada de `01-spec-RF-44.md` P1: ¿las salidas al CRM las manda la app con su `HUBSPOT_TOKEN` o n8n? · **Bloquea:** no (se sigue S7: hoy mandan Spec RNF-02 y `CLAUDE.md` Innegociable 2) · **Se resuelve con:** Spec RF-44 y RNF-02.
