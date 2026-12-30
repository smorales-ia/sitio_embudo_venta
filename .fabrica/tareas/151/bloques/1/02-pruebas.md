# Pruebas en rojo · tarea 151 · bloque 1/4 (RF-61)

## Criterio → test
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/migracion-campana-segmentos.test.ts` | «C1 · seis columnas nuevas y nada se borra» | `expected '' to contain 'alter table public.leads'` |
| C2 | ídem | «C2 · el trigger de copia suma las 9 columnas de correo» | `expected '' to contain 'drop trigger if exists leads_crm_camb…'` |
| C3 | ídem | «C3 · la copia es por email y nunca pisa un estado» | `define la función: expected -1 to be greater than or equal to 0` |
| C4 | ídem | «C4 · encola una sola importación y queda en el registro» | `destino: expected '' to contain 'destino'` |
| C5 | `src/lib/proveedores/hubspot-crm.test.ts` | «C5 · lee el estado de S1 página por página…» | `el adaptador ofrece estadoCorreoS1: expected undefined to be type of 'function'` |
| C6 | `src/lib/salidas.test.ts` | «C6 · la importación copia por email y cierra la salida» | `expected "vi.fn()" to be called 1 times, but got 0 times` |
| C7 | ídem | «C7 · sin CRM espera y un fallo suma un intento» | hoy la salida suma un intento aunque el CRM no tenga `estadoCorreoS1` |
| C8 (a) | `src/lib/correos/secuencia-diagnostico.test.ts` | «C8 · S1 no decide sin la importación hecha» | módulo `secuencia-diagnostico` aún no existe (lo crea la spec) |
| C8 (b) | `src/lib/salidas.test.ts` | «C8 · la cola le pasa a S1 el estado de la importación» | `[{"estado":"pendiente"}]: expected -1 to be greater than 1` (no lee la clave) |
| C9 a C15 | `src/lib/correos/secuencia-diagnostico.test.ts` | «C9 …» a «C15 …» | módulo aún no existe |
| C17 | `src/lib/proveedores/hubspot-crm.test.ts` | «C17 · encola la copia al CRM…» | faltan las propiedades de correo en el upsert |
| C18 | ídem | «C18 · solo valores que son opción en HubSpot» | no envía `ninguna` / `baja` |
| C19 | `src/lib/salidas.test.ts` | «C19 · la pasada crm lleva el estado de correo al adaptador» | la lectura `leads(...)` no pide las 9 columnas |
| C20 | `src/lib/email/rutas.test.ts` | «C20 · un clic con etiqueta s1-e2 queda en Supabase» | `expected [] to have a length of 1` (no llama la RPC) |
| C21 | ídem | «C21 · rebote, queja, baja y apertura de S1 quedan en Supabase» | hoy llama a `api.hubapi.com` |
| C22 | ídem | «C22 · RF-37: baja con el token de un correo nuevo» | el evento queda con código `se-e3` y no `s1-e3` |
| C23 | ídem | «C23 · RF-37: baja con el token de un correo viejo» | hoy hace upsert a HubSpot además de la lectura |
| RN-11, RN-12 | `src/lib/correos/motor.test.ts` | reglas comunes (venían de `secuencia.test.ts`) | módulo `motor` aún no existe |

## Comando corrido
`pnpm exec vitest run src/lib/migracion-campana-segmentos.test.ts src/lib/correos/motor.test.ts src/lib/correos/secuencia-diagnostico.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/email/rutas.test.ts`
→ 63 pasados · 16 fallidos · 2 archivos no cargan (`motor` y `secuencia-diagnostico` no existen; los crea la spec).

`pnpm typecheck` → solo 4 errores, todos esperados: TS2307 ×2 (los dos módulos nuevos) y TS2339 ×2
(`estadoCorreoS1` aún no está en `ProveedorCrm`). Con esos módulos y el método simulados en una carpeta temporal, los
tests de `src/lib` compilaban sin errores. ESLint en `rutas.test.ts`: sin avisos.

Los casos de `motor.test.ts` y de `secuencia-diagnostico.test.ts` no se han ejecutado todavía (no hay módulo).

## Contrato que los tests fijan (para el constructor)
- `@/lib/correos/motor` exporta `enHorarioHabil(ahora)`, `interesDecaido({ interes, correo_ultimo_clic }, ahora)`,
  `interesTrasClic(clics, enAgenda)`, `clicNoCuenta({ correo_ultimo_envio }, fecha, enlace)` y `tipoEventoBrevo(evento)`.
- `pasadaSecuenciaDiagnostico({ supabase, sitio, secreto, ahora, importacionS1Hecha, fetchImpl, sleep, logger })`; un
  solo `GET` (a `/rest/v1/leads?`), sin filtrar `consentimiento_marketing` en el `AND` de la URL (C14 b).
- El estado de la importación se lee de `/rest/v1/salidas` con `clave=eq.crm:importar_estado_s1`, después de la lectura
  `destino=eq.crm`.
- `rpc/importar_estado_s1` se simula respondiendo `{ actualizados: 1, sin_lead: 0 }`; el log `s1_importado` debe traer
  al menos un número. La forma exacta de la respuesta la fija el constructor, sin que otra forma haga fallar la salida.
- Una fila de `PATCH … return=representation` sin `correo_secuencia` se trata como SE.

## Tests existentes cambiados
- `salidas.test.ts`: C12 (RF-44) ya no exige `intentos=lt.5` en la lectura por `clave`; RF-51 C3 acepta más tipos en
  `tipo=in.(…)`.
- `rutas.test.ts`: fuera los `describe` de RF-34 y RF-35, RN-19 C6 y C13, RN-20 C11 y la mitad S1 de RN-19 C10 (los
  reemplazan C20 a C23 y C10 del motor). RF-38 quedó igual.
- `src/lib/email/secuencia.test.ts`: borrado (la spec lo manda); sus casos pasaron a `motor.test.ts` y a
  `secuencia-diagnostico.test.ts`.

## Criterios sin test
- C16 · `git diff origin/dev...HEAD -- src/content/email-s1.ts ':(exclude).fabrica'` vacío · es una ausencia de cambio.
- C24 · `test -e … || echo retiradas` de la spec · existencia de archivos.
- C25 · `grep -rnE "manejarPendientesEmail|…" src/lib src/app README.md` vacío · búsqueda en el repo.
- C26 · `grep -rlE "iapro_email_|iapro_interes" src …` · búsqueda en el repo. Mis tests no suman archivos a esa lista.
- C27 · `pnpm vitest run …` de la spec · es correr la suite ya existente.

## Vuelta 2 · pendientes [probador-rojo] de `06-aprobacion.json`
| Pendiente | Archivo de test | Caso | Antes fallaba con | Cambio |
|---|---|---|---|---|
| 1 | `src/lib/integracion-cerebro.test.ts` | «C13 · una salida de negocio con el CRM sin pipeline espera pendiente» | no contiene `tipo=in.(upsert_contacto,negocio,mover_negocio)` porque la lista suma `importar_estado_s1` | exige que la lista contenga los tres tipos (forma de RF-51 · C3) |
| 2 | ídem | «C9 · cada columna que la cola usa existe en las migraciones» | `leads.correo_ultima_apertura: expected false to be true` | lee además `20261230120000_campana_segmentos.sql` |

Son aserciones viejas puestas al día: el código de la vuelta 1 ya existe, así que ahora pasan (no hay rojo nuevo).

- `pnpm exec vitest run src/lib/integracion-cerebro.test.ts` → 14 pasados, 0 fallidos.
- `pnpm exec vitest run` → 56 archivos, 640 pasados, 0 fallidos.
- `pnpm typecheck` sin errores · `eslint` del archivo tocado sin avisos.

**Pendiente 3, sin hacer (es del director):** `src/lib/integracion-cerebro.test.ts` sigue sin fila en la §4 de
`01-spec-RF-61.md` y `01-spec-INT-1.md` §3 NO (líneas 117-118) sigue diciendo que no se modifica. `alcance.mjs
verificar 151` mira solo lo commiteado (`base...HEAD`): hoy da CE1 OK, pero con este cambio commiteado y sin esa fila
CE1 va a fallar en la auditoría.

## Vuelta 3 · pendientes [probador-rojo] de `06-aprobacion.json`
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C27 | `src/lib/correos/secuencia-escritura.test.ts` | «RF-61 · C27: SE en demo_hecha no lee el paso de S1» | `paso 7: expected null to be 4` |
| RF-61 | `src/lib/correos/secuencia-diagnostico.test.ts` | «RF-61: la página de S1 no deja fuera a quien va a mitad» | la URL termina en `&limit=50` y el caso pide que no |

- `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/correos/secuencia-diagnostico.test.ts` → 36
  pasados, 2 fallidos (los dos casos nuevos).
- `pnpm typecheck` sin errores · `eslint` de los dos archivos: 0 errores y 1 aviso que ya existía (`ENLACE_AGENDA`).
- El caso de SE juzga la URL evaluando su `or=` como PostgREST (`admiteLaLectura`), sin fijar el texto del filtro.
- El caso de S1 suma al pendiente una mezcla de 55 que entran y 5 que agendaron: las 5 transiciones ocurren después del
  correo 50 (un `break` al llegar al tope la haría fallar).

## Candado (el constructor no puede editarlos)
- `src/lib/correos/secuencia-escritura.test.ts` (vuelta 3)
- `src/lib/integracion-cerebro.test.ts` (vuelta 2)
- `src/lib/migracion-campana-segmentos.test.ts`
- `src/lib/correos/motor.test.ts`
- `src/lib/correos/secuencia-diagnostico.test.ts`
- `src/lib/salidas.test.ts`
- `src/lib/proveedores/hubspot-crm.test.ts`
- `src/lib/email/rutas.test.ts`
- `src/lib/email/secuencia.test.ts` (borrado)
