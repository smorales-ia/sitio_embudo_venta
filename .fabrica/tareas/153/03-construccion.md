# Construcción · tarea 153 · bloque 1/5 (RN-27) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/correos/segmentos.ts | M | RN-27: `saleDeLaBaja` (oferta `diagnostico`, fuera de SE, `correo_estado = baja` y `consentimiento_marketing = true`). En `segmentoDe`, ese lead toma el segmento que RN-24 le da al mismo lead sin estado; `rebote`, `queja` y `convertido` siguen fuera. En `transicionSegmento`, quien sale deja `correo_estado: null` y se trata como un lead sin estado (no se toca la calificación ni `correo_paso`). `CambioSegmento` admite `correo_estado: null`; los cambios se arman con `Object.fromEntries` por el tipo mixto |
| src/content/email-campana.ts | M | S3: `CasoS3`, `ContenidoS3`, `CatalogoS3`, `CATALOGO_S3` (las 6 claves de `PROCESOS`, vacías: el diseño §6.4 no trae textos, P1), `contenidoS3` (rotación por proceso entre confirmados y rotación general en el orden de `PROCESOS`; sin confirmados, el genérico: asunto y caso de `varianteCorreo2(undefined)` y la idea «Una idea mientras tanto: …» de `s2-e2`), `armarQuincenalS3` (sin botón, con la línea «Recibes esto porque…» en cursiva tras la firma) y `armarInvitacionS3` (§6.5 literal, botón «Elegir mi hora»). Para no duplicar (FA-125): el armado de S2 pasa a una función común `armarMarketing` (salida idéntica) y la idea de `s2-e2` a la constante `IDEA_MIENTRAS_TANTO` (mismo texto); `PlantillaS2` se renombra `PlantillaCorreo` porque ahora la usa también la invitación |

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/correos/secuencia-diagnostico.test.ts src/content/email-campana.test.ts` → 47 pasadas, 0 fallidas.
- C1 → `secuencia-diagnostico.test.ts` › «RN-27 · C1 · sin la casilla, la baja se queda»
- C2 → `secuencia-diagnostico.test.ts` › «RN-27 · C2 · ningún correo para quien está en baja»
- C3 → `secuencia-diagnostico.test.ts` › «RN-27 · C3 · con la casilla marcada otra vez sale de la baja»
- C4 → `secuencia-diagnostico.test.ts` › «RN-27 · C4 · rebote, queja, convertido y SE no cambian»
- C5 → `secuencia-diagnostico.test.ts` › «RN-27 · C5 · la pasada de segmentos guarda la vuelta»
- C6 → `secuencia-diagnostico.test.ts` › «RN-27 · C6 · el celular nunca va en un correo» y `grep -nE "telefono|celular" src/content/email-campana.ts src/lib/correos/segmentos.ts src/lib/correos/secuencia-diagnostico.ts` (sin salida, código 1)
- C7 → `email-campana.test.ts` › «RN-27 · C7 · los textos de S3 están tal cual en el diseño §6.4 y §6.5»
- C8 → `email-campana.test.ts` › «RN-27 · C8 · la invitación bimestral de S3»
- C9 → `email-campana.test.ts` › «RN-27 · C9 · el quincenal de S3 no lleva botón de agenda»
- C10 → `email-campana.test.ts` › «RN-27 · C10 · el caso sin confirmar no sale y la rotación vuelve a empezar»
- C11 → `email-campana.test.ts` › «RN-27 · C11 · todo proceso tiene su correo quincenal»
- C12 → `email-campana.test.ts` › «RN-27 · C12 · escape del HTML, sin exclamaciones ni marcadores»
- C13 → `email-campana.test.ts` › «RN-27 · C13 · la rotación general, igual para todos»

Otras verificaciones: `pnpm typecheck` en verde; `pnpm exec eslint` de los dos archivos sin avisos;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno en el código. Aviso FA-128 (no lo cambié: está fuera de §4 y rompería CE1): **la suite completa queda con 1 rojo**,
  `src/lib/correos/segmentos.test.ts` › «RN-24 · C15 · nadie revive y la regla no usa la red» (línea 620). Ese caso, de
  la tarea #151, afirma que un lead con `correo_estado = baja` y `consentimiento_marketing = true` (su lead base trae el
  consentimiento en `true`) da `null`; RN-27 exige justo lo contrario (sale de la baja, C3). `pnpm exec vitest run`:
  `1 failed | 777 passed (778)`, error `baja: expected 's2' to be null`. Ver la propuesta abajo.

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/correos/segmentos.test.ts` › «RN-24 · C15 · nadie revive y la regla no usa la red» · contradice la Spec RN-27
  para `baja` con la casilla marcada otra vez (es exactamente el caso C3 de este bloque) · propongo sumar
  `src/lib/correos/segmentos.test.ts` a §4 de la spec del bloque y sacar `"baja"` de la lista de ese caso
  (`["rebote", "queja", "convertido"]`), con un comentario que remita a RN-27 · C3 y C4, que ya cubren la baja con y sin
  la casilla. Sin ese cambio el gate de la etapa 4 sale rojo en `pnpm test`.
