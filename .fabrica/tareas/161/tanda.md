# Tanda #161 · Tanda: réplica A · la app lista para la réplica y el espejo del CRM

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 5 · listos 0 · parciales 0 · bloqueados 0 · por hacer 5
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | espejo del CRM: migración, función y adaptador | RF-93 | sí | spec | — | 0 | — |
| 2 | commit en GET /api/salud | RF-92 | no | spec | — | 0 | — |
| 3 | configuración en GET /api/salud | RF-94 | no | spec | — | 0 | — |
| 4 | suscripción de Calendly al arrancar | RF-95 | no | spec | — | 0 | — |
| 5 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-93 | 1 | lista | — |
| RF-92 | 2 | lista | — |
| RF-94 | 3 | lista | — |
| RF-95 | 4 | lista | — |
| INT-1 | 5 | lista | — |

## Preguntas para Sergio
- **RF-93** · P1 · ¿Las tablas de la réplica quedan fuera de `supabase/migrations/`, para que nunca se apliquen en producción y RO-02 no frene el paso de `dev` a `main`? · **Bloquea:** no · **Se resuelve con:** issue #161 (notas), `04-sesiones-y-ultima-tanda.md` §2, paso 3, y RO-02 (S1).
- **RF-93** · P2 · Las escrituras directas a HubSpot que no pasan por el adaptador (`processLead` de RF-15, el webhook de Calendly, los recordatorios y las rutas de correo) no llegan al espejo. En `dev`, sin `HUBSPOT_TOKEN`, el contacto llega al espejo solo por la cola de salida (`leads_crm_alta` → `POST /api/salidas/pendientes`). Esa pasada no corre sola en `dev` porque no hay n8n de pruebas (D14): la llama el runner (RF-80). El diseño §9.4 da por hecho que `guardadoEnHubSpot: true` apunta al espejo, y no es así. · **Bloquea:** no (RF-93 solo pide el adaptador) · **Se resuelve con:** Spec RF-15 y RF-93; decidirlo cuando se construya la relectura del espejo (RF-70, RF-76, RF-78).
- **RF-93** · P3 · `CRM_ESPEJO_URL` no figura en la skill `plataforma-datos` ni en el README. La skill vive en `.claude/` (candado), así que la actualiza Sergio · **Bloquea:** no · **Se resuelve con:** recepción, duda 6.
- **RF-94** · P1 · Sin `HUBSPOT_TOKEN`, ¿`crm_propiedades` dice `sin_token` (supuesto S2) o `no_verificable`? · **Bloquea:** no · **Se resuelve con:** Spec RF-94, criterio «sin token dice sin_token»; el verificador igual ve `hubspot_token: false`.
- **RF-94** · P2 · ¿Un `no_verificable` se guarda un día como los demás resultados (supuesto S5) o se vuelve a leer antes? · **Bloquea:** no · **Se resuelve con:** Spec RF-94 («con caché de un día», sin excepción).
- **RF-95** · P1 · Cuando el dominio cambie (hoy Railway, mañana `iapro.cl`), la app creará una suscripción nueva y la vieja seguirá viva, porque nunca borra: ¿la borra Sergio a mano en Calendly ese día, o se quiere que la app lo haga? · **Bloquea:** no · **Se resuelve con:** decisión de Sergio; diseño §14 L-14 («nunca borra»), Spec TBD-03 (dominio).
- **RF-95** · P2 · Una suscripción hacia la misma dirección pero desactivada en Calendly (`state: disabled`) cuenta como existente (S4) y la app no crea otra: ¿basta con que RF-94 y la verificación diaria lo muestren? · **Bloquea:** no · **Se resuelve con:** RF-94 (`calendly_webhook`), RF-90.
- **RF-95** · P3 · Si algún día `dev` recibe `CALENDLY_TOKEN` (la cuenta real de Calendly), la app de `dev` suscribiría su propio dominio y recibiría las reservas reales · **Bloquea:** no · **Se resuelve con:** diseño §4.3 y RN-28; hoy `dev` no tiene el token (S8).
- **INT-1** · P1 · Si `GET /api/salud` se lee justo después de un despliegue y antes de que el arranque termine de crear la suscripción, la salud guarda `no_suscrito` un día entero (caché de RF-94) aunque la suscripción ya exista: ¿basta con que el verificador diario lo repita al día siguiente, o el arranque debe refrescar ese campo? · **Bloquea:** no · **Se resuelve con:** Spec RF-94 («con caché de un día», sin excepción) y RF-90; hoy nada llama a la salud tras cada despliegue (el flujo `supabase-despierto` la llama a las 8:00), así que el caso es raro.
