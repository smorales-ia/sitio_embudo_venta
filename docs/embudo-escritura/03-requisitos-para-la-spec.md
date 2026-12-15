# Requisitos de la oferta «Escritura en un clic» · cómo quedaron en la Spec 0.4.0

> La fábrica solo construye lo que está en la Spec y en su mapa. Este archivo es la **guía de lectura**: qué RF de
> Sergio (RF1–RF11 de la orden) se convirtió en qué ID de la Spec, y en qué sección vive. El texto normativo está en
> `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` §6 (más RF-60 en §3, RNF-07 y RNF-08 en §4 y TBD-18 a TBD-21 en
> §5); se lee por el mapa `docs/brain/spec-mapa.md`. Si este archivo y la Spec difieren, manda la Spec.

## 1. Mapa RF de Sergio → IDs de la Spec

| RF de Sergio | Qué pidió | IDs de la Spec | Sección |
|---|---|---|---|
| RF1 | Video de publicidad con un CTA al enlace de la red social | RF-57 | §6.9 |
| RF2 | Cargar el video en IG, FB y LinkedIn | RF-58, TBD-18 | §6.9, §5 |
| RF3 | El enlace abre la landing de venta | RF-45, RF-46, RN-17 | §6.4 |
| RF4 | La landing agenda; la reunión dispara avisos al prospecto y a Sergio | RF-47, RF-48, RF-49 | §6.4 |
| RF5 | La landing crea el lead en la BD y el CRM se actualiza desde la BD | RF-42, RF-44 | §6.3 |
| RF6 | El CRM registra el seguimiento | RF-51, RF-52, RN-18 | §6.5 |
| RF7 | La BD dispara la secuencia de email marketing | RF-53, RN-19, RN-20 | §6.6 |
| RF8 | La BD es el cerebro; lo demás se puede cambiar | RF-42, RF-43, RF-44, RN-15, RN-16, RNF-08 | §6.3, §4 |
| RF9 | Comentario o mensaje → respuesta automática | RF-59, RN-23, RF-60 | §6.9, §3 |
| RF10 | Página en iapro.cl con los dos videos de YouTube embebidos | RF-56, RN-22, TBD-19 | §6.8, §5 |
| RF11 | Pago, contratación y bienvenida en línea sin humano, genérico | RF-54, RF-55, RN-21 | §6.7 |
| — | Medición | RF-50 | §6.4 |
| — | Secretos nuevos | RNF-07 | §4 |

## 2. Estructura de la sección §6 de la Spec

| § | Título | IDs |
|---|---|---|
| §6 | Embudo de venta · Escritura en un clic (oferta `escritura`) | — |
| §6.1 | Decisiones de partida y orden del embudo | — (tabla del recorrido) |
| §6.2 | Rutas de la oferta | — |
| §6.3 | Cerebro: Supabase, adaptadores y cola de salida | RF-42, RF-43, RF-44 · RN-15, RN-16 |
| §6.4 | Landing de venta, flujo por pasos, demo y avisos | RF-45 a RF-50 · RN-17 |
| §6.5 | CRM: seguimiento del negocio | RF-51, RF-52 · RN-18 |
| §6.6 | Secuencia de correo de la oferta (SE) | RF-53 · RN-19, RN-20 |
| §6.7 | Contratación, pago y bienvenida en línea: contrato embudo → SaaS | RF-54, RF-55 · RN-21 |
| §6.8 | Página de videos | RF-56 · RN-22 |
| §6.9 | Contenido y redes: video, publicación y respuesta automática | RF-57, RF-58, RF-59 · RN-23 |
| §6.10 | Textos de la oferta | — |

Fuera de §6: **RF-60** (privacidad: Meta como proveedor de comentarios y mensajes) en §3; **RNF-07** (secretos
nuevos) y **RNF-08** (contrato de adaptadores) en §4; **TBD-05** y **TBD-14** cerrados, **TBD-18** a **TBD-21** nuevos
en §5.

## 3. Lo que la fábrica debe tener presente al leer §6

- **Nada existente cambia de comportamiento.** La oferta `diagnostico` (`/empezar`, RF-01 a RF-41) sigue igual: todo
  campo nuevo es opcional y toda ruta nueva es nueva. La llamada directa a HubSpot (RF-15) se mantiene; la cola de
  salida la complementa.
- **Estado inicial de todos los IDs nuevos: `pendiente`.** Cada tanda cambia su fila a `construido` y regenera el
  mapa.
- **Textos literales** en `docs/embudo-escritura/01-diseno-construccion.md` §12 → `src/content/escritura.ts`,
  `email-escritura.ts`, `social.ts`. La prueba «cada texto de src/content/… está tal cual en el documento» se replica
  del patrón de `src/lib/sitio.test.ts`.
- **Decisiones ya tomadas** (no se preguntan): HubSpot sin `iapro_oferta`; n8n + Meta en vez de ManyChat; dos
  botones de decisión; precio «desde $49.900 + IVA»; LinkedIn asistido hasta TBD-18.
- **Lo que solo el responsable crea** (evento de Calendly, pipeline, app de Meta, variables, videos) se deja como
  paso suyo con su botón exacto, para la última tanda. Hasta entonces, valor vacío = sección oculta o «en
  configuración».
- **Lado del SaaS** (RF-55, punto 3 de 01 §9) **no** se construye en este repo: va como issue en `smorales-ia/SASS`
  (02 §4, tanda D).
