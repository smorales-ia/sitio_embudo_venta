# Pruebas · tarea 125 · bloque 3/3 «integración» (INT-1) · vuelta 0

## Resultado: no hay rojo, y es lo esperado
INT-1 no agrega comportamiento (spec §1): une lo que construyeron los bloques 1 y 2. Los 7 casos nuevos **pasan en la
primera corrida** contra el código actual. No hay nada que el constructor tenga que escribir: el único archivo de §4 es
este test. No se comprobó por mutación que los casos se pongan rojos al romper el código (el candado bloqueó la copia
de `src/` que se intentó para hacerlo, y no se buscó otra vía). Las aserciones de ausencia llevan su gemelo de presencia.

## Cn → test
Archivo de todos: `src/lib/integracion-conversion.test.ts`.

| Cn | Nombre del caso | Falla con |
|---|---|---|
| INT-1 · C1 | `INT-1 · C1 · del botón del correo al SaaS y de vuelta por el token` | no falla (ya construido) |
| INT-1 · C2 | `INT-1 · C2 · la venta recorre prueba, cliente y perdido, y el negocio se mueve una vez por etapa` | no falla (ya construido) |
| INT-1 · C3 | `INT-1 · C3 · la visita sin lead se une por email o crea el lead con su negocio, y sin privacidad no guarda nada` | no falla (ya construido) |
| INT-1 · C4 | `INT-1 · C4 · cada puerta exige su secreto y el token saas solo sirve para la conversión` | no falla (ya construido) |
| INT-1 · C5 | `INT-1 · C5 · el correo con el botón al SaaS sale armado para Brevo y la conversión no dispara correos` | no falla (ya construido) |
| INT-1 · C6 | `INT-1 · C6 · con Supabase o el CRM caídos la conversión se completa sin duplicar` | no falla (ya construido) |
| INT-1 · C7 | `INT-1 · C7 · quien convierte tras se-e3 sigue terminado y su negocio nace en prueba` | no falla (ya construido) |

## Corridas
```
pnpm exec vitest run src/lib/integracion-conversion.test.ts
```
1 archivo, **7 pasados, 0 fallidos**.

`pnpm typecheck` sin errores; `pnpm exec eslint src/lib/integracion-conversion.test.ts` sin avisos.

## Cn sin test
- **INT-1 · C8:** mide la suite y el diff de la rama; son los tres comandos de la spec. Corridos en esta etapa:
  - `pnpm vitest run` con la lista exacta de C8: 20 archivos, **310 pasados, 0 fallidos**.
  - `git diff origin/dev...HEAD -- <las cuatro redes de C8> ':(exclude).fabrica'`: sin salida.
  - `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' 'content/legal' ':(exclude).fabrica'`:
    sin salida.

## Candado (el constructor no puede editarlos)
- `src/lib/integracion-conversion.test.ts`
