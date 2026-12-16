# ¿Puede la fábrica de este repo construir ya las tandas de la oferta «Escritura en un clic»?

> Revisado el 14-dic-2026 sobre `origin/dev` (fábrica 1.1.10 instalada; el PR #60 la sube a 1.1.12).

## Respuesta corta

**Sí, con dos condiciones previas:** que el PR de la Spec 0.4.0 (paso 0) esté mezclado en `dev`, y que el código de
v0 esté en `docs/embudo-escritura/v0/` antes de la tanda B. Todo lo demás que las tandas necesitan ya existe en el
repo o lo construyen ellas mismas.

## 1. Lo que ya funciona

| Qué | Dónde se ve | Lo usa |
|---|---|---|
| Rutina de la fábrica con el modo Tanda (fase «solo specs» → `revision-responsable` → bloques → integración → auditor → PR a `dev`) | skill `fabrica` §Tanda; `.github/workflows/`; PR #59–#61 | Todas las tandas |
| Gate completo en la nube (typecheck, lint, test, test:hooks, brain:check, spec:check, build) | `.github/workflows/gate.yml` | Todas |
| Supabase como fuente principal con migraciones versionadas (`supabase/migrations/`), `toLeadRow` y `fetch` simulado en tests | Spec §2.5, `src/lib/supabase.ts` | Tanda A |
| Rutas firmadas con HMAC (`X-Iapro-Firma`) y su prueba | `src/lib/firma.ts`, §2.4 | A, C, D, E |
| Workflows de n8n versionados con prueba de copia idéntica | `n8n/workflows/pruebas/*.json`, `src/lib/email/n8n.test.ts` | A, C, E |
| Webhook de Calendly firmado y recordatorios | `src/lib/calendly-webhook.ts`, §2.4 | B |
| Tokens firmados sin datos personales en la URL | `src/lib/email/token.ts` (RN-13) | C, D |
| Envío con Brevo por n8n y eventos de Brevo a la app | §2.6, `src/app/api/email/*` | B, C |
| Flujo por pasos reutilizable (`Funnel`, `QuestionStep`, `CelularStep`, `ScheduleStep`, `DiscardScreen`) | `src/components/funnel/` | B |
| Textos literales con prueba «tal cual el documento» | `src/lib/sitio.test.ts` | B, C, E |
| Reglas de riesgo (privacidad alto, `src/app/api/**` medio) | `factory.config.json` | Revisor de riesgo |
| Instancia propia de n8n en producción (iapro) | `docs/decisiones-celular-recordatorios-email.md` §2 | Última tanda |

## 2. Lo que falta y cómo se resuelve

| Falta | Quién lo resuelve | Cuándo |
|---|---|---|
| La Spec 0.4.0 con §6 en `dev` y su mapa | Este PR (paso 0); Sergio lo mezcla | Antes de la tanda A |
| `factory.config.json` sin ManyChat (plataforma de automatización = n8n + Meta, hosts `graph.facebook.com`) | Este PR | Paso 0 |
| Código de v0 en `docs/embudo-escritura/v0/` | Una sesión local con la sesión de v0 abierta, mientras corre la tanda A | Antes de la tanda B |
| Evento de Calendly, pipeline del CRM, migración aplicada, variables, app de Meta, workflows en n8n, videos | La última tanda, en el PC de Sergio | Después de la tanda E |
| El lado del SaaS del contrato de conversión | Issue en `smorales-ia/SASS` (02 §4, tanda D) | En paralelo con la tanda D |

## 3. Riesgos a tener presentes

- **Tandas largas.** A y B rondan los 5 a 7 bloques cada una (2 sesiones con relevo). Si un bloque se bloquea por
  una decisión de producto, se responde en el issue bajo `## Respuestas`; 01-diseno-construccion.md ya resuelve las
  conocidas.
- **El gate no puede verificar n8n, Meta ni Calendly:** por regla sube el riesgo a `alto`. Las tandas A, C, D y E
  terminan en PR que mezcla Sergio. Es lo esperado.
- **Privacidad** (`content/legal/privacidad.md`, tanda E): riesgo alto siempre; el webhook de Meta no se activa hasta
  que la política esté publicada.
- **HubSpot gratis:** 1 pipeline de negocios y 10 propiedades (van 9). El diseño no crea propiedades; si una tanda
  intenta crear una, queda BLOQUEADA por la skill `plataforma-datos`. Correcto.
- **v0 dibuja con su propio stack:** el prompt base de 04 lo fuerza al stack real del embudo (Next 16, sin librería de
  componentes, tokens propios). La fábrica adapta, nunca copia lo simulado.

## 4. ¿Puede la fábrica hacerlo sin Sergio de punta a punta?

Casi. Lo que Sergio hace, y nada más:

1. Mezclar el PR de la Spec 0.4.0.
2. Crear cada issue de tanda (copiar y pegar de 02 §5, un issue a la vez) y quitar la etiqueta
   `revision-responsable` cuando la fase «solo specs» termine.
3. Mezclar el PR de cada tanda (riesgo alto).
4. Grabar los 3 videos de 06 §1 y dejar abiertas las sesiones de 06 §2.
5. En la última tanda, pegar lo que la sesión le marque en rojo (códigos por SMS, un «Aceptar» de condiciones).

## 5. Veredicto

**Lista.** La fábrica puede construir las tandas A a E sola en la nube apenas se mezcle este PR. El único trabajo
humano no delegable es el de la lista anterior.
