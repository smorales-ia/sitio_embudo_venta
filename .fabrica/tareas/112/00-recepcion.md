# Recepción · tarea 112 · privacidad: Google (YouTube) como proveedor

**Interfaz:** APP (`APP`, `interfaces[]` de `factory.config.json`) · **Tipo:** `docs` · **Scope:** `embudo-iapro`

## Requisitos
| Requisito | Dónde en la Spec (v0.4.0) | Estado en el mapa | Nota |
|---|---|---|---|
| RF-21 | §3, línea 201 (1 línea) | construido | `/legal/privacidad` y `/legal/cookies` muestran `content/legal/*.md`. Es lo que obliga a publicar la fila nueva. |
| RF-56 | §6.8, línea 344 (1 línea) | pendiente | La miniatura de `i.ytimg.com` y el iframe de `youtube-nocookie.com` son los datos que la fila nueva tiene que nombrar. Esta tarea no toca el código de la página. |
| RN-22 | §6.8, línea 348 (1 línea) | pendiente | Sin script de Google antes de apretar el video. Lo que la política debe decir coincide con esto; ver Dudas, punto 2. |

No hay ⚠ en el mapa para estos tres IDs.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `content/legal/privacidad.md` | existe (tabla de proveedores §4, líneas 41–49; la fila «Google (Calendar y Meet)» es la 46) | Agregar la fila «Google (YouTube)» sin fundirla con la de Calendar y Meet. |
| `content/legal/cookies.md` | existe (tabla de cookies, líneas 9–13) | Agregar la fila de video con el patrón de la fila de Calendly (línea 12). |
| `src/lib/tokens.test.ts` | existe | Solo se verifica: tiene que seguir en verde (ningún token nuevo). No se toca. |

Fuera de alcance según el issue: `src/config/publico.ts`, código de `src/`, la Spec, `docs/_md/**` y el mapa.

## Riesgo previsible
- **Alto.** `content/legal/**` está en `riesgo.reglas_proyecto` de `factory.config.json` (nivel alto, «texto legal publicado; lo aprueba el responsable»). El PR lo mezcla `<responsable>`; nunca auto-merge.
- No toca ninguna ruta que el candado niegue (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos
| #N o «sin número» | Qué se le deja | Cita |
|---|---|---|
| sin número (tanda E, issue propio aún no creado) | RF-60: fila de Meta («comentarios y mensajes») y párrafo del estado de la cuenta del SaaS en `privacidad.md` | `issue.md` Notas («RF-60 queda para la tanda E»); Spec §3, línea 203 (RF-60, pendiente) |

RF-60 no es un requisito que esta tarea deba cerrar: el propio issue lo excluye y la Spec lo condiciona a la activación del webhook de RF-59, que no está construido. No se bloquea (ver Dudas, punto 4).

## Dudas
1. **Tres IDs en un issue (RF-21, RF-56, RN-22).** La regla es una RF por tarea. El issue justifica que van juntos (son texto legal y una sola revisión del responsable). Sin acción; el redactor lo deja escrito en la spec.
2. **Contradicción factual en la fila de cookies (decisión de Sergio antes del merge).** El texto literal del issue para `cookies.md` dice que el video «se carga solo cuando aprietas «Ver el video»». Eso vale para el video, pero RF-56 pide que la miniatura de `i.ytimg.com` se muestre al entrar a `/escritura/videos`, así que esa petición ocurre antes de apretar. La fila de `privacidad.md` sí dice bien que la IP va «cuando se carga la miniatura». Hay que decidir si la fila de cookies se ajusta a esto (por ejemplo: la miniatura al entrar a la página; el video, al apretar). El texto legal es de Sergio: no lo cambia un agente.
3. **RN-22 y la miniatura.** El criterio de RN-22 mide peticiones a `google*` y `youtube*`. `i.ytimg.com` no entra en ese patrón, así que el criterio no lo cubre. Para el auditor: el texto de la fila de YouTube es el que el issue fija, no uno propio.
4. **RF-60 sin número.** Se deja a la tanda E según el propio issue. Si el responsable prefiere que esta tarea también cierre RF-60, debe darle número o spec antes de avanzar; hoy no se bloquea porque RF-59 no está activo y el issue lo excluye de forma explícita.
