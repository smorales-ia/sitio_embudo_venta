# Construcción · tarea 125 · bloque 1/3 «enlace con token saas» (RF-54) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/email/token.ts` | M | `USOS_TOKEN = ["agendar", "baja", "saas"]` y comentario de cabecera con los tres usos. `firmarToken`, `leerToken`, `ETIQUETA_CLAVE`, el largo de la firma y la forma del id no cambian: los tokens `agendar` y `baja` ya enviados siguen valiendo |
| `src/lib/enlaces-saas.ts` | M | Nuevo `enlaceEntradaSaas({ utm, token? }, base?)`: `<SaaS>/crear-cuenta?origen=embudo[&l=<token>][&utm_*]`, en ese orden. `l` entra solo si el token tiene la forma que acepta `leerToken` (id numérico de 1 a 20 dígitos o uuid, punto, 16 a 32 base64url); cualquier otro valor se omite. No importa `node:crypto` ni `@/lib/email/token` y no lee el secreto (sigue siendo pieza del navegador). `enlacePruebaEscritura` ahora delega en `enlaceEntradaSaas` sin token: salida idéntica (C3) |
| `src/lib/correos/secuencia-escritura.ts` | M | El botón al SaaS de SE se arma con `enlaceEntradaSaas` y `firmarToken(lead.id, "saas", secreto)`, con los UTM del correo. Los UTM de SE pasan a una sola función `utmCorreoSe(codigo)` (objeto `Utm`) que usan tanto el query de `/agendar` (como antes, vía `utmToParams`) como el botón al SaaS, para no repetirlos. Comentario S6 actualizado |
| `src/lib/ofertas/escritura.ts` | M | `descarteEscritura("no_es_momento", saasUrl).href` = `enlaceEntradaSaas` con `utmSitio("escritura")` y `content: "escritura-descarte"`, sin `l`. «No es para ti» y los textos no cambian |
| `src/lib/escritura-gracias.ts` | M | `prueba.href` = `enlaceEntradaSaas` con `utmSitio("escritura")` y `content: "escritura-gracias"`, sin `l`. Con `saasUrl` vacío o ausente, `prueba` sigue `null` (se mira antes de armar el enlace, que si no caería en la URL por omisión). El archivo sigue sin leer `process.env` |

Tests de la etapa 2 (candado) sin tocar.

## Criterios → test que lo cubre
Corrida: `pnpm exec vitest run src/lib/enlaces-saas.test.ts src/lib/correos/secuencia-escritura.test.ts src/lib/ofertas/escritura.test.ts src/lib/escritura.test.ts src/lib/integracion-escritura.test.ts` → 5 archivos, **95/95 en verde**. `pnpm test` completo: 45 archivos, 537/537. `pnpm typecheck` limpio.
- RF-54 · C1 → `src/lib/enlaces-saas.test.ts` › «C1 · lleva token y UTM, nunca el email» (verde)
- RF-54 · C2 → `src/lib/enlaces-saas.test.ts` › «C2 · nunca el email: un token sin forma de token no entra» (verde)
- RF-54 · C3 → `src/lib/enlaces-saas.test.ts` › «C3 · sin lead no lleva l» (verde)
- RF-54 · C4 → `src/lib/enlaces-saas.test.ts` › «C4 · el token se verifica con el propósito saas y no con el de agendar» (verde)
- RF-54 · C5 → `src/lib/correos/secuencia-escritura.test.ts` › «RF-54 · C5 · el botón al SaaS de SE lleva el token saas» (verde); también «C12 · botón al SaaS sin datos personales y caso solo confirmado» (verde)
- RF-54 · C6 → `grep -nE "node:crypto|@/lib/email/token|N8N_HMAC_SECRET|process\.env\.N8N" src/lib/enlaces-saas.ts src/lib/ofertas/escritura.ts src/lib/escritura-gracias.ts`: sin salida, código 1. Y `src/lib/integracion-escritura.test.ts` › «C5 · ninguna pieza del navegador importa el servidor ni lee un secreto» (verde, sin cambios)
- RF-54 · C7 → `src/lib/integracion-escritura.test.ts` › «C15 · los tres botones de prueba gratis usan la misma URL del SaaS sin datos personales» (verde, sin cambios)
- RF-54 · C8 → `src/lib/enlaces-saas.test.ts` › «C8 · el descarte va al enlace de entrada con utm_content=escritura-descarte» y `src/lib/ofertas/escritura.test.ts` › «C8 · no es el momento lleva a la prueba gratis» (verdes)
- RF-54 · C9 → `src/lib/enlaces-saas.test.ts` › «C9 · gracias va al enlace de entrada con utm_content=escritura-gracias» y `src/lib/escritura.test.ts` › «C6 · el botón de prueba va a la URL del SaaS» (verdes)
- CE4 → `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/125/01-spec.md`: «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno frente al alcance. Un detalle de forma: en `secuencia-escritura.ts` los UTM de SE quedaron en una función
  `utmCorreoSe` reutilizada por los dos enlaces que los llevan, en vez de escribirlos dos veces; el query de `/agendar`
  sale igual que antes (mismo orden y valores, por `utmToParams`).
- `eslint` sobre los archivos tocados: 0 errores; 1 aviso previo en `secuencia-escritura.ts:257` (`_ahora` sin usar),
  que ya estaba y no es de este bloque.

## Notas fuera de alcance (FA-128)
- El comentario de `src/app/escritura/gracias/page.tsx:16` («tal cual hasta RF-54») quedó viejo; la spec lo deja a INT-1
  o a una tarea de pantalla.
- `docs/embudo-escritura/01-diseno-construccion.md` §9.1 todavía sugiere `l` en `/escritura/gracias`; manda la Respuesta
  RF-54 · P1. Es documento de producto: para Sergio.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
