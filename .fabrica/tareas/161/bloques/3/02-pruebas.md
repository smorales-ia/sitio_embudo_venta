# Pruebas en rojo · tarea 161 · bloque 3/5 (RF-94)

## Criterio → test
Los casos de `src/lib/salud.test.ts` van en `describe("configuracion de la salud (RF-94)")` y cada nombre es el de la
spec. Mientras `src/lib/salud.ts` no exista (lo crea la spec), los 16 fallan con el mismo mensaje.

| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | src/lib/salud.test.ts | «C1 · un booleano por variable: con valor es true» | `Cannot find package '@/lib/salud'` |
| C2 | src/lib/salud.test.ts | «C2 · sin valor o solo espacios es false y sin token no llama a nada» | igual |
| C3 | src/lib/salud.test.ts | «C3 · la respuesta no contiene ningún valor de variable: busca cada secreto ficticio y falla si aparece» | igual |
| C4 | src/lib/salud.test.ts | «C4 · con token responde completas» | igual |
| C5 | src/lib/salud.test.ts | «C5 · con token responde la lista de las que faltan» | igual |
| C6 | src/lib/salud.test.ts | «C6 · si el CRM no responde dice no_verificable y el resto no cambia» | igual |
| C7 | src/lib/salud.test.ts | «C7 · un CRM elegido que no lee propiedades dice no_verificable» | igual |
| C8 | src/lib/salud.test.ts | «C8 · con la suscripción activa del propio dominio dice suscrito» | igual |
| C9 | src/lib/salud.test.ts | «C9 · sin una suscripción activa del propio dominio dice no_suscrito y no crea nada» | igual |
| C10 | src/lib/salud.test.ts | «C10 · sin token dice sin_token» | igual |
| C11 | src/lib/salud.test.ts | «C11 · si Calendly no responde dice no_verificable y el resto no cambia» | igual |
| C12 | src/lib/salud.test.ts | «C12 · sin dirección propia no se puede comparar y dice no_verificable» | igual |
| C13 | src/lib/salud.test.ts | «C13 · la lectura se guarda un día y a las 24 horas se repite» | igual |
| C14 | src/lib/salud.test.ts | «C14 · sin token dice sin_token aunque haya una lectura guardada» | igual |
| C15 | src/lib/salud.test.ts | «C15 · salud conserva su status y su cuerpo y suma configuracion» | igual |
| C16 | src/lib/proveedores/hubspot-crm.test.ts | «C16 · propiedadesFaltantes lee las propiedades de contactos sin exponer el token» | `expected 'undefined' to be 'function'` |
| C17 | src/lib/salud.test.ts | «C17 · la lista de propiedades es la de §2.1.1» | `Cannot find package '@/lib/salud'` |

## Comando corrido
`pnpm exec vitest run src/lib/salud.test.ts src/lib/proveedores/hubspot-crm.test.ts` → 25 pasados · 17 fallidos (los
17 casos nuevos; los que ya existían siguen en verde).

`pnpm typecheck` → sin errores. `pnpm exec eslint` sobre los dos archivos → sin errores.

**Las pruebas se pueden cumplir:** en una copia desechable fuera del repo, con una implementación de referencia,
`salud.test.ts`, `hubspot-crm.test.ts` y `supabase.test.ts` dieron 64 de 64 en verde. Esa copia no es parte del cambio.

## Criterios sin test
- C18 · `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` · es la guardia que ya existe. Hoy pasa; tiene que seguir así.
- C19 · Grep `crm\.schemas\.contacts\.read` en `docs/guias/tus-pasos.md` (línea anterior a `### 2b.`) · es documentación.
  Hoy no aparece.

## Notas para el constructor
- La prueba importa `@/lib/salud` por ruta en tiempo de ejecución y declara ella los tipos de la spec §3: el typecheck
  no compara esas firmas, las pruebas sí las ejercitan.
- En `hubspot-crm.test.ts`, el caso «C15 · no crea propiedades» que ya existía prohíbe `/crm/v3/properties` en las
  llamadas de sus escenarios: C16 usa su propio `fetch` y no le afecta.

## Candado (el constructor no puede editarlos)
- src/lib/salud.test.ts
- src/lib/proveedores/hubspot-crm.test.ts
