# Construcción · tarea escritura-c · bloque 4/6 · RN-20 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/correos/secuencia-escritura.ts` | M | sección nueva «RN-20 · la medición por clic»: `codigoSeDelEvento` (etiqueta de `tags` o de `tag`), `tipoDelEvento` (evento de Brevo → `tipo` de `correo_eventos`, con `spam` → `queja`), `interesDecaidoSe`, `clicQueCalienta` (agenda o el origen de `SAAS_ESCRITURA_URL`, S4) y `medirEventoSe` (RPC → `correo_eventos` → PATCH de `leads`). Además la pasada lee `correo_ultimo_clic` e `interes` y guarda el interés decaído (`guardarInteresDecaido`, P2) |
| `src/lib/email/rutas.ts` | M | `EventoBrevoDeps.supabase`; `manejarEventoBrevo` mide en Supabase lo que trae código `se-e<n>` y exige `HUBSPOT_TOKEN` solo en la rama de la S1; `supabaseNoDisponible` (502 con `email_supabase_fallido`); `eventoBrevoSchema` conserva `tags`/`tag` |
| `src/app/api/email/brevo/route.ts` | M | pasa `supabase: leerConfigSupabase(process.env)` |
| `supabase/migrations/20261221120000_lead_correo_por_email.sql` | A | función `lead_correo_por_email(p_email text)` de solo lectura (`stable`, sin `security definer`, `set search_path = ''`), con `revoke` a `public, anon, authenticated` y `grant execute` a `service_role` |
| `docs/brain/migraciones-aplicadas.md` | M | fila de la migración nueva con estado `pendiente` (RO-02) |

No se tocó ningún archivo de test (candado) ni `n8n/**`, ni `src/lib/email/secuencia.ts`, ni `src/lib/enlaces-saas.ts`.

## Criterios → test que lo cubre
- C1 → `src/lib/correos/secuencia-escritura.test.ts` › «RN-20 · C1 · el código sale de tags o de tag»
- C2 → `src/lib/email/rutas.test.ts` › «RN-20 · C2 · un clic en la agenda con etiqueta se-e1 queda en Supabase»
- C3 → secuencia-escritura.test.ts › «RN-20 · C3 · el primer clic en otro enlace deja tibio»
- C4 → secuencia-escritura.test.ts › «RN-20 · C4 · dos clics dejan caliente»
- C5 → secuencia-escritura.test.ts › «RN-20 · C5 · un clic en el enlace del SaaS deja caliente»
- C6 → secuencia-escritura.test.ts › «RN-20 · C6 · el clic que no cuenta no escribe nada»
- C7 → secuencia-escritura.test.ts › «RN-20 · C7 · la apertura solo se guarda»
- C8 → secuencia-escritura.test.ts › «RN-20 · C8 · rebote y queja quedan como evento»
- C9 → secuencia-escritura.test.ts › «RN-20 · C9 · el decaimiento es a 7 y 30 días»
- C10 → secuencia-escritura.test.ts › «RN-20 · C10 · la pasada guarda el interés decaído»
- C11 → rutas.test.ts › «RN-20 · C11 · un evento de la S1 sigue midiéndose en HubSpot»
- C12 → rutas.test.ts › «RN-20 · C12 · la medición de SE no necesita HUBSPOT_TOKEN»
- C13 → rutas.test.ts › «RN-20 · C13 · sin configuración de Supabase responde 503»
- C14 → rutas.test.ts › «RN-20 · C14 · Supabase caído responde 502 sin datos personales»
- C15 → rutas.test.ts › «RN-20 · C15 · un email que no está en leads se acusa sin escribir»
- C16 → rutas.test.ts › «RN-20 · C16 · el email va en el cuerpo, nunca en la URL»
- C17 → `src/lib/migracion-lead-correo.test.ts` › «RN-20 · C17 · la función solo lee leads y queda en el registro»

Verificación local: `pnpm exec vitest run` → 42 archivos, 479 pruebas en verde (los 3 de la tarea: 49) ·
`pnpm typecheck` sin errores · `pnpm lint` 0 errores (21 avisos, todos previos salvo `ENLACE_AGENDA` sin usar, que está
en un archivo del candado) · `pnpm brain:check` y `pnpm spec:check` sin errores ·
`node scripts/fabrica/alcance.mjs verificar escritura-c` → CE1, CE2, CE3 CUMPLE (CE4 no aplica).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: primera vuelta.

## Desvíos
- **Firma de `codigoSeDelEvento`.** El contrato de `02-pruebas.md` la declara `(evento: { tags?: unknown; tag?: unknown })`,
  pero el test la llama con `{ event: "click" }` y TypeScript rechaza la propiedad de más (TS2353). Se exportó el tipo
  `EventoConEtiqueta = { tags?: unknown; tag?: unknown; [clave: string]: unknown }`: mismo comportamiento, admite el
  evento completo ya parseado. El test del candado no se tocó.
- **`HUBSPOT_TOKEN` en `/api/email/brevo`.** Antes faltaba el token y la ruta respondía 502 de entrada; ahora el chequeo
  está dentro del lazo, en la rama de la S1 (C12). Efecto lateral querido: un cuerpo que solo trae eventos de SE, o
  eventos que no se usan, responde 200 sin token. Ningún test de RF-36 cambió de resultado.
- **`tipoEventoBrevo` devuelve `spam`** y la columna de `correo_eventos` se llama `queja`: la traducción vive en
  `tipoDelEvento`, dentro de este módulo. No se tocó la S1.
- Nada más fuera del alcance SÍ.

## Notas para el responsable (fuera de alcance, no aplicadas · FA-128)
- **Versión repetida de la migración.** `20261221120000_lead_correo_por_email.sql` comparte el prefijo
  `20261221120000` con `20261221120000_crm_negocio_id.sql`, ya en el repo, y el CLI de Supabase pide versiones únicas.
  El nombre lo fija la spec §4 y lo lee el test del candado (C17), así que se construyó tal cual: si se renombra (por
  ejemplo `20261221130000_…`), hay que ajustar C17 en el mismo cambio. Ya lo había avisado `02-pruebas.md`.
- **El decaimiento solo alcanza a quien la pasada lee.** `urlLeads` trae los leads de las tres ramas de RF-53; un lead
  con `correo_estado = "terminado"` fuera de esas ramas conserva su último `interes` aunque pasen 7 o 30 días. RN-20 no
  nombra otra pasada y ampliar el `or=` cambiaría a quién le toca correo (RF-53, recién cerrado), así que se dejó como
  está. Si Sergio quiere el interés al día de todos, es una pasada propia con su issue.
- **Un evento repetido de Brevo suma otro clic** (riesgo de repetición de §6 de la spec y P3): `correo_eventos` no tiene
  clave única, igual que hoy en la S1. Cambiarlo es otra migración.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. El único roce es la firma de `codigoSeDelEvento` (ver «Desvíos»), y se resolvió del lado del código.
