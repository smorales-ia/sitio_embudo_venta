# Construcción · tarea 125 · bloque 2/3 «webhook de conversión» (RF-55 · RN-21) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/conversion.ts` | A | `manejarConversion(deps)`, `RUTA_CONVERSION`, `TOLERANCIA_CONVERSION_S = 300`, `ETAPA_POR_EVENTO` y `cuerpoConversionSchema` (zod). Orden fijo secreto (503) → firma con 300 s (401) → Supabase (503) → JSON (400) → zod (200 sin escribir, log `conversion_ignorada` con solo los nombres de los campos) → repetición por `conversiones` (200 sin efectos) → lead por token `saas` (uuid) y si no por `rpc/lead_por_email` → `GET leads?id=eq.…&select=id,etapa_venta,crm_negocio_id` → lead nuevo (422 sin `privacidadAceptadaEn`) o etapa por `etapaAAplicar(…, "conversion")` + `filtroEtapaAplicable` → `saas_plan` en un `PATCH` aparte → negocio por la cola (`encolarMoverNegocio` o `encolarSalida` tipo `negocio`, clave `negocio:<id>`) solo si la etapa se escribió → `aplicarSalidaSe("convertido")` → `POST conversiones` al final con `ignore-duplicates`. Reutiliza `pedirSupabase`, `encolarSalida`, `encolarMoverNegocio`, `aplicarSalidaSe`, `leerToken`, `emailSchema`, `OFERTAS` y el patrón de `crm-etapas.ts` (FA-125) |
| `src/app/api/conversion/route.ts` | A | Route Handler `POST` delgado: `request.text()`, `x-iapro-firma`, `CONVERSION_HMAC_SECRET`, `N8N_HMAC_SECRET`, `leerConfigSupabase`; sin export de runtime |
| `src/lib/firma.ts` | M | `verificarFirma` recibe `toleranciaS?` (por defecto `TOLERANCIA_FIRMA_S = 180`, sin cambio para Calendly y n8n) |
| `src/lib/correos/secuencia-escritura.ts` | M | `salidaSe("convertido")` → `{ cuerpo: { correo_estado: "convertido" }, soloActivo: true }` y comentarios de `salidaSe` / `SalidaSeDeps.tipo` |

No se tocaron `src/lib/enlaces-saas.ts` (RN-21 · C1 y C2 pasan con lo del bloque 1) ni ningún test del candado.

## Criterios → test que lo cubre
Corrida: `pnpm exec vitest run src/lib/conversion.test.ts src/lib/firma.test.ts src/lib/correos/secuencia-escritura.test.ts src/lib/enlaces-saas.test.ts` → 4 archivos, 62 casos en verde.
- RF-55 · C1, C2, C3, C5 a C22 → `src/lib/conversion.test.ts` › «RF-55 · Cn · …» (un caso por Cn), verdes.
- RF-55 · C4 → `src/lib/firma.test.ts` › «RF-55 · C4 · la tolerancia compartida no cambia», verde.
- RF-55 · C22 (complemento) → `grep -rn "NEXT_PUBLIC_CONVERSION" src` sin salida (código 1).
- RF-55 · C23 → `src/lib/correos/secuencia-escritura.test.ts` › «RF-55 · C23 · convertido saca de SE solo a un activo», verde.
- RN-21 · C1 → `src/lib/enlaces-saas.test.ts` › «RN-21 · C1 · nunca el email», verde.
- RN-21 · C2 a C6 → `src/lib/conversion.test.ts` › «RN-21 · Cn · …», verdes; C2 además con
  `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` sin salida y código 1.
- RN-21 · C7 → `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` vacío.

Además: `pnpm typecheck` sin errores; `eslint` de los 4 archivos con 0 errores (1 aviso previo, `_ahora` en
`secuencia-escritura.ts:257`, que no es de este bloque); `pnpm test` completo 47 archivos y 566 casos en verde;
`node scripts/fabrica/base-vigente.mjs revisar --spec …/01-spec.md` → 0 («SIN PLANTILLAS»);
`node scripts/fabrica/alcance.mjs verificar 125` → CE1 a CE3 OK, carril `sin-ui`.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de comportamiento. Decisiones menores dentro de la spec:
  - El token `saas` solo se usa si nombra un uuid (los tokens numéricos son de contactos de HubSpot, S1): si no, la búsqueda va por email.
  - Si `lead_por_email` encuentra el lead pero el `GET` por id no lo devuelve (cambió entre las dos lecturas), 502 con
    `conversion_supabase_fallido` (`paso: "lead"`, `status: 404`): el SaaS reintenta y nada se escribe a medias.
  - A un lead **recién creado** no se le llama `aplicarSalidaSe`: no está en ninguna secuencia (evita un `PATCH` inútil).
  - Un lead nuevo con `plan_contratado` y `plan` nace con `saas_plan` en el mismo `POST` (Spec RF-55 «guarda `saas_plan`»).
  - El `POST` a `conversiones` lleva `plan` cuando el SaaS lo manda (columna `plan` de la tabla); sin `plan`, no va la clave.
  - Al terminar bien se deja `conversion_registrada` (evento del SaaS, id del lead, `nuevo`, etapa escrita); la repetición
    deja `conversion_repetida`. Ningún log lleva email, token, secreto ni `idExterno`.

## Notas fuera de alcance (FA-128)
- La pregunta abierta RF-55 · P1 (clave `negocio:<lead.id>` compartida con Calendly) queda como está: se siguió la Respuesta al pie de la letra.
- El `PATCH` de la etapa usa `return=minimal` (como `crm-etapas.ts`): si el filtro de RN-18 no calza porque la etapa
  cambió entre la lectura y la escritura, igual se encola el negocio con la etapa «enviada» (S9 de la spec la define así).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
