# Construcción · tarea 66 · bloque 2/4 (RF-43) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/proveedores/crm.ts` | A | `ETAPAS_VENTA` (las siete de Spec RF-42; `src/lib/lead.ts` no las exporta, S1), `EtapaVenta`, `PIPELINE_ESCRITURA`, `ETIQUETA_ETAPA` (etapa ↔ etiqueta de Spec §6.1, `calificado` → `null`), `NegocioModificado` y `ProveedorCrm` con las firmas del diseño §5 |
| `src/lib/proveedores/correo.ts` | A | `CorreoArmado`, `ProveedorCorreo` y el comentario de la Respuesta P3 (la app arma para la cola, n8n envía con su credencial) |
| `src/lib/proveedores/social.ts` | A | `RedSocial`, `PublicacionVideo`, `ProveedorSocial` y el mismo comentario de P3 |
| `src/lib/proveedores/agenda.ts` | A | `Cita` (columnas de `citas`, diseño §4.2) y `ProveedorAgenda` (`urlReserva`, `leerEvento`) |
| `src/lib/proveedores/elegir.ts` | A | `elegirProveedor(tipo, env)` (variable recortada y en minúsculas; vacía o ausente → por defecto) y `crearProveedorCrm(env, deps)` (`hubspot` → adaptador con `HUBSPOT_TOKEN`; otro valor → `null`) |
| `src/lib/proveedores/hubspot-crm.ts` | A | `crearProveedorCrmHubspot({ token, fetchImpl?, sleep? })`: `upsertContacto` reconstruye un `Lead` desde la fila (solo valores que están en `PASOS`, `CALIFICACIONES`, `ROLES`, `TAMANOS`, `PROCESOS`, `PLAZOS`) y llama `toHubSpotProperties` + `upsertContact` + `leerContactoPorEmail` de `hubspot.ts` (FA-125: no se duplica el mapeo); negocios con el contrato HTTP de §3, pipeline por etiqueta en memoria por instancia (se olvida si la carga falla), sin reintento propio (S4). Todo camino de error rechaza con un `Error` sin el token ni el cuerpo de HubSpot |
| `src/lib/proveedores/contrato.test-kit.ts` | A | `probarContratoCrm(nombre, fabricar)` con los cinco casos de C16, fila inventada y sin nombrar ninguna herramienta |

`src/lib/hubspot.ts`, `src/lib/lead.ts`, `src/lib/supabase.ts` y los tests del candado no se tocan.

## Criterios → test que lo cubre
Todo en verde con `pnpm exec vitest run src/lib/proveedores --reporter=verbose` (3 archivos, 22 pruebas).
- C1 → `src/lib/proveedores/elegir.test.ts` › «C1 · sin variable elige la herramienta por defecto»
- C2 → `src/lib/proveedores/elegir.test.ts` › «C2 · elegirProveedor devuelve ninguno cuando la variable lo dice»
- C3 → `src/lib/proveedores/elegir.test.ts` › «C3 · con ninguno no hay adaptador de CRM»
- C4 → `src/lib/proveedores/interfaces.test.ts` › «C4 · las cuatro interfaces aceptan un doble…» y `pnpm typecheck` (código 0)
- C5 a C15 y C19 → `src/lib/proveedores/hubspot-crm.test.ts` › casos «C5» … «C15» y «C19»
- C16 → la salida verbose lista en verde, bajo «contrato CRM · hubspot», los cinco casos (definidos en `contrato.test-kit.ts`)
- C17 → `grep -rl "api.hubapi.com" src --include='*.ts' | grep -v '\.test\.ts$' | sort` → `src/lib/hubspot.ts` y `src/lib/proveedores/hubspot-crm.ts`
- C18 → `git diff origin/dev...HEAD -- src/lib/hubspot.ts src/lib/hubspot.test.ts ':(exclude).fabrica'` → vacío (y sin cambios locales)
- C20 → el `grep -rlE` de los cuatro textos sobre `src/lib/proveedores` no imprime nada; `grep -c "n8n"` → `correo.ts:2`, `social.ts:1`

Además: `pnpm exec vitest run` completo → 25 archivos, 252 pruebas en verde; `eslint src/lib/proveedores` sin avisos;
`node scripts/fabrica/alcance.mjs verificar 66` → CE1, CE2 y CE3 OK (carril `sin-ui`); `base-vigente.mjs revisar` → 0
(sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos y decisiones que la spec dejaba al constructor
- **S8 (valor de `*_PROVEEDOR` sin adaptador):** `elegirProveedor` devuelve el nombre tal cual (recortado y en
  minúsculas, para que `HubSpot` o ` hubspot ` no apaguen el CRM por un error de tipeo de mayúsculas o espacios);
  `crearProveedorCrm` devuelve `null` para todo lo que no sea `hubspot`, igual que `ninguno`: la salida `crm` queda
  esperando en la cola sin perder intentos (RF-44 · C11) y Supabase sigue siendo la fuente principal, en vez de romper
  la ruta firmada con una excepción.
- **`negociosModificadosDesde`:** un negocio cuya etapa no es una de las seis (C14), sin contacto asociado o cuyo
  contacto no tiene email queda fuera de la lista (no se puede llevar a un lead de Supabase); si HubSpot falla en
  cualquier lectura, el método rechaza entero y quien llama reintenta en la próxima pasada.
- **Ids:** `moverNegocio` rechaza un `idExterno` que no sea solo dígitos (como `leerContactoPorId`), para no armar una
  ruta de la API con texto arbitrario.
- **Sin token en `crearProveedorCrm`:** con `CRM_PROVEEDOR` en `hubspot` y sin `HUBSPOT_TOKEN` se devuelve el adaptador
  igual (la spec lo pide así); cada método rechaza sin llamar a HubSpot (C8).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Quien use el adaptador en producción (bloque 3) debe guardar la instancia a nivel de módulo para aprovechar la
  memoria del pipeline (S6); hoy nadie lo usa.
- El pipeline «Escritura en un clic» aún no existe en HubSpot: hasta que el responsable lo cree en la última tanda,
  `crearNegocio`, `moverNegocio` y `negociosModificadosDesde` rechazan (C12), sin escribir nada.
