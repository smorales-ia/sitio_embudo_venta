---
name: stack-app
description: El stack de la app de este proyecto — Next.js 16 App Router (cacheComponents), React 19, TypeScript, Tailwind 4, zod 4, pnpm; código en src/; landing pública sin sesión y rutas firmadas para Calendly y n8n; qué es pantalla y qué es servidor; valores públicos en src/config/publico.ts; Calendly incrustado; Meta Pixel solo con consentimiento; hosting en Railway con variables y logs propios (sin gestor de secretos ni Sentry); tests con vitest y el gate. La cargan todos los agentes de la fábrica (skill de proyecto de nombre fijo); si choca con la spec de una tarea, gana esta skill.
---

# Stack de la app

Skill de proyecto de nombre fijo. Si choca con la spec de la tarea, **gana esta skill** y lo reportas. Lectura de fondo:
`README.md` (rutas, variables y despliegue), `AGENTS.md` (aviso de Next.js 16) y Spec §1 y §4.

## Base
Next.js **16.4.6** (App Router · Turbopack · `cacheComponents` y `partialPrefetching` en `next.config.ts`) · React
19.3.0 · TypeScript 5 (estricto) · Tailwind CSS 4 (con `@tailwindcss/turbopack`; tokens en `src/styles/tokens.css`) ·
zod 4 · react-markdown + remark-gfm (legales) · ESLint 9 con `eslint-config-next` · **pnpm** 9.15.9 · Node 22 (`.nvmrc`).
Sin librería de componentes: piezas propias en `src/components/funnel/ui.tsx`. Dependencias nuevas solo si la spec lo
dice, con versión exacta. **Next.js 16 cambia APIs**: antes de usar una, lee su guía en `node_modules/next/dist/docs/`
(`AGENTS.md`). Con `cacheComponents` no se exporta `runtime` en un Route Handler.

## Dónde vive cada cosa
| Qué | Dónde |
|---|---|
| Textos de la interfaz | `src/content/landing.ts` (literales, skill `reglas-proyecto`); los de la oferta `escritura` (Spec §6), en `src/content/escritura.ts` |
| Textos de los correos: recordatorios de la cita, secuencia S1 y, desde §6, avisos de la demo y secuencia SE | `src/content/recordatorios.ts` (Spec §2.4.1), `src/content/email-s1.ts` y `src/content/email-escritura.ts` |
| Textos de las respuestas automáticas en redes (Spec RF-59) | `src/content/social.ts` (aún no existe: lo crea la tanda E) |
| Adaptadores de las herramientas externas (Spec §6, RNF-08) | `src/lib/proveedores/` (ya existe, de la tanda A: interfaces, un archivo por herramienta y la batería de contrato) |
| Colores y tipografía | `src/styles/tokens.css` (nunca un color suelto en un componente) |
| Valores públicos: Pixel, enlace de Calendly, video | `src/config/publico.ts` (una `NEXT_PUBLIC_*` con valor tiene prioridad; queda fija al compilar) |
| Datos legales de la empresa | `src/config/empresa.ts` → tokens de `content/legal/*.md` |
| Lógica pura (con su prueba al lado) | `src/lib/` |
| Réplica autónoma del embudo (Spec §7) | `replica/` (runner, decisor, verificador, redactor y kits), **fuera de `src/`**; no importa nada de la app salvo `src/lib/firma.ts` y los catálogos de `src/lib/lead.ts` y `src/lib/ofertas/`. Su vía por fixture sí vive con los tests: `src/lib/replica/` |
| Pasos del embudo | `src/components/funnel/` (orquesta `Funnel.tsx`) |

## Pantalla y servidor
- **Pantalla:** `src/app/**` salvo `src/app/api/**`, `src/components/**`, `src/content/**`, `src/styles/**` y `*.tsx`/`*.css`.
- **Servidor:** `src/app/api/**/route.ts` y `src/lib/` sin `"use client"`. Rutas: `POST /api/lead` (Spec §2.1) y, desde
  la Spec 0.2.0 §2.4, `POST /api/calendly` (webhook de Calendly), `GET /api/recordatorios/pendientes` y
  `POST /api/recordatorios/enviado` (para n8n); §2.6, `POST /api/email/*`; y, desde la Spec 0.4.0 §6,
  `POST /api/salidas/*`, `POST /api/crm/etapas`, `POST /api/publicaciones/*`, `POST /api/conversion` (para el SaaS)
  y `GET|POST /api/social/meta` (webhook de Meta), todas ya construidas. Las pantallas nuevas de §6 son `/escritura`,
  `/escritura/empezar`, `/escritura/gracias` y `/escritura/videos`.
- **Sin sesión de usuario:** la landing es pública y no hay sesión ni middleware. Por eso cada Route Handler valida todo
  con zod, ignora campos desconocidos y nunca devuelve detalles internos. `POST /api/lead` tiene campo trampa. Las rutas
  de §2.4 no son para el navegador: cada una exige su firma HMAC y, sin su secreto, responde 503.
- Secretos solo en el servidor; nada sensible con `NEXT_PUBLIC_`. Son los de la Spec RNF-02: `HUBSPOT_TOKEN` y
  `SUPABASE_SECRET_KEY` (skill `plataforma-datos`); para §2.4, `CALENDLY_WEBHOOK_SECRET`, `N8N_HMAC_SECRET` y
  `CALENDLY_TOKEN` (este último solo sirve para suscribir el webhook una vez), y para §2.6, `BREVO_WEBHOOK_TOKEN` (en la
  app) y `BREVO_API_KEY` (solo en n8n) (skill `plataforma-automatizacion`). Los de §6 están en RNF-07:
  `CONVERSION_HMAC_SECRET`, `META_APP_SECRET`, `META_VERIFY_TOKEN` (app) y `META_PAGE_TOKEN` (solo n8n).
- Valores públicos de §6 en `src/config/publico.ts`: `calendlyUrlEscritura`, `videoComoFuncionaYoutubeId`,
  `videoComoHacerEscrituraYoutubeId` y `saasEscrituraUrl`; vacío = sección oculta o «en configuración».

## Calendly
- Widget oficial incrustado en el paso de agenda, con nombre, email y UTM precargados (`src/lib/calendly.ts`).
- La reserva se detecta por `postMessage` y solo si el origen es `https://calendly.com` o un subdominio
  (`esReservaCalendly`). Sin enlace válido, la agenda muestra el aviso «en configuración» (Spec RF-07).

## Meta Pixel y consentimiento (ley 21.719)
- La elección vive en la cookie propia `iapro_consent` (`src/lib/consent.ts`), expuesta a React con
  `useSyncExternalStore` (`src/components/useConsent.ts`); el banner es `src/components/CookieBanner.tsx` y se reabre
  desde el pie de página.
- `src/components/PixelManager.tsx` carga el script de Meta **solo** con `accepted` y revoca si después se rechaza;
  `trackPixel` no envía nada sin consentimiento, sin ID o sin script. Eventos: `PageView`, `Lead`, `Schedule`.
- Ningún dato personal va al Pixel ni a la URL.

## Hosting, variables y errores
- Railway (sección de abajo): compila con `pnpm build` y arranca con `pnpm start` (`next start` usa `PORT`).
- **Sin gestor de secretos ni Sentry en el MVP**: las variables viven en Railway (los secretos de RNF-02; las
  públicas ya están en `src/config/publico.ts`) y los errores, en sus logs. Una sesión nunca lee `.env*` ni imprime una variable.
- Ambientes: **dev** desde la rama `dev` y **producción** desde `main`. El dominio `*.up.railway.app` es provisorio;
  `iapro.cl` llega con el DNS (Spec TBD-03); `/ig` redirige a `/empezar` con los UTM de la bio.

## Tests y gate
- vitest, tests **co-ubicados** como `src/lib/*.test.ts` (`vitest.config.mts` incluye `src/**/*.test.ts`; la costumbre es `src/lib/`); ambiente
  node; el alias `@` apunta a `src/`. Lógica nueva va en `src/lib/` con su prueba. Sin dependencias de testing nuevas.
- Servicios externos simulados siempre (`fetchImpl`, `sleep` inyectados), nunca red real.
- El gate corre los pasos de `gate.completo` de `factory.config.json`: `pnpm typecheck` (incluye `next typegen`),
  `pnpm lint`, `pnpm test`, `pnpm test:hooks`, `pnpm brain:check`, `pnpm spec:check` y `pnpm build`. El build no
  necesita ninguna variable.

## Qué mira cada agente aquí
- **revisor-ui:** colores desde los tokens, textos desde `src/content/landing.ts`, móvil a 375 px con blancos de toque de
  44 px, foco visible y al título de cada paso.
- **revisor-seguridad:** §Pantalla y servidor; el Pixel o un script de terceros cargado sin consentimiento; un origen
  de `postMessage` sin verificar; una variable secreta con `NEXT_PUBLIC_`.
- **auditor:** `pnpm build` si el diff toca páginas, `next.config.ts` o dependencias.

<!-- plataforma railway · inicio (la pone instalar.mjs desde su ficha; no la edites aquí) -->
## Railway

Sección para la skill `stack-app` de un proyecto que se hospeda en Railway. Lo propio del proyecto (servicios, sus
dominios, qué rama despliega cada ambiente) va en la config y en la skill del proyecto.

### Ambientes
- Un ambiente de Railway por rama protegida: integración → dev, qa → qa, producción → prd (DF-004). Cada uno
  despliega solo desde su rama, con la integración de GitHub; una sesión nunca despliega a mano.
- Las variables de cada ambiente llegan desde el gestor de secretos (integración o token de servicio de su config),
  no escritas a mano en el panel.
- `RAILWAY_GIT_COMMIT_SHA` dice qué commit corre: sirve para el chequeo de salud y para la versión de los errores.
- Los dominios `*.up.railway.app` son provisorios; producción usa un dominio propio verificado.

### Build y arranque
- La configuración del despliegue (`railway.json` o `railway.toml`, y `nixpacks.toml` si existe; en este repo no hay ninguno todavía) vive en el repo y es
  riesgo alto: cambia lo que corre en producción.
- Un chequeo de salud (`/api/health` o el que el proyecto defina) sin sesión, sin datos y con respuesta fija.
- Las dependencias se instalan con el lockfile congelado; el build no lee secretos que no necesita.

### Qué mira cada agente
- **revisor-seguridad:** un secreto escrito en la configuración del despliegue; un servicio expuesto sin necesidad.
- **revisor-riesgo:** cualquier archivo de configuración del despliegue es `alto`.
<!-- plataforma railway · fin -->
