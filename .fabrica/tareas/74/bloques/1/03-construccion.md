# Construcción · tarea 74 · bloque 1/7 (RF-45) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/content/escritura.ts` | A | `menuEscritura` y `landing` con los textos literales del diseño §12.1 (53 textos). Sin importar `Pregunta` de `sitio.ts` para no crear un ciclo de imports (`sitio.ts` ya importa `escritura.ts`) |
| `src/content/sitio.ts` | M | `menuSitio.items` suma `menuEscritura` entre «Documentos IA» y «Contacto» (S4); comentario del origen del ítem |
| `src/lib/sitio.ts` | M | `PaginaSitio` suma `"escritura"`; `RUTAS_SITIO` suma `/escritura`; `enlaceAgendar` elige el embudo por página con la tabla `EMBUDO` (`home` y `documentos` siguen en `/empezar`, `escritura` → `/escritura/empezar`) |
| `src/lib/enlaces-saas.ts` | A | `urlSaasEscritura(env)` (variable con valor manda, si no `publico.saasEscrituraUrl`; sin «/» final), `enlacePruebaEscritura(search, base?)` (`/crear-cuenta?origen=embudo&utm_*`, sin `l`, solo `utm_*`, con `utmSitio("escritura")` si la visita no trae) y `enlacePreciosEscritura(base?)` (`/precios`). `process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL` escrito literal para que Next lo fije al compilar |
| `src/config/publico.ts` | M | `saasEscrituraUrl: "https://juridico.iapro.cl"` con su comentario (S1) |
| `src/app/escritura/page.tsx` | A | landing con `metadata` (`title.absolute`, OG y Twitter, como `/documentos`) y las secciones del diseño §7 en orden: hero (h1, subtítulo, demo + prueba, nota) · entregables con su tiempo · cómo funciona (`Pasos` reutilizado) · para quién es / no es · resguardos · precio con «Ver planes y precios» · preguntas (`PreguntasFrecuentes` reutilizado) · cierre con los dos botones. Sin prueba social. Hero más compacto en el teléfono (`py-8`, h1 `text-3xl`, subtítulo `text-base`) para que el primer botón quede sobre el pliegue a 375 px con el menú de 6 ítems |
| `src/components/escritura/BotonPruebaEscritura.tsx` | A | botón cliente, mismo patrón que `BotonAgendar` (`useSyncExternalStore` con `location.search`), enlace `<a>` al SaaS |

No toqué `src/lib/sitio.test.ts` ni `src/lib/escritura.test.ts` (candado): el filtro de C13 ya lo dejó el probador.

## Criterios → test que lo cubre
- RF-45 · C1 a C12 → `src/lib/escritura.test.ts` › «RF-45 · C1 …» a «RF-45 · C12 …»: verdes con `pnpm exec vitest run src/lib/escritura.test.ts src/lib/sitio.test.ts` (2 archivos, 25 pruebas pasadas).
- RF-45 · C13 → `src/lib/sitio.test.ts` › «cada texto de src/content/sitio.ts está tal cual…»: verde (mismo comando).
- RF-45 · C14 → `grep -nE "pruebaSocial|PruebaSocial" src/app/escritura/page.tsx src/components/escritura/BotonPruebaEscritura.tsx src/content/escritura.ts`: sin salida, código 1.
- RF-45 · C15 → `pnpm build`: código 0 y la tabla de rutas lista `○ /escritura` (estática).
- C11 (captura a 375 px): la mira el revisor de UI.
- Además: `pnpm typecheck` verde; `pnpm exec vitest run` completo 31 archivos / 319 pruebas verdes; `eslint` sin avisos en los archivos tocados; `base-vigente.mjs revisar` 0 (sin plantillas); `alcance.mjs verificar 74` CE1–CE3 OK.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno respecto de la spec. Detalles de diseño: «Para quién es» y «Para quién no es» van como dos `h2` en una misma sección (dos columnas desde `sm`), y los números de «Cómo funciona» (01, 02, 03) se generan con el índice para reutilizar `Pasos` (son decorativos, `aria-hidden` dentro de `Pasos`, no texto de interfaz).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el director (FA-128)
- Con 6 ítems el menú del encabezado ocupa 3 filas a 375 px; no toqué `SiteHeader.tsx` (Alcance NO). Si en la captura el botón queda bajo el pliegue, el ajuste siguiente sería del encabezado, fuera de este bloque.
- `alcance.mjs verificar 74` informa hoy el carril «sin-ui» porque la página y el botón aún no están commiteados; con el commit el diff trae pantalla (`src/app/escritura/page.tsx`, `src/components/**`) y el carril pasa a «completo».
