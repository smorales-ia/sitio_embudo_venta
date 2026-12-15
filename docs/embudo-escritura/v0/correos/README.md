# v0 · correos (plantillas HTML de correo)

- Chat de v0: https://v0.app/nutricionsaludketo-8075s-projects/chat/mYGBxPXeSgM
- Vista previa: https://diseno-de-correos-demo-853c6d15833df294.v0.build/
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

- [x] Textos: 13 de 15 literales; los otros 2 están partidos en campos (el aviso al prospecto en `saludo` + `cuerpo`;
  el pie legal en `motivo` + `dejarDeRecibir` + `politicaPrivacidad` + `firma`). Sin exclamaciones ni emojis.
- [x] `content/escritura.ts` existe con las cuatro plantillas y la función `rellenar` para `{nombre}`, `{fecha}`, etc.
- [x] Sin shadcn, radix, lucide ni Google Fonts (después de la corrección).
- [x] Variables CSS del tema en la página de vista; en los correos no se pueden usar, así que
  `components/correos/tema.ts` replica los valores en hexadecimal (lo dice el comentario del archivo).
- [x] A 375 px: sin desborde; las tablas de 600 px se encogen con `max-width: 100%`.
- [x] Un solo `<h1>` en la página de vista; cada plantilla tiene versión HTML y texto plano.
- [x] Sin datos inventados: los ejemplos usan `example.com` y nombres ficticios («Camila Ejemplo»).

## Pendiente u observado (lo resuelve la fábrica al adaptar)

- Los correos se arman como componentes React con tablas y estilos en línea (`components/correos/*.tsx`); la fábrica
  decide si los renderiza a HTML estático para n8n o los pasa a plantillas de Brevo.
- `MarcadorVideo` es un bloque de color en lugar de la miniatura del video (no carga imágenes externas).
- `app/layout.tsx` trae `themeColor: '#0B2447'` como color fijo (metadato).
