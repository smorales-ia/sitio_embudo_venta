# Pruebas · tarea 161 · bloque 1/5 (RF-93) · vuelta 0

Estado: ROJO CONFIRMADO

## Cn → test

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/proveedores/espejo.test.ts` | `C1 · con espejo y dirección https las llamadas van a la función` | `crearProveedorCrm con CRM_PROVEEDOR=espejo: expected null not to be null` |
| C2 | `src/lib/proveedores/espejo.test.ts` | `contrato CRM · espejo` (5 casos de `contrato.test-kit.ts`) | igual que C1, en los cinco |
| C3 | `src/lib/proveedores/espejo.test.ts` | `C3 · el cuerpo es idéntico al que iría a HubSpot` | igual que C1 |
| C4 | `src/lib/proveedores/espejo.test.ts` | `C4 · los negocios llevan la misma ruta y el mismo cuerpo que en HubSpot` | igual que C1 |
| C5 | `src/lib/proveedores/espejo.test.ts` | `C5 · sin la variable el proveedor sigue siendo hubspot` | pasa hoy: guarda de regresión, debe seguir pasando |
| C6 | `src/lib/proveedores/espejo.test.ts` | `C6 · una dirección sin https se ignora y queda registrada` | `expected [] to deeply equal [ Array(1) ]` (no se registra `crm_espejo_invalido`) |
| C7 | `src/lib/proveedores/espejo.test.ts` | `C7 · el token de HubSpot nunca viaja al espejo` | igual que C1 |
| C8 | `src/lib/proveedores/espejo.test.ts` | `C8 · el espejo no ofrece el estado de S1` | igual que C1 |
| C10 a C15 | `src/lib/proveedores/espejo-funcion.test.ts` | `C10 · …` a `C15 · …` (nombres literales de la spec) | `Cannot find module '…/supabase/functions/hubspot-espejo/index.ts'` (lo crea la spec) |
| C16 | `src/lib/proveedores/espejo-funcion.test.ts` | `C16 · la función se importa sin Deno y sin abrir un servidor` | igual que C10 |
| C17 | `src/lib/replica-migracion.test.ts` | `C17 · hubspot_espejo guarda cada llamada con RLS activo` | `create table public.hubspot_espejo: expected '' not to be ''` |
| C18 | `src/lib/replica-migracion.test.ts` | `C18 · las tablas de la réplica existen con RLS activo` | `create table public.replica_corridas: expected '' not to be ''` |
| C19 | `src/lib/replica-migracion.test.ts` | `C19 · el bucket replica es privado y nada queda abierto` | `expected '' to contain 'insert into storage.buckets …'` |

## Comando y resumen

    pnpm exec vitest run src/lib/proveedores/espejo.test.ts src/lib/proveedores/espejo-funcion.test.ts src/lib/replica-migracion.test.ts

Test Files 3 failed (3) · Tests **21 failed | 1 passed (22)** (el que pasa es C5).
`pnpm typecheck`: sin errores. `pnpm exec eslint` sobre los tres archivos: sin avisos.

## Sin test (se verifican con su comando)

| Cn | Verificación | Motivo |
|---|---|---|
| C9 | `grep -rl "api.hubapi.com" src --include=*.ts --exclude=*.test.ts` (dos líneas) · `git diff origin/dev...HEAD --stat -- src/lib/hubspot.ts src/lib/proveedores/hubspot-crm.ts src/lib/registroLead.ts ':(exclude).fabrica'` (vacío) · `pnpm vitest run src/lib/n8n-sin-negocio.test.ts` | la spec lo define por comandos sobre el diff |
| C16 (parte) | `grep -c "^import" supabase/functions/hubspot-espejo/index.ts` da `0` · `pnpm typecheck` · `pnpm lint` | el caso vitest también comprueba que no hay `import` |
| C19 (parte) | `ls supabase/migrations \| grep -c replica` da `0` | el caso vitest también lo comprueba |
| C20 | los `grep -c` y el `grep -n` sobre `README.md` de la spec | documentación |
| C21 | los dos `grep -c` y el `awk` sobre el diseño de la spec | documentación |

## Para el constructor
- C2: el `fetch` simulado devuelve un negocio en `deals/search`, porque la batería de contrato exige al menos uno. La
  función real responde `{ "results": [] }` (C13, S4). No es una contradicción del código: son dos respuestas distintas.
- C10 y C13: la función guarda con `fetchImpl(url, init)`, con `init.body` como texto JSON de **un objeto**
  `{ metodo, ruta, cuerpo }` y la cabecera `apikey`.
- C16: además de no fallar sin `Deno`, con un `Deno` simulado (`serve` y `env.get` con `SUPABASE_URL` y
  `SUPABASE_SERVICE_ROLE_KEY`) el módulo debe llamar a `serve` una vez (spec §4 y S6). No usa otra API de `Deno`.
- Los tests importan la función por ruta en tiempo de ejecución: el `typecheck` no compara la firma de
  `manejarEspejo`; la fijan la spec y los casos.
- No se comprobó con una implementación de referencia que los casos pasen a verde: el candado bloqueó el comando que la
  armaba en la carpeta temporal y no se reintentó. Sí se midió, con un test temporal ya borrado, que el import por ruta
  resuelve el alias y que `vi.resetModules` vuelve a evaluar el módulo.

## Vuelta 2 · pendientes [probador-rojo] de 06-aprobacion.json
La lectura de texto normaliza el fin de línea (guardián #148) en `espejo-funcion.test.ts` (C16) y en `leer()` de
`replica-migracion.test.ts` (C17 a C19). Las aserciones no cambian. La tabla de arriba es el rojo de la vuelta 0; con el
código ya construido estos casos pasan.

    pnpm exec vitest run src/lib/fin-de-linea.test.ts src/lib/proveedores/espejo-funcion.test.ts src/lib/replica-migracion.test.ts src/lib/proveedores/espejo.test.ts

Test Files 4 passed (4) · Tests **24 passed, 0 failed (24)**. `pnpm typecheck`: sin errores. `pnpm exec eslint` sobre
los dos archivos tocados: sin avisos.

## Candado (el constructor no puede editarlos)
- `src/lib/proveedores/espejo.test.ts`
- `src/lib/proveedores/espejo-funcion.test.ts`
- `src/lib/replica-migracion.test.ts`
