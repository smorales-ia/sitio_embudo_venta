# Bibliotecario · modo tarea · escritura-c (borrador para el barrido, no una decisión)

Fuente: 82 capturas en `aprendizajes/` (todas válidas contra el esquema). 205 ítems → 196 firmas distintas.
Registro leído solo en lectura (`.fabrica/aprendizajes/registro.json`, también `alias`). Tarea de riesgo alto, 1 vuelta de tarea, varias vueltas por bloque.

| Grupo de ítems | Firmas | ¿Existe? | Destino propuesto (escalera) | Evidencia |
|---|---|---|---|---|
| `secretos/logs-sin-datos-personales`, `metodo/reutilizar-antes-de-crear`, `factory/candado-grep-carpeta` | 3 | Sí (ya en el registro) | Sumar ocurrencia; si la regla existía y se repitió, contar fuga | `09-director.json` (candado grep), capturas de bloques |
| `regla_aplicada` (61 ítems) | ~58 | No (nuevas) | Registro: contar como cita de la regla que se aplicó, sin texto nuevo | `01-redactor-spec-*.json`, `05-revisor-*` |
| `hallazgo_revisor` (33) y `motivo_vuelta_aprobador` (8) | ~38 | No | Bitácora (1 entrada agrupada); subir a RO solo si repite en otra tarea. Repetidas dentro de la tarea: `api/baja-token-uuid-sin-lectura` (3), `api/list-unsubscribe-ruta-api-no-pagina` (2), `tests/guardia-imports-directos-no-ve-transitivos` (2), `secretos/postgrest-filtros-solo-constantes` (2) | `05-revisor-codigo-bloque3-vuelta1..3`, `05-revisor-seguridad-bloque3-*` |
| `leccion` alcance `factory` (75 ítems con alcance factory) | ~70 | No | Si la copia no es la fábrica: buzón de salida (`enviada`), sin propuesta. Ej.: `metodo/tanda-escritura-declarada-dos-veces`, `metodo/pieza-sin-quien-la-dispare-hasta-la-tanda-siguiente`, `metodo/premisa-medida-en-otra-rf`, `tests/criterio-provisorio-de-otra-tanda`, `factory/informe-viejo-vs-disco` (2) | `01-redactor-spec-INT-1.json`, `01-redactor-spec-RF-51.json` |
| Problemas del candado/guardia (id «79» en vez de `escritura-c`; grep sobre `src` bloqueado; `capturas.mjs` bloqueado) | 3 | Una existe (`factory/candado-grep-carpeta`) | Buzón de salida a la fábrica; posible issue pedido `aprendizaje-a-codigo` solo si es la fábrica | `09-director.json` → `operacion.bloqueos_guardia` |
| `decision_de_producto_pendiente` (15) | 15 | No | Issue pedido `decision-de-producto` (una pregunta por línea) o «Dudas para Sergio». Ej.: `spec/rn19-nadie-revive-vs-rama-demo-hecha`, `spec/cola-crm-sin-pipeline`, `spec/columna-de-la-spec-sin-diseno`, `spec/ventana-de-la-pasada-crm` | `01-redactor-spec-INT-1.json`, `01-redactor-spec-RF-51.json` |
| `regla_contradictoria` (3) | 2 | No | Corregir la de menor autoridad. `spec/n8n-no-habla-con-crm`: RF-52 (Spec) choca con la skill `plataforma-automatizacion` (C10); gana la skill, queda como Duda para Sergio | `00-recepcion.json`, `01-redactor-spec-RF-52.json` |
| `decision_tomada` (12), `hallazgo` (2), `error_gate` (1), `dato_brain_falso` (1) | 16 | No | Bitácora; el `dato_brain_falso` va como corrección de dato fechado (carril registro) tras revisar la captura | capturas de bloque |
| Supabase/PostgREST/zod/typescript/vitest (alcance `plataforma:*`, 34 ítems) | ~30 | No | Si es copia: buzón (`enviada`); si no, ficha de plataforma | capturas de bloque 1 a 6 |

## Duplicados probables con otras reglas (Grep pendiente en el barrido)
Dos o más firmas de `api/*` y `tests/*` parecen caer en reglas ya existentes del brain (idempotencia de `salidas`, guardias de n8n); no verifiqué el texto de cada una. El barrido debe hacer el `Grep` de 2 a 3 palabras por firma antes de proponer RO.

## Capturas inválidas
Ninguna.

## lecturas.no_encontrado (35 preguntas)
Hay 35 entradas, entre ellas `00-recepcion.json` (¿dónde fija el brain cómo lee n8n los negocios de HubSpot?), `01-redactor-spec-INT-1.json` (RN-19 vs rama `demo_hecha`) y `01-redactor-spec-RF-51.json` (pipeline inexistente). Cada una es una corrección candidata del índice o del tema del brain y una pregunta candidata para la batería ciega (carril reglas). La lista completa sale de `aprendizajes/*.json` → `lecturas.no_encontrado`.

## Operación (dato de la captura del director)
2 relanzados (constructor del bloque 5 cortado por límite de uso HTTP 429; redactor-spec de RN-19 llegó al tope de 60 turnos). Cifras exactas: el barrido las toma de `recolectar-senales.mjs tarea escritura-c`.
