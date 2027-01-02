# Recepción · tarea 186

Sin bloqueo. La decisión de producto ya está en la Spec 0.4.0 (PR #214, en dev). Esta tarea se cierra como decisión resuelta: no hay código, ni cambio de Spec, ni texto que escribir.

## Interfaz
- **Interfaz:** `APP` (transversal de la Spec; skill `reglas-proyecto`).
- **Tipo / scope:** ninguno aplicable. Si hubiera que tocar algo, sería `docs` con scope `embudo-iapro`, pero no hace falta.

## Verificación de la premisa (hecha por la recepción, en esta pasada)
Los 5 supuestos y las correcciones del issue están en la Spec `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md`:

| Supuesto o corrección del issue | Dónde está en la Spec | Texto que lo recoge |
|---|---|---|
| 1. Quien vuelve de escritura a `/empezar` conserva `escritura` | RF-42, línea 323 | «quien llegó por `escritura` y vuelve a `/empezar` **conserva** `escritura`» |
| 2. Sin empresa ni nombre, el negocio no se crea y la cola reintenta | RF-51, línea 351 | «si la fila no trae ni empresa ni nombre, el negocio **no se crea** y la salida queda pendiente para el reintento» |
| 3. Correo y redes solo arman; n8n envía | RF-43, línea 324 | «Los adaptadores de correo y redes solo **arman** la salida para la cola; el envío real lo hace n8n» |
| 4. La métrica cuenta en el mes en que llegó | RF-50, línea 341 | «Un lead cuenta en el mes en que **llegó**, no en el que cambió de oferta» |
| 5. El horario hábil de los correos de marketing lo aplica la app | RF-44, línea 325 | «el **horario hábil** de los correos de marketing lo aplica la app en esa ruta, nunca n8n» |
| Corrección RF-44: las salidas `crm` las manda la app con su `HUBSPOT_TOKEN` | RF-44, línea 325 | «Las salidas `crm` … **las manda la propia app** … con su `HUBSPOT_TOKEN`» |
| Corrección RF-43 y RF-51: rol y nombre del negocio solo en Supabase / nombre | RF-43 línea 324; RF-51 línea 351 | «El rol de la oferta `escritura` vive **solo en Supabase**»; negocio «<empresa o estudio> · Escritura en un clic» |
| Corrección RN-15: «en la app» | RN-15, línea 329 | «RN-15 se lee **«en la app»**» |

Registro de la decisión: línea 9 de la Spec («Precisado en 0.4.0 · 1-ene-2027»), que cita «confirmación en el issue #186».

Lo que no se ha podido verificar: que el issue traiga la sección «## Respuestas» (la confirmación de Sergio quedó como texto suelto al final del cuerpo, según `estado.json`). Eso no cambia la decisión, que ya está en la Spec.

## Requisitos
- RF-42 (línea 323, 1 línea) · RF-43 (línea 324) · RF-44 (línea 325) · RF-50 (línea 341) · RF-51 (línea 351, §6.5) · RN-15 (línea 329). Ninguno es ⚠ en el mapa.

## Archivos probables
- `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` → **existe**. Sin cambios en esta tarea (ya tiene el texto).
- `docs/brain/spec-mapa.md` → **existe**. Sin cambios en esta tarea.

## Riesgo previsible
- Ninguno. No se toca `docs/_md/**` ni ninguna ruta de candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | Las tandas B, C y E no tienen número en el pedido. Ya no necesitan preguntar: la Spec recoge lo que el issue pedía | issue.md, «Con esto, las tandas B, C y E…» |

## Dudas
1. La etiqueta `fabrica` ya está puesta, aunque el cuerpo dice «No le pongas `fabrica` hasta que la decisión esté en la Spec». Ahora la decisión sí está en la Spec, así que es coherente. Se anota para `<responsable>` por si quiere revisarlo.
2. El issue cita la Spec en la línea 283; el texto vigente está en las líneas 323 a 329 y 341 a 351. Se anota para que nadie busque la cita vieja.
