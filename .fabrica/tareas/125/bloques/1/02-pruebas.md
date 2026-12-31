# Pruebas · tarea 125 · bloque 1/3 «enlace con token saas» (RF-54) · vuelta 0

## Cn → test

| Cn | Archivo de test | Caso | Falla con (hoy) |
|---|---|---|---|
| C1 | `src/lib/enlaces-saas.test.ts` | `C1 · lleva token y UTM, nunca el email` | `TypeError: enlaceEntradaSaas is not a function` |
| C2 | `src/lib/enlaces-saas.test.ts` | `C2 · nunca el email: un token sin forma de token no entra` | `TypeError: enlaceEntradaSaas is not a function` |
| C3 | `src/lib/enlaces-saas.test.ts` | `C3 · sin lead no lleva l` | `TypeError: enlaceEntradaSaas is not a function` |
| C4 | `src/lib/enlaces-saas.test.ts` | `C4 · el token se verifica con el propósito saas y no con el de agendar` | `expected [ 'agendar', 'baja' ] to deeply equal [ 'agendar', 'baja', 'saas' ]` |
| C5 | `src/lib/correos/secuencia-escritura.test.ts` | `RF-54 · C5 · el botón al SaaS de SE lleva el token saas` | el texto de `se-e3` trae `crear-cuenta?origen=embudo&utm_source=email…` sin `l=` |
| C8 | `src/lib/enlaces-saas.test.ts` | `C8 · el descarte va al enlace de entrada con utm_content=escritura-descarte` | `href` recibido: `https://saas.ejemplo.cl/crear-cuenta` |
| C8 | `src/lib/ofertas/escritura.test.ts` (actualizado) | `C8 · no es el momento lleva a la prueba gratis` | `href` recibido: `https://juridico.iapro.cl/crear-cuenta` |
| C9 | `src/lib/enlaces-saas.test.ts` | `C9 · gracias va al enlace de entrada con utm_content=escritura-gracias` | `href` recibido: `https://saas.ejemplo.cl` |
| C9 | `src/lib/escritura.test.ts` (actualizado) | `C6 · el botón de prueba va a la URL del SaaS` | `href` recibido: `https://saas.ejemplo.cl` |

Además, en `secuencia-escritura.test.ts` el caso de la tanda C se renombró de `C12 · botón al SaaS sin token y caso solo
confirmado` a `C12 · botón al SaaS sin datos personales y caso solo confirmado`: ya no exige la ausencia de `l=` ni la
URL sin token; conserva «ningún dato personal en la URL», el `utm_content` de cada correo y el caso solo confirmado.
Pasa hoy y debe seguir pasando.

## Corrida
Comando:

```
pnpm exec vitest run src/lib/enlaces-saas.test.ts src/lib/correos/secuencia-escritura.test.ts src/lib/ofertas/escritura.test.ts src/lib/escritura.test.ts src/lib/integracion-escritura.test.ts
```

Resumen: 95 casos, **86 pasados y 9 fallidos** (4 archivos en rojo, 1 en verde: `integracion-escritura.test.ts`, sin
cambios).

`pnpm typecheck`: falla solo en `secuencia-escritura.test.ts` y `enlaces-saas.test.ts`, por lo que falta construir
(`TS2305` sin el export `enlaceEntradaSaas`; `TS2345` porque `"saas"` aún no es un `UsoToken`). Se van al construir.

## Cn sin test propio
- **C6:** es una propiedad del texto de los archivos, no de su salida. Se verifica con
  `grep -nE "node:crypto|@/lib/email/token|N8N_HMAC_SECRET|process\.env\.N8N" src/lib/enlaces-saas.ts src/lib/ofertas/escritura.ts src/lib/escritura-gracias.ts`
  (no debe imprimir nada; hoy no imprime nada) y con `integracion-escritura.test.ts` › «C5 · ninguna pieza del navegador
  importa el servidor ni lee un secreto» (existente, en verde).
- **C7:** lo cubre `integracion-escritura.test.ts` › «C15 · los tres botones de prueba gratis usan la misma URL del SaaS
  sin datos personales» (existente, sin cambios, en verde).

## Candado (el constructor no puede editarlos)
- `src/lib/enlaces-saas.test.ts` (nuevo)
- `src/lib/correos/secuencia-escritura.test.ts`
- `src/lib/ofertas/escritura.test.ts`
- `src/lib/escritura.test.ts`
