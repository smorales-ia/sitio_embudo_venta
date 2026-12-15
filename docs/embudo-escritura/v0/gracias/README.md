# v0 · gracias (`/escritura/gracias`)

- Chat de v0: https://v0.app/nutricionsaludketo-8075s-projects/chat/oQp1Sokq7cV
- Vista previa: https://pagina-de-agradecimiento-demo-0143539a1cf752c2.v0.build/escritura/gracias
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

- [x] Textos: 7 de 8 literales; «reproducir» quedó como «Reproducir» (mayúscula inicial) en el `aria-label` del botón.
  Sin exclamaciones ni emojis.
- [x] `content/escritura.ts` existe; los componentes no escriben texto propio.
- [x] Sin shadcn, radix, lucide ni Google Fonts (después de la corrección).
- [x] Solo variables CSS del tema en los componentes.
- [x] A 375 px: sin desborde; el botón de reproducir se ve sin desplazarse (el botón «Probar gratis…» queda justo al borde
  inferior de una pantalla de 740 px).
- [x] Un solo `<h1>`; foco visible.
- [x] Sin datos inventados; el video es un bloque de color con botón de reproducir (sin iframe).

## Pendiente u observado (lo resuelve la fábrica al adaptar)

- `components/ui.tsx`: v0 decidió por su cuenta usar `--color-texto` (azul) en vez de `--color-acento-texto` (blanco)
  sobre el naranja del botón de acento, por contraste AA (lo deja comentado). Es una desviación del tema: decidir si se
  mantiene.
- `app/layout.tsx` trae `themeColor: '#0B2447'` como color fijo (metadato).
- `components/escritura/pie.tsx` deja un comentario «se muestra cuando exista el dato» para los enlaces legales.
