# CLAUDE.md · Embudo iapro

> Reglas que aplican **siempre**, en cada sesión y en cada subagente. Qué leer antes de tocar cada cosa está en
> **`docs/brain/INDICE.md`**; lo propio del producto, en las 4 skills de proyecto (`reglas-proyecto`,
> `plataforma-datos`, `plataforma-automatizacion` y `stack-app`).

## Contexto

Embudo de captación del Diagnóstico gratuito de iapro (consultora chilena de automatización con IA). La landing
`/empezar` recibe tráfico orgánico de Instagram y Facebook, guarda el lead primero en Supabase y después en HubSpot
(portal 52065410) y agenda en Calendly. Desde la Spec 0.4.0 (§6, pendiente de construir) la misma app vende también
el SaaS jurídico «Escritura en un clic» con la oferta `escritura` (landing `/escritura`): Supabase es el cerebro del
embudo y las demás herramientas son reemplazables (`docs/embudo-escritura/`). Producción en Railway (`main`),
integración en `dev`, construida por la fábrica (`smorales-ia/fabrica`; la versión instalada está en `.fabrica/VERSION`).

- Next.js 16 (App Router, `cacheComponents`), React 19, TypeScript estricto, Tailwind 4, zod 4, vitest, pnpm 9 y Node 22.
- Sin autenticación. Supabase es la fuente principal de leads y HubSpot su copia de trabajo del CRM (Spec §2.5,
  skill `plataforma-datos`). Los valores públicos viven en `src/config/publico.ts`; los secretos, solo en las
  variables de Railway.

**Idioma:** todo lo que se le dice a Sergio (dueño del producto, no técnico) va en español de Chile simple, con tuteo y
sin excepción: también los avisos cortos, los resúmenes, las preguntas y los botones.
**Horas:** toda hora que se le dé a Sergio va en hora de Chile (`America/Santiago`), nunca en UTC.

## Cómo trabajar

1. **Al empezar:** `docs/brain/INDICE.md` → la fila de lo que vas a tocar. Antes de proponer un comando de terminal,
   lee `docs/brain/reglas/comandos.md`.
2. **La Spec** (`docs/_md/Embudo_iapro_Especificacion_v*.md`, única y normativa) se lee por el mapa, nunca entera:
   skill `leer-spec`. Un requisito «pendiente» no se construye sin su issue.
3. **Una RF por tarea**, salvo requisitos acoplados que la spec de la tarea justifique.
4. Rama propia y PR a `dev`; nunca un push directo ni forzado a `dev` o `main`. El merge lo hace Sergio o el
   auto-merge con el gate en verde; una sesión solo mergea con la autorización explícita de Sergio en el chat.
5. El gate (`.github/workflows/gate.yml`) corre en la nube. En el PC de Sergio (Windows), `test:hooks` es lento y
   falla por el fin de línea CRLF: no lo uses como prueba.
6. **En la nube nadie responde preguntas:** aplica lo que diga la Spec; si una decisión de producto no está cubierta,
   la tarea queda BLOQUEADA con la pregunta y la causa.
7. **Sergio no está frente a ninguna pantalla** (ni PC ni celular): se le consulta solo lo estrictamente necesario (un
   secreto que falta, dinero, lo destructivo fuera del repo, el merge a `main`, una decisión de producto) y nunca de a
   una ni a mitad de camino: lo bloqueado queda BLOQUEADO con su PR borrador, lo demás se termina y las preguntas van
   juntas en el informe final. Un requisito ambiguo se construye con el supuesto escrito en la spec; él corrige en la
   revisión. Vale también en una sesión manual del PC (regla de la fábrica «interacción nula», desde la versión 1.1.11).
8. **Bitácora:** `docs/aprendizajes.md` es la historia de lo aprendido (nunca fuente de un dato actual); solo se
   agrega al final y la escribe el bibliotecario.

## Innegociables

1. **Ley 21.719:** sin aceptar la política de privacidad no se guarda nada; el email marketing solo con la casilla de
   marketing marcada; el celular nunca entra a campañas; un proveedor nuevo de datos se agrega a
   `content/legal/privacidad.md` antes de usarlo.
2. **Secretos** (los de la Spec RNF-02: `HUBSPOT_TOKEN`, `SUPABASE_SECRET_KEY`, `CALENDLY_TOKEN`,
   `CALENDLY_WEBHOOK_SECRET`, `N8N_HMAC_SECRET`, `BREVO_WEBHOOK_TOKEN` y, solo en n8n, `BREVO_API_KEY`) solo en el
   servidor y en Railway: nunca en el repo, en el cliente, en los tests ni en los logs. Nunca con prefijo `NEXT_PUBLIC_`.
3. **Las pruebas nunca llaman servicios reales** (Supabase, HubSpot, Calendly, Meta, n8n): `fetch` simulado. No hay
   portal de pruebas de HubSpot.
4. **Los textos de la interfaz son literales** de los documentos de decisiones y viven en `src/content/`: un
   componente nunca escribe un texto propio.
5. **n8n nunca decide:** solo transporta. La app decide qué toca y guarda el estado en Supabase (y en HubSpot como
   copia; ficha n8n de la fábrica). Los comentarios y mensajes se responden con n8n + API de Meta: ManyChat no se usa.
6. El Meta Pixel se carga solo con el consentimiento de cookies de medición.

<!-- fabrica · metodologia · inicio (la pone instalar.mjs; se cambia en .fabrica/metodologia.md por PR a la fábrica, no aquí) -->
## Metodología de trabajo del responsable (fábrica · DF-111 · DF-112)
@.fabrica/metodologia.md
<!-- fabrica · metodologia · fin -->
