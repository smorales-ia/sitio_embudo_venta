# Recepción · tarea 125 · Tanda: escritura D · cierre en línea (contrato embudo → SaaS)

- **Interfaz:** APP | transversal no
- **Tipo:** feat · **Scope:** embudo-iapro

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-54 | 333 (§6.7) · tabla §6.7 líneas 327–339 | Estado «pendiente». La parte anónima ya está hecha (`src/lib/enlaces-saas.ts`); falta el token `l` |
| RF-55 | 334 (§6.7) · tabla §6.7 líneas 327–339 | Estado «pendiente». Tolerancia de 5 min para esta ruta (no la de 180 s compartida) |
| RN-21 | 338 (§6.7) | Estado «pendiente». Criterio: `grep` de `mercadopago\|tarjeta\|password` sobre `enlaces-saas.ts` y `conversion.ts` |
| RNF-07 | 215 (§4) | `CONVERSION_HMAC_SECRET` nuevo: solo servidor y Railway, nunca en repo ni tests |

Fuera de esta tanda (ya construido, el pedido lo dice): RF-56 y RN-22 (#106, PR #107). Su estado en §6.8 está desactualizado; ver Dudas.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| src/lib/enlaces-saas.ts | existe | Agregar el token `l` (RF-54). Hoy solo arma la URL anónima |
| src/lib/enlaces-saas.test.ts | a crear | Criterios de RF-54 y RN-21 (la Spec los nombra) |
| src/lib/email/token.ts | existe | Agregar `"saas"` a `USOS_TOKEN` (propósito distinto de `agendar` y `baja`) |
| src/lib/email/token.test.ts | existe | Prueba de que un token `saas` no vale para `agendar` |
| src/lib/firma.ts | existe | Tolerancia parametrizable por ruta (5 min solo para conversión); la constante de 180 s se conserva para Calendly y n8n |
| src/lib/conversion.ts | a crear | Lógica pura de RF-55: buscar lead (token, luego email con `lead_por_email`), crear, etapas, idempotencia |
| src/lib/conversion.test.ts | a crear | Criterios de RF-55 con `fetch` simulado |
| src/app/api/conversion/route.ts | a crear | Route Handler `POST /api/conversion` (firma, zod, 401/503) |
| src/lib/salidas.ts | existe (no se toca) | Encolar la salida `crm` `mover_negocio` y la salida de la secuencia, por su API existente |
| src/lib/correos/secuencia-escritura.ts | existe (revisar) | Detención de la secuencia SE (RN-19), mecanismo de la tanda C |
| src/lib/ofertas/escritura.ts | existe | Uso de `enlaces-saas` ya presente; sin cambio previsto |
| supabase/migrations/20261216120000_lead_por_email.sql | existe | Función `lead_por_email` para buscar por email (no se migra nada nuevo) |
| supabase/migrations/20261214120000_embudo_escritura.sql | existe | Tabla `conversiones` ya aplicada (no se migra nada nuevo) |
| docs/_md/Embudo_iapro_Especificacion_v0_4_0.md | existe | Actualizar el Estado de RF-54, RF-55, RN-21 (y RF-56, RN-22 si se confirma) |
| docs/brain/spec-mapa.md | existe | Regenerar con `pnpm spec:mapa` en el mismo PR |

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | enlace con token saas | RF-54 | no |
| 2 | webhook de conversión | RF-55, RN-21 | no |
| 3 | integración | INT-1 | no |

## Adjuntos
No hay adjuntos en el pedido (no existe `adjuntos/INDICE.md`).

## Riesgo previsible
**Alto** en el conjunto, por dos motivos:
- `docs/_md/**` (alto por contrato) al actualizar el Estado de la Spec. Sin ese cambio de Spec, el código queda en medio.
- Según el código: `src/app/api/**` nuevo que recibe un webhook (medio, la capa de servidor), `src/lib/firma.ts` y `src/lib/email/token.ts` (bajo, pero tocan firmas compartidas con Calendly y n8n) y el secreto nuevo `CONVERSION_HMAC_SECRET` (revisor-seguridad).
- El token `l` se firma con `N8N_HMAC_SECRET`. Si se arma en el navegador, el secreto queda expuesto: bloqueante (ver Dudas, primer punto).
- Ninguna ruta del candado (`.claude/`, `.github/`, `*.check.mjs`, FIJAS) entra en esta tanda.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| #106 (PR #107) | RF-56 y RN-22: `/escritura/videos` ya construida y en producción; no se vuelve a construir ni se vuelve a poner el desvío | issue #125 · Notas; `docs/embudo-escritura/02-plan-construccion-tandas.md` §5 tanda D |
| tanda E (sin número en el pedido) | RF-57, RF-58, RF-59 (publicaciones y respuesta automática) | `docs/embudo-escritura/02-plan-construccion-tandas.md` §5 |

## Dudas
- **Dónde se firma el token `l` (RF-54).** El pedido dice «firmar `lead.id` en `src/lib/enlaces-saas.ts`», pero ese archivo lo importan componentes de navegador (`src/components/escritura/BotonPruebaEscritura.tsx`, la landing y `/escritura/gracias`), y `N8N_HMAC_SECRET` es solo de servidor (skill `plataforma-automatizacion`, RNF-02). Propuesta: el token se arma en el servidor (donde ya hay lead) y llega al cliente como dato, sin el secreto; sin lead, la URL va sin `l` (RF-54). El redactor lo resuelve con la Spec; no se firma nada en el cliente.
- **Lead nuevo sin aceptación de privacidad (RF-55).** La Spec dice que se crea el lead con `privacidad_aceptada_en` «la informada», pero si el SaaS no la manda, `CLAUDE.md` (innegociable 1 y RN-05) no permite guardar nada. Propuesta: si el lead no existe y falta `privacidadAceptadaEn`, responder 422 sin crear. El redactor lo deja escrito en la spec; si `<responsable>` opina distinto, lo corrige en la revisión.
- **Salida de la secuencia (RN-19, criterio «detiene la secuencia»).** El mecanismo de detención ya existe de la tanda C (`escritura-c`, baja global y detención al agendar). El redactor debe reutilizarlo, no duplicarlo (`src/lib/correos/secuencia-escritura.ts`).
- **Salida `crm` para mover el negocio.** El tipo `mover_negocio` ya está en `src/lib/salidas.ts` (tanda C). Su clave idempotente sale de `saas + evento + idExterno` (RF-55).
- **Corrección de Estado en §6.8 (RF-56, RN-22).** El pedido la pide en Notas («corrige ese estado»). Es un cambio de Spec (alto por contrato), fuera de los requisitos de esta tanda. Propuesta: incluirla en la misma actualización de Estado de la Spec, porque es el mismo archivo y es un dato del pedido. `<responsable>` puede pedir que se quite.
- **Secreto nuevo.** `CONVERSION_HMAC_SECRET` lo pone `<responsable>` en Railway production (y dev, si quiere que dev acepte conversiones). Sin el secreto la ruta responde 503. Es un paso suyo: no lo intenta ningún agente.
- **Lado del SaaS.** Lo construye `smorales-ia/SASS` con su propio issue. No entra aquí.
- **Multiple RF:** la tanda trae 3 requisitos (RF-54, RF-55, RN-21) y el pedido es una tanda (`modo tanda`). Se respeta; no hace falta partir.
