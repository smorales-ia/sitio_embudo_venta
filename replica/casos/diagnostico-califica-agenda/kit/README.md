# Caso `diagnostico-califica-agenda`

El camino feliz de la oferta `diagnostico`: dueño de una empresa de 11 a 50 personas, documentos, este mes; acepta las
cookies, no marca la casilla de marketing, deja su celular y llega a la agenda (diseño de la réplica §7.3). Es el caso
vigente inicial (`replica/casos/vigente.json`, diseño D8).

- `recorrido.json`: lo que hace la persona (Spec RF-82). El email no va aquí: lo arma la corrida con la marca de
  `replica/ambientes.json` (RN-30). El celular es inventado y solo sirve para pasar la pantalla del celular (RF-24).
- `ficha.json`: lo que debe verse y quedar guardado. Cada texto cita su clave de `src/content` (RN-34), cada dato de
  `supabase` su columna de `supabase/migrations/` y cada campo de `hubspot` su propiedad de Spec §2.1.1. `null` quiere
  decir «la columna queda sin valor» y no es lo mismo que `""`.

## Pistas
- Tras la etapa `contacto`, la fila de `leads` queda en `paso_embudo = contacto` y `calificacion = pendiente`, y el
  espejo trae `lifecyclestage = lead` una sola vez (Spec RF-76, RN-04).
- Quien califica deja su celular antes de ver la agenda (Spec RF-24); tras las preguntas la fila queda en
  `paso_embudo = agenda` con `calificacion = califica` (Spec RF-77, `src/lib/calificacion.ts`).
- Con las cookies aceptadas se intentan `PageView`, `Lead` y `Schedule` (Spec RF-18, RF-19).
- A 23 horas de la cita, reservada hace 4, toca el recordatorio de 24 h; a 30 minutos, el de 1 h (Spec RF-79).
- Sin la casilla de marketing el segmento queda en `ninguna` y el lead no aparece en la cola de correos (Spec RF-62,
  RF-80).

## Diferencias esperadas
Lista cerrada (Spec RN-35): nada se le agrega durante una réplica; solo la cambia Sergio, con la decisión registrada.

| Diferencia | Por qué es esperada |
|---|---|
| `guardadoEnHubSpot: false` en la respuesta de `POST /api/lead` (202), y el contacto llega al espejo, no al CRM | En `dev` no hay `HUBSPOT_TOKEN`: el contacto llega al espejo por la cola `crm` (RF-44) |
| `privacidad_aceptada_en`, `fecha_consentimiento`, `creado_en` y `hubspot_intento_en` cambian en cada corrida | Son horas del servidor |
| El `iframe` de Calendly muestra la agenda real | Es el enlace público; la réplica solo lo mira y nunca reserva |
| Los eventos del Pixel aparecen como «intentados» y no como enviados | La red los bloquea a propósito |
| `/gracias` no muestra video ni logos | TBD-08 y TBD-09 |
| La etapa de correos se omite | La Spec §2.7 todavía no está en `dev` (diseño D10) |
