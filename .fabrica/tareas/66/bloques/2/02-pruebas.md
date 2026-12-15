# Pruebas en rojo · tarea 66 · bloque 2/4 · RF-43

Comando corrido: `pnpm exec vitest run src/lib/proveedores`
Resumen: 3 archivos fallidos, 0 casos corridos (`Test Files 3 failed (3) · Tests no tests`). Todos fallan por
«Cannot find package '@/lib/proveedores/<módulo>'»: los módulos los crea la spec (§4), así que es la razón correcta
a esta altura. Los casos de comportamiento se verán rojos o verdes cuando el constructor cree los módulos.

También corrí `pnpm typecheck`: los únicos errores de mis archivos son `TS2307` (módulos que la spec crea) y un
`TS7006` (`escenario` implícito) que desaparece cuando exista `contrato.test-kit.ts` con su firma tipada.

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/proveedores/elegir.test.ts` | C1 · sin variable elige la herramienta por defecto | Cannot find package '@/lib/proveedores/elegir' |
| C2 | `src/lib/proveedores/elegir.test.ts` | C2 · elegirProveedor devuelve ninguno cuando la variable lo dice | ídem |
| C3 | `src/lib/proveedores/elegir.test.ts` | C3 · con ninguno no hay adaptador de CRM | ídem |
| C4 | `src/lib/proveedores/interfaces.test.ts` | C4 · las cuatro interfaces aceptan un doble con las firmas del diseño | Cannot find package '@/lib/proveedores/crm' |
| C5 | `src/lib/proveedores/hubspot-crm.test.ts` | C5 · upsertContacto envuelve hubspot.ts y devuelve el id del contacto | Cannot find package '@/lib/proveedores/crm' |
| C6 | ídem | C6 · upsertContacto de escritura no manda columnas sin propiedad ni valores fuera de las opciones | ídem |
| C7 | ídem | C7 · con HubSpot caído upsertContacto rechaza sin mostrar el token | ídem |
| C8 | ídem | C8 · sin token ningún método llama a HubSpot | ídem |
| C9 | ídem | C9 · crea el negocio en la etapa pedida | ídem |
| C10 | ídem | C10 · mueve el negocio | ídem |
| C11 | ídem | C11 · busca el pipeline por etiqueta una sola vez | ídem |
| C12 | ídem | C12 · sin el pipeline Escritura en un clic no crea el negocio | ídem |
| C13 | ídem | C13 · una etapa sin etiqueta en el pipeline no escribe el negocio | ídem |
| C14 | ídem | C14 · negociosModificadosDesde traduce la etapa y trae el email | ídem |
| C15 | ídem | C15 · no crea propiedades (revisa las llamadas de todos los escenarios, incluida la batería) | ídem |
| C16 | ídem (llama `probarContratoCrm("hubspot", …)`) | «contrato CRM · hubspot» · los cinco casos los define `contrato.test-kit.ts` (lo escribe el constructor) | ídem; falta además `contrato.test-kit` |
| C19 | ídem | C19 · sin empresa el negocio lleva el nombre de la persona | ídem |

## Cn sin test de vitest (con su comando de verificación)
- **C16 (los cinco casos):** viven en `contrato.test-kit.ts`, que escribe el constructor. Verificación:
  `pnpm vitest run src/lib/proveedores/hubspot-crm.test.ts --reporter=verbose` y buscar los cinco casos bajo «contrato CRM · hubspot».
- **C17:** `grep -rl "api.hubapi.com" src --include='*.ts' | grep -v '\.test\.ts$' | sort` debe dar `src/lib/hubspot.ts` y `src/lib/proveedores/hubspot-crm.ts`. Es un comando de repo, no de vitest.
- **C18:** `git diff origin/dev...HEAD -- src/lib/hubspot.ts src/lib/hubspot.test.ts ':(exclude).fabrica'` debe salir vacío.
- **C20:** `grep -rlE "api\.brevo\.com|graph\.facebook\.com|BREVO_API_KEY|META_PAGE_TOKEN" src/lib/proveedores` sin salida, y `grep -c "n8n" src/lib/proveedores/correo.ts src/lib/proveedores/social.ts` mayor que 0 en cada uno.

## Notas para el constructor
- `hubspot-crm.test.ts` importa `ETAPAS_VENTA` de `crm.ts`, `probarContratoCrm` de `contrato.test-kit.ts` (firma `(nombre: string, fabricar: (escenario: "arriba" | "caido") => ProveedorCrm) => void`) y `crearProveedorCrmHubspot` de `hubspot-crm.ts`.
- `crearFetch` del test responde cualquier GET a `/contacts/<email codificado con %40>?…` con `hs_object_id: "501"`, y a `/contacts/501?…` con el email; el resto, 404.
- El escenario «caido» responde 503 a todo; el adaptador debe rechazar sin llamar a `fetch` real (se inyecta `fetchImpl` y `sleep`).

## Candado
Archivos de test creados (el constructor no los edita):
- `src/lib/proveedores/elegir.test.ts`
- `src/lib/proveedores/interfaces.test.ts`
- `src/lib/proveedores/hubspot-crm.test.ts`
