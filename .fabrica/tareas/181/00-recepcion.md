# Recepción · tarea 181 · Tanda D: aviso al dueño cuando la copia de S1 se rinde

- **Interfaz:** APP | **Tipo:** feat · **Scope:** embudo-iapro

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-96 | 212 · 1 (§2.7) | Pendiente en el mapa. Criterio verificable: `src/lib/avisos.test.ts` («avisa cuando la importación de S1 queda fallida», «no avisa dos veces por la misma salida», «sin `EMAIL_AVISOS_DUENO` queda solo en los logs»), con `fetch` y reloj simulados |
| RF-61 | 206 · 1 (§2.7) | Solo contexto: define la salida `crm` `importar_estado_s1` que el aviso vigila (construido, tanda A) |
| RF-63 | 208 · 1 (§2.7) | Solo contexto: el aviso de servicio que RF-96 dice imitar. Su guarda «sale una vez» vive en `src/lib/correos/asistencia.ts` con `leads.asistio_aviso_en` |
| RF-44 | 324 · 2 (§6.3) | Solo contexto: la cola de salida (`salidas`) y sus cinco intentos (`MAX_INTENTOS`) |
| RN-16 | regla de la skill `plataforma-automatizacion` («nadie se queda sin avanzar») | El aviso nunca bloquea a la persona |

Fuentes no de la Spec: `docs/campana-marketing/02-plan-construccion-tandas.md` §4 «Tanda D» (líneas 115–126) y el
cuerpo del issue (Notas).

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | aviso si la copia de S1 se rinde | RF-96 | no |
| 2 | integración | INT-1 | no |

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `src/lib/avisos.ts` | existe | Cañería de avisos de servicio que la Spec nombra para RF-96. OJO: su encabezado describe los avisos de la demo de `escritura` (RF-48), no RF-63 (ver Dudas) |
| `src/lib/avisos.test.ts` | existe | Criterio verificable de RF-96 (`fetch` y reloj simulados) |
| `src/lib/salidas.ts` | existe · riesgo medio | Punto donde la salida `crm` `importar_estado_s1` pasa a `fallida` (PATCH de intentos, línea ~162–168) y el log `salida_fallida` (~493, ~750). Gancho del aviso |
| `src/lib/salidas.test.ts` | existe | Ya prueba `importar_estado_s1` (líneas ~616–630); sumar el caso de fallida |
| `src/content/email-escritura.ts` o un archivo nuevo en `src/content/` | existe / a decidir | El texto del aviso debe ser literal de `src/content/` (no escrito en la lib). Lo decide el redactor |
| `src/lib/integracion-*.test.ts` (p. ej. `integracion-campana.test.ts`, `integracion-campana-c.test.ts`) | existen | Cuentan salidas y claves exactas: si el aviso encola una salida nueva, sus conteos cambian (INDICE, fila de «cambiar qué se encola») |
| `supabase/migrations/<nueva>.sql` | a crear (solo si la guarda va en columna) | La guarda «una sola vez» puede ir como columna en `salidas` o en `leads` (estilo `asistio_aviso_en`). Riesgo alto. Alternativa sin migración: clave única por salida (ver Dudas) |

## Riesgo previsible
**medio**: toca `src/lib/salidas.ts` (riesgo del proyecto, `factory.config.json` · `riesgo.reglas_proyecto`).
Sube a **alto** si el redactor elige una migración de Supabase (`supabase/migrations/**`). No toca ninguna ruta del candado.
Por la skill `plataforma-datos` y `plataforma-automatizacion`: cambiar lo que encola `salidas` o su estado es al menos medio.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #152 (tanda B, S2) | nada de esta tanda: va antes o después, nunca a la vez | plan §4, «Tanda B»; issue, Notas |
| #153 (tanda C, S3/S4) | igual que #152 | plan §4, «Tanda C»; issue, Notas |

## Dudas
- **Secuencia de tandas (no bloquea):** el issue dice que empiece solo cuando la B (#152) o la C (#153) esté mezclada. Desde la nube no pude confirmarlo (no hay `git` en esta sesión y no encontré #152 ni #153 en `.fabrica/tareas/`). El director debe comprobarlo antes de construir; si ninguna está mezclada, la tarea se espera, no se hace.
- **Cañería:** la Spec RF-96 dice «la misma cañería de avisos de servicio de RF-63 (`src/lib/avisos.ts`)». Pero el aviso de RF-63 vive en `src/lib/correos/asistencia.ts` y el de la demo en `src/lib/avisos.ts`. El redactor decide dónde va el aviso nuevo y lo dice en la spec. No es una decisión de producto: la Spec manda con «salida `correo`, sin mirar consentimiento».
- **Guarda «una sola vez» (no bloquea):** el issue pide guardarla como `asistio_aviso_en`. Dos caminos: (a) columna nueva en `salidas` o `leads` con migración (riesgo alto; la migración va primero, `plataforma-datos`); (b) una salida nueva con clave `aviso_importar_s1:<id de la salida>`, que `encolarSalida` ya deduplica por `clave` (`ignore-duplicates`). La opción (b) no necesita migración. El redactor elige y lo escribe en §Alcance.
- **Trigger:** la spec no dice si el aviso se encola en el mismo PATCH que marca `fallida` o en la pasada siguiente. Lo decide el redactor, cuidando que la salida no se cuente dos veces.
- **Texto del aviso:** el issue da el contenido (motivo del último intento y cómo reintentar), pero no el texto literal. Debe ir a `src/content/` y no tener secretos ni el token (`salidas.ts` ya loguea solo campos).
- **Sin «Bloquea»:** no hay decisión de producto pendiente; la decisión de Sergio del 30-dic-2026 está en el issue.
- **Adjuntos:** no hay `adjuntos/INDICE.md` en esta tarea.
