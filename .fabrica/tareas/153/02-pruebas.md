# Pruebas en rojo · #153 · bloque 1/5 · RN-27

## Cn → test → falla con

Archivos: **S** = `src/lib/correos/secuencia-diagnostico.test.ts` · **E** = `src/content/email-campana.test.ts`.
Cada caso se llama `RN-27 · Cn · …`.

| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | S | sin la casilla, la baja se queda | en verde hoy (guarda de lo que ya pasa) |
| C2 | S | ningún correo para quien está en baja | en verde hoy (guarda, con gemelo de presencia) |
| C3 | S | con la casilla marcada otra vez sale de la baja | `(a) pasada la ventana: expected null to strictly equal { correo_secuencia: 's3', … }` |
| C4 | S | rebote, queja, convertido y SE no cambian | en verde hoy (guarda) |
| C5 | S | la pasada de segmentos guarda la vuelta | `expected [] to have a length of 1 but got +0` (no hay PATCH) |
| C6 | S | el celular nunca va en un correo | en verde hoy (guarda; incluye el grep de la spec leyendo los 3 archivos) |
| C7 | E | los textos de S3 están tal cual en el diseño §6.4 y §6.5 | `armarInvitacionS3 is not a function` |
| C8 | E | la invitación bimestral de S3 | `armarInvitacionS3 is not a function` |
| C9 | E | el quincenal de S3 no lleva botón de agenda | `armarQuincenalS3 is not a function` |
| C10 | E | el caso sin confirmar no sale y la rotación vuelve a empezar | `contenidoS3 is not a function` |
| C11 | E | todo proceso tiene su correo quincenal | `Cannot convert undefined or null to object` (no existe `CATALOGO_S3`) |
| C12 | E | escape del HTML, sin exclamaciones ni marcadores | `armarInvitacionS3 is not a function` |
| C13 | E | la rotación general, igual para todos | `contenidoS3 is not a function` |

## Interfaz que fijan las pruebas (la spec no nombra los exports)

En `src/content/email-campana.ts`:

- `type CasoS3 = { asunto: string; caso: string; idea: string; confirmado: boolean }`
- `CATALOGO_S3: Record<Proceso, CasoS3[]>` (las 6 claves de `PROCESOS`; hoy vacías, P1)
- `contenidoS3(n: number, proceso: Proceso | undefined, catalogo = CATALOGO_S3)` → `{ asunto, caso, idea, … }`,
  con `n` desde 0. El genérico devuelve `asunto` y `caso` del correo 2 genérico de S1; el prefijo «Una idea mientras
  tanto:» sale en negrita al armar (`<strong>…</strong>` en el HTML, seguido de la frase en el texto).
- `armarQuincenalS3(contenido: { asunto: string; caso: string; idea: string }, d: DatosCorreo): CorreoArmado` (debe
  aceptar tanto lo que devuelve `contenidoS3` como un objeto con solo esas tres claves).
- `armarInvitacionS3(d: DatosCorreo): CorreoArmado`

Formato del texto que se asume, igual que S2: bloques separados por línea en blanco, firma `Equipo iapro` como bloque
propio y el botón como `Elegir mi hora: <enlace>`. En la invitación hay exactamente dos párrafos y el botón entre el
saludo y la firma.

`CambioSegmento` debe admitir `correo_estado: null` (C3, C5: comparación estricta del cambio).

## Comando y resumen

`pnpm exec vitest run src/lib/correos/secuencia-diagnostico.test.ts src/content/email-campana.test.ts`
→ 47 pruebas: **38 pasadas, 9 fallidas** (C3, C5, C7 a C13). Las anteriores de ambos archivos siguen en verde.

`pnpm typecheck` → rojo solo en `email-campana.test.ts`: `TS2305` por los 5 exports que aún no existen y los
`TS7006`/`TS18046` que se derivan de ellos. `secuencia-diagnostico.test.ts` no tiene errores de tipos.
`pnpm exec eslint` de los dos archivos: sin avisos.

## Cn sin test

Ninguno. C6 pide además el comando `grep -nE "telefono|celular" …` (mide el código): hoy no imprime nada.

## Vuelta 2 · pendiente del aprobador

`src/lib/correos/segmentos.test.ts` › «RN-24 · C15 · nadie revive y la regla no usa la red»: `"baja"` sale de la
lista (queda `rebote`, `queja`, `convertido`), con un comentario que remite a RN-27 · C1, C3 y C4. No es un rojo
nuevo: ajusta una aserción anterior que RN-27 · C3 contradice (el gate de la vuelta 1 falló con `baja: expected 's2'
to be null`). El código no cambia.

`pnpm exec vitest run src/lib/correos/segmentos.test.ts src/lib/correos/secuencia-diagnostico.test.ts
src/content/email-campana.test.ts` → **84 pasadas, 0 fallidas**. `pnpm typecheck` en verde; eslint del archivo sin
avisos.

Falta, fuera de mi alcance: `segmentos.test.ts` no está en §4 de `01-spec-RN-27.md` ni de `01-spec.md`. CE1 lee solo
el diff ya commiteado, así que su OK de hoy no cubre este cambio: al commitearlo fallará si §4 no lo trae.

## Vuelta 3 · pendiente del aprobador

| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| C14 | S | quien vuelve dentro de los 7 días retoma S1 donde iba | `expected [ 'secuencia:…027:s1-e1' ]` en vez de `…:s1-e4` |

El caso cubre: paso 3 y espera cumplida → `s1-e4` (PATCH sin `correo_clics` ni `interes`); una hora antes de
`ESPERA_DIAS_S1[4]` → nada; secuencia completa (`TOTAL_CORREOS_S1`) → nada.

`pnpm exec vitest run src/lib/correos/secuencia-diagnostico.test.ts src/lib/correos/segmentos.test.ts
src/content/email-campana.test.ts` → **84 pasadas, 1 fallida** (C14). `pnpm typecheck` en verde; eslint sin avisos.

La spec todavía no lo recoge: `01-spec.md` y `01-spec-RN-27.md` no traen C14, `secuencia-diagnostico.ts` no está en
su §4 (el «Alcance NO» lo excluye) y S1/P3 dicen lo contrario («desde el correo 1»). Gana la skill
`plataforma-automatizacion`: la clave `secuencia:<lead>:s1-e<n>` es idempotente y repetir `s1-e1` no manda nada. Antes
de construir hay que actualizar la spec (primer pendiente de `06-aprobacion.json`).

## Candado

- `src/lib/correos/secuencia-diagnostico.test.ts`
- `src/content/email-campana.test.ts`
- `src/lib/correos/segmentos.test.ts` (vuelta 2)
