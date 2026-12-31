# v0 · landing (`/escritura`)

- Chat de v0: https://v0.app/nutricionsaludketo-8075s-projects/chat/fyjic4a832P
- Vista previa: https://diseno-de-landing-escritura-4b92a072e1df4816.v0.build/escritura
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

- [x] Textos: 61 de 61 del prompt presentes; sin signos de exclamación ni emojis.
- [x] `content/escritura.ts` existe; los componentes no escriben texto propio.
- [x] Sin shadcn, radix, lucide ni Google Fonts (después de la corrección).
- [x] Solo variables CSS del tema en los componentes.
- [x] A 375 px: sin desborde horizontal; el primer botón se ve sin desplazarse.
- [x] Un solo `<h1>`; foco visible; `details/summary` nativo en las FAQ (5).
- [x] Sin testimonios, logos ni cifras inventadas: `PruebaSocial` queda oculta (`pruebaSocial: null`).

## Pendiente u observado (lo resuelve la fábrica al adaptar)

- `app/layout.tsx` trae `themeColor: '#0B2447'` como color fijo (es metadato, no un componente), `generator: 'v0.app'`
  y referencias a íconos de `public/` que no se trajeron.
- v0 agregó dos `aria-label` que no están en el prompt: «Menú principal» y «Enlaces legales y contacto».
