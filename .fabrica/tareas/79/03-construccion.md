# Construcción · tarea 79 · vuelta 2
Estado: LISTA

BLOQUEADO: el candado del constructor niega los dos tests del pendiente 1 (`src/lib/proveedores/elegir.test.ts` y
`src/lib/salidas.test.ts`: la tarea 79 no tiene `02-pruebas.md`, así que para el candado **todo** test está bajo
candado) y las tres skills del pendiente 2 (`.claude/**`). No se rodea: queda para `<responsable>` o para el director.

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/proveedores/elegir.ts | M | `DependenciasCrm` suma `logger?: Pick<Console, "error">` (opcional, por defecto `undefined`); con la herramienta elegida sin su token se registra una vez `{"evento":"crm_sin_token","proveedor":"hubspot"}` antes del `return null`. Con `ninguno` no se registra nada |
| src/app/api/salidas/pendientes/route.ts | M | `crearProveedorCrm(process.env, { logger: console })`: el llamador inyecta el logger, igual que `salidas.ts` con `salidas_sin_config` |
| src/lib/proveedores/elegir.test.ts | — | **No escrito: candado.** Texto propuesto en el informe de la vuelta (caso `C5 · …`) |
| src/lib/salidas.test.ts | — | **No escrito: candado.** Texto propuesto en el informe de la vuelta (caso `C6 · …`) |
| .claude/skills/plataforma-datos/SKILL.md | — | **No escrito: candado** (`.claude/**`). Texto exacto en el informe |
| .claude/skills/stack-app/SKILL.md | — | **No escrito: candado** (`.claude/**`). Texto exacto en el informe |
| .claude/skills/plataforma-automatizacion/SKILL.md | — | **No escrito: candado** (`.claude/**`). Texto exacto en el informe |

## Criterios → test que lo cubre
- C5 (sin token queda constancia una vez, sin el valor del token; con `ninguno` no se registra) → el caso
  `C5 · sin token queda constancia una vez (sin el valor del token) y con ninguno no se registra nada` de
  `src/lib/proveedores/elegir.test.ts` **no se pudo escribir**: el candado lo niega. El comportamiento está
  construido y verificado a mano por typecheck y por la suite completa, pero **sin test propio**.
- C6 (punta a punta con `crm: crearProveedorCrm({})`) → mismo bloqueo en `src/lib/salidas.test.ts`.
- Lo que sí quedó cubierto por los tests que ya existen: C1/C2 de `elegir.test.ts` (sin token no hay adaptador; con
  token sí) y C3 de `salidas.test.ts` (la salida espera `pendiente`). El aprobador tiene razón: ninguno de esos tres
  distingue el cambio de esta vuelta, por eso hacían falta C5 y C6.

## Pendientes del aprobador (vuelta 2 o 3)
- **Pendiente 1 · código:** atendido. `elegir.ts` registra `crm_sin_token` solo cuando la herramienta elegida tiene
  adaptador y le falta el token; con `CRM_PROVEEDOR=ninguno` no registra nada; sin `logger` no registra y no rompe
  (`deps.logger?.error`). `route.ts` inyecta `console`. El log lleva solo `evento` y `proveedor`: ni el valor del
  token, ni email, ni teléfono.
- **Pendiente 1 · tests (C5 y C6):** BLOQUEADO por el candado. Causa exacta del hook: «es un test de la etapa 2 (bajo
  candado: la tarea 79 no tiene una lista de tests legible en 02-pruebas.md)». Como la tarea no pasó por
  `probador-rojo`, `testsDeEtapa2` devuelve `todos: true` y cierra cualquier `*.test.ts`.
- **Pendiente 2 · tres skills:** BLOQUEADO por el candado (`.claude/**` es ruta fija y no hay llave de tanda:
  `.fabrica/llave.json` no existe). Los tres textos exactos están en el informe de la vuelta.

## Desvíos
- Ningún desvío de diseño: el campo, el evento, la condición y el punto de inyección son los que pidió el director.
- Desvío de alcance por el candado: 5 de los 7 archivos previstos no se tocaron. Nada se rodeó con un script, un
  heredoc ni `sed -i`.
- No se tocó `src/lib/proveedores/hubspot-crm.ts` (RF-43 · C8 sigue en pie) ni `factory.config.json`.

## Verificación
- `pnpm exec vitest run src/lib/proveedores src/lib/salidas.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/integracion-cerebro.test.ts`
  → 6 archivos, 63 tests, verde (incluida la guardia C7 de RN-15).
- `pnpm typecheck` → 0.
- `TZ=UTC pnpm test` → 36 archivos, 405 tests, verde.
- `pnpm run brain:check` → ERRORES (0) · AVISOS (42), idénticos a la vuelta 1 (ninguna skill se tocó).
- `pnpm lint` → 0 errores, 20 avisos previos (ninguno en los archivos tocados).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno mal escrito. Sí falta: el C3 de `src/lib/salidas.test.ts` pasa igual sin el cambio de la vuelta 1 (duplica
  al C11), tal como dijo el aprobador; su reemplazo (C6, con `crm: crearProveedorCrm({})`) está bloqueado por el candado.
