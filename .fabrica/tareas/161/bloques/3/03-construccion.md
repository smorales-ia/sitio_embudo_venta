# Construcción · tarea 161 · bloque 3/5 (RF-94) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/salud.ts | A | `PROPIEDADES_CRM` (28 de §2.1.1), `crearCacheSalud`, `estadoConfiguracion`, `respuestaSalud`. Booleanos con `trim()` (y `leerConfigSupabase` para `supabase`); `calendly_webhook` por `GET users/me` + `GET webhook_subscriptions` (`organization`, `user`, `scope=user`, `count=100`), `suscrito` solo con `callback_url` = `urlSitio(env)/api/calendly` y `state: "active"`; `crm_propiedades` por `crearProveedorCrm(env)` → `propiedadesFaltantes`, filtrado a `PROPIEDADES_CRM`. Caché de 24 h por campo (guarda la promesa, también `no_verificable`); `sin_token` y «sin dirección» / «CRM sin el método» se calculan antes de la caché y no llaman a nada. `signal` con `AbortSignal.timeout(8_000)`. No nombra el host del CRM ni la variable que lo elige (guardia C7 y C9) |
| src/app/api/salud/route.ts | M | responde con `respuestaSalud(process.env)`; `connection()` y `Cache-Control: no-store` quedan |
| src/lib/proveedores/crm.ts | M | método opcional `propiedadesFaltantes?(nombres)` en `ProveedorCrm` |
| src/lib/proveedores/hubspot-crm.ts | M | implementa `propiedadesFaltantes` con `GET /crm/v3/properties/contacts` por el `pedir` existente (errores sin token). `pedir` suma un parámetro opcional de espera (por defecto los 10 s de siempre) para que esta lectura use 8 s, como pide §3 «Espera acotada» |
| docs/guias/tus-pasos.md | M | §2a: `crm.schemas.contacts.read` en la lista de permisos, para qué sirve (RF-94) y el paso de Sergio con su botón exacto (RO-05) |

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run src/lib/salud.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/supabase.test.ts` → 4 archivos, 75 de 75. Suite completa `pnpm exec vitest run` → 70 archivos, 908 de 908. `pnpm typecheck` y `eslint` sobre los archivos tocados, sin errores.
- C1 → src/lib/salud.test.ts › «C1 · un booleano por variable: con valor es true»
- C2 → src/lib/salud.test.ts › «C2 · sin valor o solo espacios es false y sin token no llama a nada»
- C3 → src/lib/salud.test.ts › «C3 · la respuesta no contiene ningún valor de variable: busca cada secreto ficticio y falla si aparece»
- C4 → src/lib/salud.test.ts › «C4 · con token responde completas»
- C5 → src/lib/salud.test.ts › «C5 · con token responde la lista de las que faltan»
- C6 → src/lib/salud.test.ts › «C6 · si el CRM no responde dice no_verificable y el resto no cambia»
- C7 → src/lib/salud.test.ts › «C7 · un CRM elegido que no lee propiedades dice no_verificable»
- C8 → src/lib/salud.test.ts › «C8 · con la suscripción activa del propio dominio dice suscrito»
- C9 → src/lib/salud.test.ts › «C9 · sin una suscripción activa del propio dominio dice no_suscrito y no crea nada»
- C10 → src/lib/salud.test.ts › «C10 · sin token dice sin_token»
- C11 → src/lib/salud.test.ts › «C11 · si Calendly no responde dice no_verificable y el resto no cambia»
- C12 → src/lib/salud.test.ts › «C12 · sin dirección propia no se puede comparar y dice no_verificable»
- C13 → src/lib/salud.test.ts › «C13 · la lectura se guarda un día y a las 24 horas se repite»
- C14 → src/lib/salud.test.ts › «C14 · sin token dice sin_token aunque haya una lectura guardada»
- C15 → src/lib/salud.test.ts › «C15 · salud conserva su status y su cuerpo y suma configuracion»
- C16 → src/lib/proveedores/hubspot-crm.test.ts › «C16 · propiedadesFaltantes lee las propiedades de contactos sin exponer el token»
- C17 → src/lib/salud.test.ts › «C17 · la lista de propiedades es la de §2.1.1»
- C18 → `pnpm exec vitest run src/lib/n8n-sin-negocio.test.ts`: verde (dentro de la corrida de arriba)
- C19 → Grep `crm\.schemas\.contacts\.read` en `docs/guias/tus-pasos.md`: líneas 25, 27 y 28; `### 2b.` en la línea 33

`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/161/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de la spec. Dos decisiones de construcción dentro del alcance: (1) «sin dirección propia» y «CRM elegido sin `propiedadesFaltantes`» se responden `no_verificable` antes de mirar la caché, porque no son una lectura y no llaman a nada (igual que `sin_token`); (2) la caché guarda la promesa, así dos peticiones simultáneas no duplican la lectura.

## Notas fuera de alcance (FA-128, no aplicadas)
- RO-05 pide sumar `crm.schemas.contacts.read` también a la skill `plataforma-datos` §Token y ambientes: vive en `.claude/` (candado). Paso de Sergio, como dice la spec §3 NO y §6.
- Paso de Sergio para `production`: `https://app.hubspot.com/service-keys/52065410` → abrir `Embudo iapro` → **Editar** → marcar `crm.schemas.contacts.read` → **Guardar**. Sin él, `crm_propiedades` dice `no_verificable` y nada se rompe.
- La fila «Chequeo de salud `GET /api/salud`» de `docs/brain/INDICE.md` sigue apuntando solo a `estadoSalud` en `src/lib/supabase.ts`; ahora la respuesta la arma `src/lib/salud.ts`. La spec deja el INDICE fuera del alcance: queda para el bloque de integración o el bibliotecario.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
