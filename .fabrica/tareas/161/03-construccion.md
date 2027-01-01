# Construcción · tarea 161 · bloque 1/5 (RF-93) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/proveedores/elegir.ts` | M | Rama `espejo` en `crearProveedorCrm`: exige `CRM_ESPEJO_URL` con `https://` y servidor (`esDireccionHttps`); si no, `null` + log `{"evento":"crm_espejo_invalido","proveedor":"espejo"}` sin la dirección (RNF-07) y sin volver a HubSpot (RN-28, S3). Sin `CRM_PROVEEDOR` nada cambia (C5) |
| `src/lib/proveedores/espejo.ts` | A | `crearProveedorCrmEspejo`: reutiliza `crearProveedorCrmHubspot` sin tocarlo (RF-43) con un `fetchImpl` que reescribe cada URL a `<CRM_ESPEJO_URL sin barra final>` + la ruta desde `/crm/v3/`. No nombra el host de HubSpot (C9: lo ubica por `/crm/v3/`), pasa un `Bearer` fijo no secreto (`espejo-sin-token`, nunca `HUBSPOT_TOKEN`: C7) y expone solo los cuatro métodos de la interfaz (sin `estadoCorreoS1`: C8) |
| `supabase/functions/hubspot-espejo/index.ts` | A | `manejarEspejo(req, { supabaseUrl, clave, fetchImpl })`, sin `import`. Rutas: upsert de contactos (guarda y responde `results` con id FNV-1a por email), lectura por email (sin guardar), pipelines (pipeline «Escritura en un clic» con las 6 etapas), crear negocio (guarda, 201 con id de dígitos), mover negocio (guarda, 200), búsqueda (`{ results: [] }`, sin guardar). JSON ilegible → 400; ruta desconocida → 404; Supabase falla o rechaza → 503 sin detalle. Guarda con `POST <supabaseUrl>/rest/v1/hubspot_espejo`, `apikey` (y `Bearer` si es JWT, como `cabecerasSupabase`). Arranca `Deno.serve` solo si existe `globalThis.Deno`, con `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (S6) |
| `supabase/replica/20270101120000_replica.sql` | A | `hubspot_espejo`, `replica_corridas`, `replica_configuracion` (ids identidad), RLS activo, sin políticas, `revoke all … from anon, authenticated`, grants solo a `service_role` (C17, C18) y bucket privado `replica` (C19). Fuera de `supabase/migrations/` (Respuesta RF-93 · P1) |
| `README.md` | M | Filas `CRM_PROVEEDOR` y `CRM_ESPEJO_URL` en «Variables de entorno», después de `CALENDLY_TOKEN` (C20) |
| `docs/replica-autonoma/01-diseno-construccion.md` | M | Fila de §9.4: `guardadoEnHubSpot: false` (202) y el contacto llega al espejo por la cola `crm` (RF-44) porque en `dev` no hay `HUBSPOT_TOKEN` (C21). Siguen 7 filas |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/proveedores/espejo.test.ts src/lib/proveedores/espejo-funcion.test.ts src/lib/replica-migracion.test.ts` → 3 archivos, **22/22 en verde**. Con `src/lib/proveedores/` y `n8n-sin-negocio.test.ts`: 7 archivos, 65/65.
- C1 → `espejo.test.ts` › «C1 · con espejo y dirección https las llamadas van a la función» (verde)
- C2 → `espejo.test.ts` › «contrato CRM · espejo» (5 casos, verdes)
- C3 → `espejo.test.ts` › «C3 · el cuerpo es idéntico al que iría a HubSpot» (verde)
- C4 → `espejo.test.ts` › «C4 · los negocios llevan la misma ruta y el mismo cuerpo que en HubSpot» (verde)
- C5 → `espejo.test.ts` › «C5 · sin la variable el proveedor sigue siendo hubspot» (verde; `elegir.test.ts` también)
- C6 → `espejo.test.ts` › «C6 · una dirección sin https se ignora y queda registrada» (verde)
- C7 → `espejo.test.ts` › «C7 · el token de HubSpot nunca viaja al espejo» (verde)
- C8 → `espejo.test.ts` › «C8 · el espejo no ofrece el estado de S1» (verde)
- C9 → `grep -rl "api.hubapi.com" src --include=*.ts --exclude=*.test.ts` da exactamente `src/lib/proveedores/hubspot-crm.ts` y `src/lib/hubspot.ts`; el `git diff origin/dev...HEAD --stat` de `hubspot.ts`, `hubspot-crm.ts` y `registroLead.ts` sale vacío (y sin cambios sin commitear); `n8n-sin-negocio.test.ts` en verde sin editarlo
- C10 a C15 → `espejo-funcion.test.ts` › «C10 · …» a «C15 · …» (verdes)
- C16 → `espejo-funcion.test.ts` › «C16 · la función se importa sin Deno y sin abrir un servidor» (verde); `grep -c "^import" supabase/functions/hubspot-espejo/index.ts` da `0`; `pnpm typecheck` sin errores; `pnpm exec eslint src/lib/proveedores/ supabase/functions/` sin avisos
- C17 · C18 · C19 → `replica-migracion.test.ts` › «C17 · …», «C18 · …», «C19 · …» (verdes); `ls supabase/migrations | grep -c replica` da `0`
- C20 → `grep -c '^| .CRM_PROVEEDOR. |' README.md` = 1 y `grep -c '^| .CRM_ESPEJO_URL. |' README.md` = 1; líneas 65 y 66, entre el encabezado (55) y «Las variables `NEXT_PUBLIC_*`…» (72); contienen `hubspot`/`espejo`/`ninguno` y `https://`/`dev`/`crm_espejo_invalido`; sin `supabase.co`
- C21 → `grep -c "guardadoEnHubSpot: true"` = 0; filas `| ` en §9.4 = 8; una sola línea con `guardadoEnHubSpot: false`, que contiene `RF-44` y `HUBSPOT_TOKEN`
- CE1 a CE3 → `node scripts/fabrica/alcance.mjs verificar 161`: «Criterios estándar: CUMPLE» (carril `sin-ui`). CE4 → `base-vigente.mjs revisar --spec …/01-spec.md` sale 0 («SIN PLANTILLAS»)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: vuelta 1.

## Desvíos
- Ninguno respecto de la spec. Decisiones dentro de su margen: el id del contacto es un FNV-1a de 32 bits del email en minúsculas (dígitos, estable, sin estado: S4); el del negocio, el mismo hash del cuerpo recibido; las lecturas de contacto por id y del detalle del negocio responden 404 (con la búsqueda vacía nunca se piden). La función duplica como literales el nombre del pipeline y las seis etiquetas (no puede importar de `src/`: C16); C12 vigila que sigan iguales a `crm.ts`.

## Tests que creo mal (no los toqué: decide el aprobador)
- `src/lib/proveedores/espejo-funcion.test.ts:226` y `src/lib/replica-migracion.test.ts:10` · `pnpm test` queda con **1 rojo** fuera de la tarea: el guardián `src/lib/fin-de-linea.test.ts` › «C1 · toda lectura de texto de un test normaliza el fin de línea» (#148) lista esas dos líneas, porque leen con `readFileSync(…, "utf8")` sin `.replace(/\r\n/g, "\n")` a continuación. El código de la tarea no lo puede arreglar y son archivos del candado. Propongo que el probador-rojo agregue `.replace(/\r\n/g, "\n")` justo después de cada una de esas dos lecturas (no cambia lo que prueban: en la del SQL los espacios ya se juntan, y la de C16 busca `^import`). Sin eso el gate de la etapa 4 sale rojo en `pnpm test`.

## Notas fuera de alcance (FA-128)
- `pnpm brain:check` avisa `[tamano]` en tres agentes de `.claude/agents/` (61 líneas, máximo 60): ya estaba en la rama y no es de esta tarea (CE3 igual da «sin errores»).
