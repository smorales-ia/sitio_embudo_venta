# Pruebas en rojo · tarea 161 · bloque 4/5 (RF-95)

## Criterio → test
Mientras los módulos que crea la spec no existan, cada caso falla al importarlos. En C1 a C3 y C5 a C9 vitest lo
muestra como `promise rejected "Error: Cannot find package …" instead of resolving`.

| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | src/lib/calendly-suscripcion.test.ts | «C1 · con la suscripción puesta no crea otra y registra calendly_webhook_ok» | `Cannot find package '@/lib/calendly-suscripcion'` |
| C2 | src/lib/calendly-suscripcion.test.ts | «C2 · sin ella y con token la crea una sola vez con el cuerpo del script» | igual |
| C3 | src/lib/calendly-suscripcion.test.ts | «C3 · comprueba de nuevo antes de crear» | igual |
| C4 | src/lib/calendly-suscripcion.test.ts | «C4 · sin ella y con token la crea una sola vez aunque arranquen dos» | igual |
| C5 | src/lib/calendly-suscripcion.test.ts | «C5 · una suscripción desactivada no se toca ni se duplica» | igual |
| C6 | src/lib/calendly-suscripcion.test.ts | «C6 · sin token no llama a Calendly» | igual |
| C7 | src/lib/calendly-suscripcion.test.ts | «C7 · la dirección es la del propio dominio y con https» | igual |
| C8 | src/lib/calendly-suscripcion.test.ts | «C8 · un error queda registrado sin el token y no se reintenta» | igual |
| C9 | src/lib/calendly-suscripcion.test.ts | «C9 · no hay guardia por ambiente» | igual |
| C10 | src/lib/calendly-suscripcion.test.ts | «C10 · solo habla con la API de Calendly y nunca borra» | igual |
| C11 | src/instrumentation.test.ts | «C11 · al arrancar lanza la suscripción sin frenar el arranque» | `Cannot find package '@/instrumentation'` |
| C12 | src/instrumentation.test.ts | «C12 · ni en el build ni en edge llama a Calendly» | igual |

## Comando corrido
`pnpm exec vitest run src/lib/calendly-suscripcion.test.ts src/instrumentation.test.ts src/lib/calendly-suscribir.test.ts`
→ 2 pasados · 12 fallidos (los 12 casos nuevos; los 2 del script, C27 y C28, en verde).

`pnpm typecheck` → sin errores. `pnpm exec eslint` sobre los dos archivos nuevos → sin errores.

**Las pruebas se pueden cumplir:** en una copia desechable fuera del repo, con una implementación de referencia, los
12 casos dieron 12 de 12 en verde. Esa copia no es parte del cambio.

## Criterios sin test
Son comandos de la spec; no se prueban con vitest.
- C13 · los cuatro `grep` sobre `README.md` · es documentación. Hoy `grep -c "no la app"` da 1 y
  `grep -c "calendly_webhook_sin_token"` da 0 (en rojo).
- C14 · `git diff origin/dev...HEAD --stat -- src/lib/calendly-suscribir.test.ts ':(exclude).fabrica'` y
  `pnpm vitest run src/lib/calendly-suscribir.test.ts` · es la prueba que ya existe. Hoy pasa; tiene que seguir así.
- C15 · el `grep -nE` de la spec sobre `src/lib/calendly-suscripcion.ts` y `src/instrumentation.ts` · revisa texto de
  archivos que todavía no existen.

## Notas para el constructor
- Las pruebas importan `@/lib/calendly-suscripcion` y `@/instrumentation` por ruta en tiempo de ejecución y declaran
  ellas la firma de la spec §3: el typecheck no la compara, las pruebas sí la ejercitan.
- C15 busca las palabras en todo el archivo, comentarios incluidos.
- `suscribirWebhookCalendly` del script lanza un `Error` con el cuerpo de la respuesta en el mensaje y sin `status`
  aparte. C8 pide `paso` y `status` en el registro, y C4 que un 409 no sea error.
- C4 prueba además un 409 con el listado siempre vacío.

## Candado (el constructor no puede editarlos)
- src/lib/calendly-suscripcion.test.ts
- src/instrumentation.test.ts
