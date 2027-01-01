BLOQUEADO: decisión de producto — ¿confirmas los 5 supuestos de la tanda A de escritura (#66) y autorizas pasar a la Spec 0.4.0 las respuestas que ya están escritas en el issue (RF-43, RF-44, RF-51 y RN-15)?

# Recepción · #186

- **Interfaz:** `APP` (scope `embudo-iapro`).
- **Tipo:** `docs` (cambio de Spec y de texto de decisiones; no toca código).
- **Tipo de tarea:** decisión de producto pendiente, sin código que construir.

## Requisitos (ya presentes en la Spec, revisados por mí)

| Requisito | Línea inicial (mapa) | Estado en la Spec |
|---|---|---|
| RF-43 (adaptadores; rol solo en Supabase; correo y redes solo arman) | 324 (§6.3) | El texto ya dice «El rol de la oferta `escritura` vive **solo en Supabase**» y «Los adaptadores de correo y redes solo **arman**». Coincide con el punto 2 y el supuesto 3 del issue. |
| RF-44 (cola de salida; `crm` la manda la app con `HUBSPOT_TOKEN`; horario hábil lo aplica la app) | 325 (§6.3) | El texto ya dice que las salidas `crm` las manda la propia app y que el horario hábil lo aplica la app. Coincide con el supuesto 5. |
| RF-51 (negocio; sin empresa ni nombre el negocio no se crea y la salida queda pendiente) | 351 (§6.5) | El texto ya dice que sin empresa ni nombre el negocio no se crea y queda pendiente. Coincide con el supuesto 2. |
| RN-15 («en la app») | 329 (§6.3) | El texto ya dice que se lee «en la app» y que ningún workflow contiene condición de negocio. |

Sin ⚠ en el mapa para estos IDs.

## Archivos probables

| Ruta | Existe | Por qué |
|---|---|---|
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | sí | Solo si Sergio confirma algo que falte en el texto. Riesgo alto (`docs/_md/**`). |
| `docs/brain/spec-mapa.md` | sí | Se regenera con `pnpm spec:mapa` si la Spec cambia. |

## Riesgo previsible

- Toca `docs/_md/**` (riesgo **alto**, nunca auto-merge) si hay que editar la Spec.
- No toca rutas de candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos

Sin filas: el issue no deja nada a otro pedido.

## Dudas

1. **Premisa desactualizada.** El issue dice que la Spec 0.4.0 línea 283 «dice que n8n manda las salidas al CRM». La línea 283 hoy es la fila de TBD-25. La letra correcta ya está en RF-44, línea 325, y dice que la app manda las `crm`. Los cuatro puntos «que entran a la Spec» ya están escritos en la Spec; lo que falta es la confirmación de Sergio, no el texto.
2. **Supuesto 1 (vuelta de escritura a `/empezar` sigue con oferta `escritura`).** No lo verifiqué en el texto de la Spec ni en el código en esta recepción. Lo verifica el redactor si Sergio da el sí.
3. **Supuesto 4 (la métrica cuenta a quien cambia de oferta en el mes en que llegó).** No lo verifiqué en esta recepción. Mismo tratamiento que el 1.
4. **Etiqueta `fabrica` puesta antes de la decisión.** El propio cuerpo del issue dice «No le pongas `fabrica` hasta que la decisión esté en la Spec». Quien la puso fue `smorales-ia`. Lo anoto para `<responsable>`; no cambia esta recepción.
5. **Pregunta para Sergio (una sola):** ¿confirmas los 5 supuestos tal cual y autorizas que la Spec recoja lo que ya está escrito en RF-43, RF-44, RF-51 y RN-15? Si dice que sí, no hay código nuevo: solo cerrar la decisión.

## Adjuntos

No hay `adjuntos/INDICE.md` en esta tarea.
