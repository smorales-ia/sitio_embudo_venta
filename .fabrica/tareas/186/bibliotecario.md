# Bibliotecario · tarea #186 (borrador para el barrido, no es decisión)

| Ítem | Firma | ¿Existe? | Destino propuesto | Evidencia |
|---|---|---|---|---|
| recepcion-01 | `spec/lineas-citadas-desactualizadas` | Nueva (no es `spec/premisa-medida-con-linea`, que es una regla aplicada) | `captura`: el pedido debe citar el ID del requisito, no la línea. No es un dato falso del brain: la línea 283 sí era RF-44 en la Spec `d486a86` (2026-12-15) y después se corrió | `aprendizajes/00-recepcion.json:28` |
| recepcion-02 | `spec/respuestas-fuera-de-la-spec` | Sí, con issue pedido (AA7, este #186) | Sin texto nuevo: sumar la ocurrencia y anotar que ya se resolvió con `f3c2518` (PR #214, en `dev`, aún no en `main`) | `aprendizajes/00-recepcion.json:49` |

## Capturas inválidas (se saltan)
- `aprendizajes/09-director.json` no cumple `.fabrica/aprendizajes.schema.json`: `destino_sugerido: "issue-fabrica"` no está en la lista, y `reglas_relacionadas` `DF-024` y `DF-111` no calzan con el patrón.
- Su ítem, solo como aviso: `disparo/issue-decision-con-etiqueta-fabrica` (alcance `factory`, firma nueva). Iría al buzón solo con síntoma, causa y prevención, que hoy no trae.

## `lecturas.no_encontrado`
- recepcion: «¿Dónde está la letra que el issue dice en la línea 283 (RF-44 con n8n enviando CRM)?» Hoy está corregida en RF-44 (línea 325). No pide cambio de índice ni pregunta de batería.

## Para revisar antes de cerrar el estado (no viene de una captura)
- El bloqueo pregunta algo que `issue.md:32-46` ya responde: «Sí: pasa todo esto a la Spec. Los 5 supuestos quedan confirmados».
- La Spec ya lo recoge: `f3c2518` toca RF-42, RF-43, RF-44, RN-15, RF-50 y RF-51; el PR #214 entró a `dev` a las 23:46 UTC y el issue se recibió a las 23:49 UTC.
- Por lo mismo, la duda 4 de `00-recepcion.md` (etiqueta puesta antes de la decisión) no se sostiene con esas horas.
- Candidata para el barrido si se confirma: fuga en `metodo/premisa-medida` (la recepción no midió si la pregunta ya estaba respondida).
