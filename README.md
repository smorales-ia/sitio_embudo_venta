# Embudo de venta de iapro (Peldaño 1)

App Next.js del embudo de captación del **Diagnóstico de automatización con IA** de iapro: formulario por pasos en `/empezar`, descarte en el navegador, agenda con Calendly, lead en HubSpot y página `/gracias`. Las decisiones y los textos vienen de [docs/decisiones-equipo.md](docs/decisiones-equipo.md).

## Qué hace

| Ruta | Función |
|---|---|
| `/` | Redirige a `/empezar` (conserva los UTM) |
| `/empezar` | Contacto → 4 preguntas → agenda, o pantallas "no es para ti" / "todavía no es el momento" |
| `POST /api/lead` | Upsert del contacto en HubSpot por email (3 llamadas: contacto, preguntas, agendado). Si HubSpot falla o no hay token, el lead queda en los logs y responde 202 |
| `/gracias` | Próximos pasos, video (si hay ID) y logos (si hay) |
| `/legal/privacidad`, `/legal/cookies` | Renderizan `content/legal/*.md` con los datos de `src/config/empresa.ts` |

Dónde se edita cada cosa:

- Textos: `src/content/landing.ts`
- Colores y tipografía: `src/styles/tokens.css`
- Datos legales de la empresa: `src/config/empresa.ts`
- Reglas de descarte: `src/lib/calificacion.ts`
- Mapeo a propiedades de HubSpot: `src/lib/hubspot.ts`

## Correrlo en local

Requisitos: Node 22 y pnpm 9.

```bash
pnpm install
cp .env.example .env.local   # opcional: sin variables la app funciona igual
pnpm dev                     # http://localhost:3000
```

Comandos de calidad (el gate de la fábrica, `.github/workflows/gate.yml`, los corre en cada PR a `dev` y `main` junto con `pnpm test:hooks`, `pnpm brain:check` y `pnpm spec:check`; ver `docs/brain/INDICE.md`):

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Variables de entorno

| Variable | Para qué | Si falta |
|---|---|---|
| `HUBSPOT_TOKEN` | Token de app privada de HubSpot (contactos: lectura y escritura). Único secreto | El lead queda solo en los logs |
| `NEXT_PUBLIC_CALENDLY_URL` | Enlace del evento de Calendly | El paso de agenda muestra "La agenda está en configuración" |
| `NEXT_PUBLIC_META_PIXEL_ID` | ID del Meta Pixel. Solo se carga si la persona acepta cookies | No se envía nada a Meta |
| `NEXT_PUBLIC_VIDEO_GRACIAS_YOUTUBE_ID` | ID del video de YouTube para `/gracias` | No aparece la sección del video |
| `PORT` | Puerto del servidor (Railway lo define solo) | 3000 |

Las variables `NEXT_PUBLIC_*` quedan fijadas al compilar: si las cambias, vuelve a desplegar.

## Despliegue en Railway

1. Crea un proyecto en Railway desde este repositorio de GitHub.
2. En **Variables** del servicio, agrega las variables de la tabla de arriba (basta con `HUBSPOT_TOKEN`: los valores públicos ya están en `src/config/publico.ts`).
3. Railway detecta pnpm y Next.js: compila con `pnpm build` y arranca con `pnpm start` (`next start`, que usa la variable `PORT`).
4. En **Settings → Networking**, genera el dominio público. Más adelante se apunta `go.iapro.cl` a este servicio.

Si HubSpot falla, busca en los logs de Railway los eventos `lead_sin_hubspot` o `lead_hubspot_fallido`: cada línea trae el payload completo en JSON para cargarlo a mano.
