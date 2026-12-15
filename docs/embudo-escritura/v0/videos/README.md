# v0 · videos (`/escritura/videos`)

- Chat de v0: https://v0.app/nutricionsaludketo-8075s-projects/chat/h0SAaAxZHTL
- Vista previa: https://videos-de-escritura-en-un-clic-de281616b9de1706.v0.build/escritura/videos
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

- [x] Textos: 12 de 12 del prompt presentes; sin exclamaciones ni emojis.
- [x] `content/escritura.ts` existe; los componentes no escriben texto propio.
- [x] Sin shadcn, radix, lucide ni Google Fonts (después de la corrección).
- [x] Solo variables CSS del tema en los componentes (expuestas con `@theme inline` como `bg-primario`, `text-texto`…).
- [x] A 375 px: sin desborde; el botón de reproducir del primer video se ve sin desplazarse.
- [x] Un solo `<h1>`; foco visible.
- [x] Sin datos inventados; las tarjetas muestran un bloque de color y, al apretar, el texto «Aquí se carga el video»
  (sin iframe de YouTube: lo conecta la fábrica con los IDs de `publico.ts`).

## Pendiente u observado (lo resuelve la fábrica al adaptar)

- v0 avisó que el blanco sobre el naranja `--color-acento` no cumple contraste AA en texto chico (botón «Probar gratis
  14 días» y el ícono de reproducir); no cambió los colores porque el tema es obligatorio. Misma observación que en
  `gracias`, donde v0 sí cambió el color del texto.
- `app/layout.tsx` trae `themeColor: '#ffffff'` como color fijo (metadato).
- `components/escritura/pie.tsx` deja un comentario «se muestra cuando exista el dato» para los enlaces legales.
