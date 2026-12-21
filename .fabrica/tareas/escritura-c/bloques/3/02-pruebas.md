# Pruebas en rojo · bloque 3/6 · RF-53 (tarea escritura-c)

## Contrato que fijan los tests (el constructor lo sigue)
La spec crea los módulos pero no nombra las formas de sus funciones; los tests las fijan así:
- `src/lib/correos/secuencia-escritura.ts` exporta:
  - `pasadaSecuenciaEscritura(deps)` con `deps = { supabase: SupabaseConfig, sitio: string, secreto: string, ahora?: Date, fetchImpl?, sleep?, logger? }` (devuelve `Promise`; el valor no se mira).
  - `armarSalidaSecuencia({ lead: { id, email, nombre?, empresa?, operaciones_mes? }, numero: 1..5, sitio, secreto })` → `{ destinatario, asunto, html, texto, cabeceras, etiqueta }`; `cabeceras` trae `List-Unsubscribe` y `List-Unsubscribe-Post: List-Unsubscribe=One-Click`.
  - `siguienteCorreoSe` queda a criterio del constructor (los tests no lo importan).
- `src/content/email-escritura.ts` exporta `armarCorreoSe(numero, datos)` con `datos = { nombre, operaciones, enlaceAgenda, enlaceBaja, enlacePrivacidad, enlaceSaas, casoConfirmado? }` → `{ asunto, texto, html }`. `nombre` se escapa tal cual llega (el primer nombre lo corta `armarSalidaSecuencia`); `casoConfirmado` ausente = `false`. El cuerpo de `se-e2` sin caso confirmado no nombra Valparaíso (el asunto sí, es literal del diseño) y habla de «primera semana».
- Lectura: una sola petición `GET /rest/v1/leads?…` con `oferta=eq.escritura` y `limit=50`, con `citas` y `lead_eventos` embebidas (cada fila de `leads` trae `citas: [{ estado }]` y `lead_eventos: [{ etapa_venta, creado_en }]`; los campos de `leads` son los del esquema). El simulado devuelve todas las filas sin importar el filtro: **la app debe filtrar quién entra también en código** (consentimiento, calificación, citas, ventana de 2 h a 7 días desde `creado_en`, `correo_estado`).
- Escritura: `POST /rest/v1/salidas?on_conflict=clave` (con `encolarSalida`, cuerpo `{ destino, tipo, clave, carga, lead_id }`), `PATCH /rest/v1/leads?id=eq.<id>` con las columnas `correo_*` e `interes`, y `POST /rest/v1/correo_eventos` con `{ lead_id, codigo, tipo: "enviado" }`.
- `src/lib/email/token.ts`: `firmarToken` y `leerToken` aceptan un uuid; `firmarToken` sigue lanzando con un texto que no sea numérico ni uuid.
- `manejarPendientesSalidas` recibe `sitio?: string`; sin él responde 200 y deja `{"evento":"secuencia_sin_config","falta":"sitio"}` en `logger.error`. Los logs de C14 salen con las claves en este orden: `evento, clave, lead_id, codigo, status`.

## Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| RF-53 · C1 a C13 | `src/lib/correos/secuencia-escritura.test.ts` | «C1 · quién entra a SE recibe se-e1» a «C13 · lo que viene del lead va escapado» | `Error: Cannot find package '@/lib/correos/secuencia-escritura'` (módulo que la spec crea; además `armarCorreoSe` no existe aún en `email-escritura.ts`) |
| RF-53 · C11 (token) | `src/lib/email/token.test.ts` | «C11 · firma y lee el id uuid de un lead de Supabase» | `Error: El ID de HubSpot debe ser numérico` (`firmarToken` no acepta el uuid) |
| RF-53 · C14 | `src/lib/salidas.test.ts` | «C14 · si Supabase falla la pasada sigue y el lead no avanza» | `AssertionError: expected '' to contain '{"evento":"secuencia_no_encolada",…'` |
| RF-53 · C15 | `src/lib/salidas.test.ts` | «C15 · sin sitio la cola sigue funcionando» | `AssertionError: expected '' to contain '{"evento":"secuencia_sin_config","falta":"sitio"}'` |
| RF-53 · enganche (C1/C3 por la ruta) | `src/lib/salidas.test.ts` | «C1 · la pasada de n8n encola se-e1 y marca el lead» | `AssertionError: expected [] to have a length of 1 but got +0` |

## Vuelta 2 · pendiente 3 del aprobador (cabecera de baja)
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| RF-53 · C11 (cabecera) | `src/lib/correos/secuencia-escritura.test.ts` | «C11 · enlaces con token y UTM, sin datos personales» | `expected '<https://ejemplo.cl/email/baja?t=1111…' to be '<https://ejemplo.cl/api/email/baja?t=…'` |

`List-Unsubscribe` debe ser exactamente `<${SITIO}/api/email/baja?t=<token de baja>>` (ruta de API que recibe el POST de un clic, RFC 8058); el cuerpo HTML y el texto siguen con la página `${SITIO}/email/baja?t=` y no nombran `/api/email/baja`. Esta aserción corrige el C11 de `01-spec.md`.
Comando: `pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts` → 1 fallido (C11) · 12 pasados (13). `pnpm typecheck`: sin errores.

## Comando y resumen (vuelta 1)
`pnpm exec vitest run src/lib/correos/secuencia-escritura.test.ts src/lib/email/token.test.ts src/lib/salidas.test.ts`
→ Test Files 3 failed (3) · Tests 4 failed | 24 passed (28). El archivo nuevo no carga (módulo que la spec crea); en `token.test.ts` y `salidas.test.ts` fallan solo los 4 casos nuevos y los demás siguen verdes (el ayudante `pasada` de `salidas.test.ts` ahora pasa `sitio`, sin cambiar sus casos).

`pnpm typecheck`: los únicos errores en mis archivos son TS2305 (`armarCorreoSe` no exportado) y TS2307 (`@/lib/correos/secuencia-escritura`), ambos de lo que la spec crea; desaparecen al construirlo. Sin otro error de tipos.

## Cn sin test vitest
- RF-53 · C16 (S1 sin líneas eliminadas): es el comando de la spec (`git diff origin/dev...HEAD -- 'src/content/email-s1.ts' ':(exclude).fabrica'`) más `pnpm vitest run src/lib/email`, que ya existe y no se toca; se mide en el gate, no en una prueba nueva.
- `siguienteCorreoSe` (decisión pura): se cubre a través de `pasadaSecuenciaEscritura` en C1 a C9; sin prueba propia para no fijar una firma que la spec no da.

## Candado (el constructor no puede editarlos)
- `src/lib/correos/secuencia-escritura.test.ts`
- `src/lib/email/token.test.ts`
- `src/lib/salidas.test.ts`
