# v0 · flujo (`/escritura/empezar`)

- Chat de v0: https://v0.app/nutricionsaludketo-8075s-projects/chat/owjZNUqqnqc
- Vista previa: https://diseno-pantallas-de-demo-chile-10ff04ce5fb48f20.v0.build/escritura/empezar
- Traído al repo: 15-12-2026 12:22 (hora de Chile)

## Qué es esto

Código generado por v0 (Vercel) con los prompts de `docs/embudo-escritura/04-prompts-v0.md` (prompt base §1 + el de
esta pantalla), pegados tal cual. Es **fuente visual** para la fábrica: no se compila ni se prueba con el gate
(`docs/embudo-escritura/02-plan-construccion-tandas.md` §7). Nada de esta carpeta se importa desde `src/`.

## Archivos omitidos a propósito

`public/*` (íconos y placeholders de la plantilla de v0), `pnpm-lock.yaml`, `tsconfig.tsbuildinfo` y `next-env.d.ts`.
`package.json`, `tsconfig.json`, `next.config.mjs`, `postcss.config.mjs`, `pnpm-workspace.yaml` y `.gitignore` son
los de la plantilla de v0 (iguales en las cinco carpetas).

## Rondas de corrección en v0

1 de 2 posibles: quitar del `package.json` las dependencias que el código no usaba (shadcn, lucide-react, @base-ui/react,
class-variance-authority, clsx, tailwind-merge, tw-animate-css, @vercel/analytics) y borrar `components.json` y
`lib/utils.ts`. Sin cambios de textos ni de componentes.

## Checklist §8 (revisado en la vista previa, escritorio 1280 px y 375 px)

- [x] Textos: 46 de 48 literales; los otros 2 se arman con partes (`Paso {n} de 7` = prefijo + separador + total;
  «Acepto la política de privacidad» = texto + enlace). Sin exclamaciones ni emojis.
- [x] `content/escritura.ts` existe; los componentes no escriben texto propio.
- [x] Sin shadcn, radix, lucide ni Google Fonts (después de la corrección).
- [x] Solo variables CSS del tema en los componentes.
- [x] A 375 px: sin desborde en el paso 1, en una pregunta y en un descarte; el botón «Continuar» se ve sin desplazarse.
- [x] Un solo `<h1>`; foco visible (el foco pasa al título de cada paso).
- [x] Sin datos inventados; la agenda es un marcador «Aquí va el calendario» de 600 px.

## Pendiente u observado (lo resuelve la fábrica al adaptar)

- `app/layout.tsx` trae `themeColor: '#0B2447'` como color fijo (metadato).
- El flujo es solo presentación: sin zod, sin `/api/lead`, sin Calendly (como pide §7). El estado vive en `useState`
  dentro de `app/escritura/empezar/page.tsx`; la fábrica lo cambia por el `Funnel` parametrizado por oferta.
