# Construcción · tarea 153 · bloque 3/5 (RF-66) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/lead.ts` | M | `leadSchema` conoce `correoSecuencia` (solo `"s4"`, `SECUENCIA_BOLETIN`). Con él exige paso `contacto`, `consentimientoMarketing = true` y `calificacion = no_es_para_ti` (la privacidad ya la exigía el paso de contacto, RN-05), y el `transform` quita `nombre`, `telefono`, `empresa`, `respuestas`, `respuestasEscritura` y `oferta`. Un cuerpo sin `correoSecuencia` sigue igual que antes (C1, C3) |
| `src/lib/supabase.ts` | M | `toLeadRow` escribe `correo_secuencia` solo si viene (C2). Agrega `buscarLeadPorEmail` (`POST /rest/v1/rpc/lead_por_email` con `{ p_email }`, el email nunca va en la URL) y `actualizarLeadPorId` (`PATCH /rest/v1/leads?id=eq.<id>`). Las dos y `upsertLeadRow` usan un mismo ciclo con reintento (`pedirConReintento`), sacado de `upsertLeadRow` sin cambiar su petición (mismas cabeceras y `Prefer`) |
| `src/lib/registroLead.ts` | M | `altaBoletinSinPisar`: sin Supabase → `lead_sin_supabase` con la fila; si la búsqueda falla → `lead_supabase_fallido` con la fila; en los dos casos HubSpot recibe solo email + casilla + fecha, y la respuesta es 202 (C6, supuesto S2). Si el email ya es lead → un solo `PATCH` con `{ consentimiento_marketing, fecha_consentimiento }` y HubSpot solo la casilla, sin marca de HubSpot (C5, Respuesta P3). Si no es lead → el camino de siempre: upsert, HubSpot con `lifecyclestage = lead`, `iapro_paso_embudo`, `iapro_calificacion` y la marca (C4) |
| `src/lib/boletin.ts` | A | `boletinSchema` (email, privacidad y marketing obligatorios, con los mensajes de `/empezar`), `leadDelBoletin(formulario, fecha)` y `suscribirBoletin(formulario, trampa, enviar = enviarLead)` → `{ estado, errores? }` (C7, C8) |
| `src/components/BoletinPie.tsx` | A | `BoletinPieVista` (lo que se ve en `inicial`, `enviando` y `listo`) y `BoletinPie` (estado, envío y foco al primer campo con error). Textos de `boletinPie` y de `pasoContacto` (importados, no copiados); campo trampa `website`; casilla de marketing sin marcar y con `aria-invalid` cuando falta (C9, C10, supuesto S6) |
| `src/components/SiteFooter.tsx` | M | Monta `<BoletinPie />` una sola vez, arriba del pie del sitio (rama `esRutaDelSitio`); el pie del embudo no cambia (C12) |
| `src/content/sitio.ts` | M | `boletinPie`: título y botón del copy §2.10, «Suscribiendo…» y «Listo…» de la Respuesta P2 (C11). Ajusta el comentario de `pieSitio`, que decía «sin el boletín» |
| `src/content/email-campana.ts` | M | `codigoBoletin(ahora)` (`boletin-<aaaa-mm>` en hora de Chile), textos fijos del diseño §6.6 y `armarCorreoBoletin(ahora, datos, catalogo?)`: el contenido es `contenidoS3(a × 12 + m − 1, undefined, catalogo)` (rotación general, supuesto S4), sin botón, con el cierre de §6.6 y el pie con la baja de S1 vía `armarMarketing` (C13 a C16) |
| `src/lib/correos/secuencia-diagnostico.ts` | M | S4: `urlLeadsS4` (`correo_secuencia=eq.s4`, `consentimiento_marketing=is.true`, sin estado de salida, orden por `boletin_ultimo_envio` nulos primero), `decisionS4` (un boletín por mes de Chile, RN-25 sobre `correo_ultimo_envio` y `boletin_ultimo_envio`), `armarSalidaBoletin` y `pasadaS4`, que corre al final de `pasadaSecuenciaDiagnostico` (después de la compuerta de importación y de RN-11) con `entregarCorreo`: encola, marca `{ correo_ultimo_envio, boletin_ultimo_envio }` y registra `enviado`; tope de 50 (C17 a C24) |

No toqué ningún archivo del candado ni `src/lib/hubspot.ts` (no hizo falta, como anticipó el probador).

## Criterios → test que lo cubre
- RF-66 · C1 y C3 → `src/lib/lead.test.ts` › «RF-66 · C1 …», «RF-66 · C3 …»
- RF-66 · C2 → `src/lib/supabase.test.ts` › «RF-66 · C2 · la fila del alta del boletín»
- RF-66 · C4, C5, C6 → `src/lib/registroLead.test.ts` › «RF-66 · C4 …», «RF-66 · C5 …», «RF-66 · C6 …»
- RF-66 · C7 a C10 → `src/lib/boletin.test.ts` › «RF-66 · C7 …» a «RF-66 · C10 …»
- RF-66 · C11 y C12 → `src/lib/sitio.test.ts` › «RF-66 · C11 …», «RF-66 · C12 …»; el `grep -nE "Quiero recibir ideas|Acepto la |Email de trabajo|Revisa los campos" src/content/sitio.ts src/components/BoletinPie.tsx` no imprime nada (salida 1)
- RF-66 · C13 a C16 → `src/content/email-campana.test.ts` › «RF-66 · C13 …» a «RF-66 · C16 …»
- RF-66 · C17 a C24 → `src/lib/correos/secuencia-diagnostico.test.ts` › `describe("RF-66 · S4: el boletín mensual")`
- RF-66 · C25 → `src/lib/integracion-campana.test.ts` › «INT-1 · C2 …» e «INT-1 · C5 …»

Medido en esta vuelta:
- `pnpm exec vitest run` con los 8 archivos de `02-pruebas.md` → 8 archivos, **188/188** pasadas.
- `pnpm exec vitest run` completo → 64 archivos, **820/820** pasadas.
- `pnpm typecheck` en verde; `pnpm lint` sin errores (los avisos son de tests que ya existían) y `eslint` sobre los 9 archivos tocados sin ningún aviso.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/153/01-spec.md` → salida 0 («SIN PLANTILLAS»).
- `node scripts/fabrica/alcance.mjs verificar 153` → CE1, CE2 y CE3 OK; «Criterios estándar: CUMPLE».

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- El id `"lead-s4"` de la spec es el uuid `00000000-0000-4000-8000-000000000066` en las pruebas (desvío del probador: `firmarToken` solo acepta número o uuid). El código no depende del id.
- Lead que ya existe (C5): no se anota la marca `hubspot_sincronizado` / `hubspot_intento_en`. HubSpot solo recibió la casilla, y marcarlo «sincronizado» escondería un dato anterior que no llegó. El cambio de la casilla ya encola la copia completa al CRM (trigger `leads_crm_cambio`), y como la marca queda más vieja que esa salida, la cola la entrega (`naceHecha` en `src/lib/salidas.ts`). Las pruebas aceptan esto (C5 pide un solo `PATCH` y no pide marca).
- `soloConsentimiento` arma un `Lead` sin `paso` con un `as unknown as Lead` documentado. Es lo que hace que `toHubSpotProperties` no mande `lifecyclestage`, `iapro_paso_embudo` ni `iapro_calificacion`, sin tocar `src/lib/hubspot.ts` (riesgo `herramientas[]`). Si el revisor prefiere un tipo propio, la otra salida es ampliar la firma de `toHubSpotProperties` en `hubspot.ts`.
- La casilla de marketing no lleva un texto de error propio. Se ve el resumen de `/empezar` y la casilla queda marcada como inválida (supuesto S6, pregunta P2 de la spec).

## Notas para el director (fuera de alcance, FA-128)
- Carrera entre la búsqueda y el alta: si el mismo email entra por `/empezar` entre `lead_por_email` (vacío) y el upsert del pie, el upsert (`merge-duplicates`) le pondría `no_es_para_ti` y `s4`. La ventana es de milisegundos. Para cerrarla, el alta nueva del pie tendría que usar `resolution=ignore-duplicates` (otro `Prefer` en `upsertLeadRow`).
- En el alta del boletín, `nombre`, `telefono` o `empresa` se validan antes de descartarse: si vienen con un valor inválido (por ejemplo `nombre: ""`), la respuesta es 400. El formulario del pie nunca los manda.
- Las preguntas P1 a P6 de la spec siguen abiertas para Sergio, y ninguna bloquea. El código aplica los supuestos S1 a S9.
- `docs/contenido/sitio-iapro-v3.md:17`, Spec RF-01 y la cabecera de `src/content/sitio.ts` todavía dicen «sin boletín» (spec §8). Dejé el comentario de la cabecera de `sitio.ts`: describe ese documento, que una sesión local tiene que actualizar.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
