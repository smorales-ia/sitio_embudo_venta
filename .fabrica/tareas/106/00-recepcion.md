# Recepción · tarea 106 · RF-56 y RN-22 · `/escritura/videos`

**Interfaz:** `APP` (pantalla y servidor de la app).
**Tipo:** `feat` · **scope:** `embudo-iapro`.

## Requisitos

| Requisito | Qué pide | Fuente (ruta y línea del mapa) |
|---|---|---|
| RF-56 | `/escritura/videos` con dos videos de YouTube en fachada (miniatura de `i.ytimg.com`, botón «Ver el video», iframe `youtube-nocookie.com` solo al apretar); IDs `videoComoFuncionaYoutubeId` y `videoComoHacerEscrituraYoutubeId` con sus `NEXT_PUBLIC_*`; ID vacío = tarjeta oculta; dos vacíos = texto y botones; textos de `escritura.ts`; dos botones finales con `utm_content=videos`; metadatos y `og:image` propios; 375 px sin desborde. Estado en la Spec: pendiente | Spec §6.8, línea 340 (sección de 10 líneas); RF-56 en la línea 344 |
| RN-22 | Ningún script de Google se carga sin acción de la persona o sin consentimiento de medición. Criterio: con cookies rechazadas, `/escritura/videos` no hace peticiones a `google*` ni `youtube*` antes de apretar un video. Estado: pendiente | Spec §6.8, RN-22 en la línea 348 |
| Contexto | Diseño de la página, sección 10 · textos del objeto `videos`, sección 5 · tanda D, sección 4 | `docs/embudo-escritura/01-diseno-construccion.md` línea 238 (§10, 36 líneas) · `docs/embudo-escritura/04-prompts-v0.md` línea 162 (§5, 50 líneas) · `docs/embudo-escritura/02-plan-construccion-tandas.md` línea 114 (tanda D) |

Dos requisitos en un issue (RF-56 y RN-22): el issue los pide juntos porque RN-22 es la regla de carga de esta misma página. Se aceptan como acoplados. Si el redactor prefiere partirlos, lo dice en su spec.

Lo que el issue deja fuera a propósito (RF-54, RF-55 y RN-21: enlace con token, `POST /api/conversion`, y la tanda C) no lo cita el mapa en la fila de RF-56 (que solo cita §6.1 y §6.2), así que no bloquea esta tarea. Ver «Pedidos hermanos».

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `src/app/escritura/videos/page.tsx` | a crear | Página de la ruta, con `title`, `description` y `og:image` propios (`public/iapro-logo.png`). |
| `src/components/escritura/VideoYoutube.tsx` | existe | Fachada que ya existe. Se agrega la miniatura como prop opcional. Sin miniatura, no cambia nada. |
| `src/components/escritura/` (tarjeta de video) | a crear, si se separa | Opcional. Las piezas de `docs/embudo-escritura/v0/videos/components/escritura/` son solo referencia visual. |
| `src/content/escritura.ts` | existe | Agregar el objeto `videos` con los textos literales de `04-prompts-v0.md` §5. No existe todavía. |
| `src/config/publico.ts` | existe | Agregar `videoComoHacerEscrituraYoutubeId: ""` y su `NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID` con prioridad. `videoComoFuncionaYoutubeId` ya existe. |
| `next.config.ts` | existe | Retirar el desvío provisorio de `/escritura/videos` → `/escritura` (líneas 25 a 28). En el mismo commit que crea la página. Riesgo alto por contrato. |
| `src/lib/escritura.test.ts` | existe | Pruebas de RF-56 («sin IDs no hay iframes ni miniaturas», «con un ID aparece una tarjeta»). La C8 (línea 230) queda tal cual. |
| `src/lib/sitio.test.ts` | existe | No se cambia. Su prueba C5/C6 (línea 87) falla si el desvío sigue cuando existe la página. |
| `src/lib/enlaces-saas.ts` | existe | Se reutiliza `enlacePruebaEscritura` (línea 22). No se cambia. |
| `src/lib/escritura-gracias.ts` | existe | Se reutiliza `urlEmbedYoutube`. No se cambia. |
| `src/components/funnel/ui.tsx` | existe | Piezas de botón y tarjeta. |
| `public/iapro-logo.png` | existe | Imagen social (`og:image`) y marca del encabezado. |
| `docs/embudo-escritura/v0/videos/**` | existe | Solo referencia visual. No se copia código tal cual. |

## Riesgo previsible

- **Alto:** `next.config.ts` (configuración del framework, contrato de riesgo). Quitar el desvío lo sube a alto: no hay auto-merge; el responsable decide.
- **Medio, por tamaño:** no se prevé. Sin tocar la capa de servidor (`src/app/api/**`) ni `src/lib/salidas.ts`.
- **Alto si se toca la Spec:** si al terminar la tarea se marca RF-56 o RN-22 como construidas en `docs/_md/` y se regenera el mapa, el archivo es de riesgo alto (`docs/_md/**`). Lo decide el redactor.
- No toca ninguna ruta del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos

| #N o «sin número» | Qué se le deja | Cita |
|---|---|---|
| sin número (tanda C, sin issue encontrado en `.fabrica/tareas/`) | RF-54 (enlace con token en `enlaces-saas.ts`), RF-55 (`POST /api/conversion`) y RN-21 (el embudo no cobra ni crea cuentas) | Issue #106, Notas; `docs/embudo-escritura/02-plan-construccion-tandas.md` línea 114 (tanda C) |

Las RF de la tanda C tienen spec en la Spec §6.7 (líneas 333 y 334 del mapa). No las cita la fila de RF-56, así que no hay alcance sin dueño que bloquear.

## Dudas

1. **Choque dentro de RF-56 (privacidad).** El requisito pide la miniatura de `i.ytimg.com` **y**, en el criterio, «antes de apretar no hay ninguna petición a dominios de Google». `i.ytimg.com` es un dominio de Google/YouTube. La miniatura sí hace una petición antes del clic. RN-22 solo prohíbe `google*` y `youtube*` (`ytimg` no entra en ese patrón), así que el texto no lo prohíbe, pero el espíritu sí. Supuesto que sigue el issue: miniatura como prop opcional, solo en las tarjetas de `/escritura/videos`; la C8 prueba la fachada sin miniatura. Sergio confirma en la revisión si acepta esa petición antes del clic o si quiere otra solución (por ejemplo, un marcador sin imagen).
2. **Forzar `utm_content=videos`.** `enlacePruebaEscritura` toma los UTM de la visita (`parseUtm`). El issue dice que `videos` «manda» sobre el `utm_content` de la visita, sin tocar `enlaces-saas.ts`. El redactor define cómo armar el parámetro (por ejemplo, reemplazar `utm_content` en el texto de búsqueda que se pasa). El botón «Agendar una demo» va a `/escritura/empezar` con el mismo `utm_content=videos`.
3. **Textos simulados de v0.** El código de v0 trae el texto «Aquí se carga el video» y un enlace fijo a `juridico.iapro.cl/crear-cuenta`. No se usan: el texto sale del objeto `videos` y el enlace, de `enlacePruebaEscritura`.
4. **Estado de RF-56 y RN-22.** Ambos figuran como «pendiente» en la Spec. Si esta tarea los marca construidos, el cambio toca `docs/_md/**` (riesgo alto). El redactor lo dice en su spec; no lo decide la recepción.
5. **Videos sin ID.** Hoy los dos IDs están vacíos: la página sale con el texto y los botones. Es el caso esperado por RF-56, no una duda.

No hay decisiones de producto nuevas: no se bloquea.

## Adjuntos

No hay `adjuntos/INDICE.md` en esta tarea.
