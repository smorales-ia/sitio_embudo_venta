# Construcción · tarea 125 · bloque 2/3 «webhook de conversión» (RF-55 · RN-21) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/conversion.ts` | M | (1) Nueva función interna `encolarNegocio(lead, etapa, evento, …)`: mueve el negocio si el lead tiene `crm_negocio_id` (`encolarMoverNegocio`); si no, lo crea con `encolarSalida` tipo `negocio`, clave `negocio:<id>`, carga `{ etapa }`; en una cancelación sin negocio no hace nada. Reutiliza lo que ya tenía el paso 7 (FA-125). (2) Lead existente: el negocio se encola **antes** del `PATCH` de `etapa_venta`; si la cola falla, 502 sin escribir la etapa. (3) Reintento: si `etapaAAplicar` devuelve null, el lead no tiene negocio y su etapa ya es la del evento, se encola igual `negocio` con la etapa del evento (la clave lo hace idempotente). (4) Lead nuevo: el negocio se encola justo después del alta (es la que da el id). (5) Baja de rev-codigo: `OFERTAS_SAAS` tipado como `Exclude<Oferta, "diagnostico">` en vez de `string`. Pasos renumerados 7 y 8 |
| `src/lib/correos/secuencia-escritura.ts` | M | Baja de rev-codigo: comentario de `salidaSe` «Ninguno de los tres» → «Ninguno» (ahora son cuatro tipos) |

Archivos de vueltas anteriores sin cambios en esta vuelta: `src/app/api/conversion/route.ts`, `src/lib/firma.ts`. Ningún test del candado tocado.

## Criterios → test que lo cubre
Corrida: `TZ=UTC pnpm exec vitest run src/lib/conversion.test.ts src/lib/firma.test.ts src/lib/correos/secuencia-escritura.test.ts src/lib/enlaces-saas.test.ts` → 4 archivos, 64 casos en verde.
- RF-55 · S5 (RN-16), caso (a) → `src/lib/conversion.test.ts` › «RF-55 · S5 · si la cola falla, la etapa no se escribe y el reintento encola mover el negocio», verde.
- RF-55 · S5 (RN-16), caso (b) → `src/lib/conversion.test.ts` › «RF-55 · S5 · el reintento de un lead recién creado, ya en su etapa y sin negocio, lo encola», verde.
- RF-55 · C1, C2, C3, C5 a C22 → `src/lib/conversion.test.ts` › «RF-55 · Cn · …» (un caso por Cn), verdes (C12, C14, C15, C16 y C18 incluidos).
- RF-55 · C4 → `src/lib/firma.test.ts` › «RF-55 · C4 · la tolerancia compartida no cambia», verde.
- RF-55 · C22 (complemento) → `grep -rn "NEXT_PUBLIC_CONVERSION" src` sin salida.
- RF-55 · C23 → `src/lib/correos/secuencia-escritura.test.ts` › «RF-55 · C23 · convertido saca de SE solo a un activo», verde.
- RN-21 · C1 → `src/lib/enlaces-saas.test.ts` › «RN-21 · C1 · nunca el email», verde.
- RN-21 · C2 a C6 → `src/lib/conversion.test.ts` › «RN-21 · Cn · …», verdes; C2 además con
  `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` sin salida y código 1.
- RN-21 · C7 → `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` vacío.

Además: `pnpm typecheck` sin errores; `eslint` de los 2 archivos con 0 errores (1 aviso previo, `_ahora` en
`secuencia-escritura.ts:257`, ajeno al bloque); `pnpm test` completo 47 archivos y 568 casos en verde;
`node scripts/fabrica/base-vigente.mjs revisar --spec …/01-spec.md` → 0 («SIN PLANTILLAS»);
`node scripts/fabrica/alcance.mjs verificar 125` → CE1 a CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 2)
- [rev-codigo] `conversion.ts:274-311` encolar antes del `PATCH` → hecho: en el lead existente, `encolarNegocio` corre antes del `PATCH` de etapa y, si falla, responde 502 (`paso: "negocio"`) sin escribir la etapa. Sin etapa aprobada y fuera del caso de reintento (C12, C14) no se encola. Lo prueba S5 (a).
- [rev-codigo] `conversion.ts:300` reintento del lead creado por un intento anterior → hecho: `reintentoSinNegocio = etapaEscrita === null && !crmNegocioId && etapa === etapaEvento` encola `negocio` con clave `negocio:<id>` y carga `{ etapa: etapaEvento }` (como `calendly-webhook.ts:288-297`); en `cuenta_cancelada`, `encolarNegocio` no crea nada. Lo prueba S5 (b). Anotado en Desvíos.
- [probador-rojo] caso de reintento → lo escribió la etapa 2 en esta vuelta; los dos casos pasan de rojo a verde.
- Bajas de rev-codigo no listadas como pendientes: atendidas la del tipo de `OFERTAS_SAAS` y la del comentario de `salidaSe`; la de `claveNegocio(leadId)` compartida queda para el bloque de integración (la spec prohíbe tocar `salidas.ts` y la clave de Calendly en este bloque).

## Desvíos
- **Reencolar `negocio` sin cambio de etapa** (decisión del aprobador, vuelta 1): §3 NO de la spec RF-55 dice «crear el negocio para un lead cuya etapa no cambió». Se encola igual cuando el lead no tiene negocio y ya está en la etapa del evento, porque esa etapa la escribió un intento anterior de esta misma conversión que respondió 502 (S5, S9, RN-16). La clave `negocio:<id>` evita el duplicado. Efecto lateral aceptado: un segundo `cuenta_creada` (otro `idExterno`) de un lead que ya está en `prueba` y sin `crm_negocio_id` también encola `negocio:<id>`; si esa salida ya existía, no se crea otra.
- Orden nuevo en el lead existente: cola del negocio → `PATCH` de etapa → `PATCH` de plan → secuencia → `conversiones`. Si el `PATCH` de etapa falla después de encolar, el reintento vuelve a encolar con la misma clave (no se duplica) y escribe la etapa.
- Las decisiones menores de la vuelta 1 siguen igual (token `saas` solo si es uuid, 502 si el lead desaparece entre lecturas, sin `aplicarSalidaSe` al lead nuevo, `saas_plan` en el alta, `plan` en `conversiones`, logs `conversion_registrada` / `conversion_repetida`).

## Notas fuera de alcance (FA-128)
- `claveNegocio(leadId)` exportada junto a `encolarSalida` y usada por `conversion.ts` y `calendly-webhook.ts` (baja de rev-codigo): para el bloque de integración.
- Borde de seguridad (baja de rev-seguridad): token `saas` reenviado a otra persona → decisión de producto de Sergio, no se toca aquí.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
