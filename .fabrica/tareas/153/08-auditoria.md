VEREDICTO: PASA

INTEGRACIÓN: PASA

# Auditoría ciega · tarea 153 · modo tanda (campaña C: RN-27, RF-65, RF-66, RF-97, INT-1)

- Rama `fabrica/153-campana-correo-s3-s4-boletin`, cabeza `f172122`, medida contra `origin/dev` el 31-dic-2026.
- Leí solo las cinco specs (`01-spec-RN-27.md`, `01-spec-RF-65.md`, `01-spec-RF-66.md`, `01-spec-RF-97.md`, `01-spec-INT-1.md`), la Spec §2.7 por el mapa, las RO del tema (RO-03, RO-06), `CLAUDE.md`, `factory.config.json` y el diff completo (`git diff origin/dev...HEAD -- . ':(exclude).fabrica'`: 23 archivos, +4262/−104).
- Gate medido por mí sobre la cabeza de la tanda (una sola vez, no por bloque): `pnpm test` (TZ=UTC) 65 archivos / 844 pruebas en verde · `pnpm typecheck` 0 · `pnpm lint` 0 errores (28 avisos, ninguno nuevo bloqueante) · `pnpm build` 0.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 153`, salida copiada)

```
CE1 OK · 149 archivos, todos en la spec o en .fabrica/tareas/153/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso de tamaño de `revisor-ux.md` es de la fábrica, no de esta tanda.

## Tabla `<RF> · Cn → OK/FAIL → evidencia`

### RN-27 (bloque 1)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/correos/secuencia-diagnostico.test.ts:895` «RN-27 · C1 · sin la casilla, la baja se queda»; `segmentos.ts:338-342` (`saleDeLaBaja` exige `consentimiento_marketing === true`) |
| C2 | OK | `secuencia-diagnostico.test.ts:912`; ninguna salida con la fila en `baja` |
| C3 | OK | `secuencia-diagnostico.test.ts:934`; `segmentos.ts:354` (`segmentoDe` recalcula con `correo_estado: null`) y `:372-376` (`propuesto.correo_estado = null`); los 4 casos exactos, sin `calificacion` · **Respuesta RF-66 · P3** cumplida |
| C4 | OK | `secuencia-diagnostico.test.ts:962`; `rebote`, `queja`, `convertido`, SE y `consentimiento_marketing: null` → `null` |
| C5 | OK | `secuencia-diagnostico.test.ts:976`; PATCH exacto `{ correo_secuencia: "s3", correo_estado: null }`, sin `@`/`%40` en URL, log `segmento_no_marcado` sin email ni nombre |
| C6 | OK | `secuencia-diagnostico.test.ts:1003`; comando `grep -nE "telefono\|celular" src/content/email-campana.ts src/lib/correos/segmentos.ts src/lib/correos/secuencia-diagnostico.ts` → sin salida (corrido por mí) |
| C7 | OK | `src/content/email-campana.test.ts:380`; cada texto fijo de S3 y cada entrada del catálogo (hoy vacío) está en el diseño §6 normalizado |
| C8 | OK | `email-campana.test.ts:411`; asunto, vista previa, orden de párrafos, «Elegir mi hora: <enlace>», sin nombre y sin empresa |
| C9 | OK | `email-campana.test.ts:434`; el quincenal no contiene `enlaceAgenda`, `/agendar` ni «Elegir» |
| C10 | OK | `email-campana.test.ts:461`; `contenidoS3` salta A2, A1-A3-A1-A3; genérico = `varianteCorreo2(undefined)` + «Una idea mientras tanto:» (`email-campana.ts:264-272`) |
| C11 | OK | `email-campana.test.ts:475`; `CATALOGO_S3` tiene las 6 claves de `PROCESOS` (`email-campana.ts:251-258`) |
| C12 | OK | `email-campana.test.ts:489`; escape, sin `!¡{}` ni marcadores |
| C13 | OK | `email-campana.test.ts:512`; rotación general en orden de `PROCESOS` (`email-campana.ts:290`), estable, genérico sin confirmados · **Respuesta RF-66 · P4** cumplida |
| C14 | OK | `secuencia-diagnostico.test.ts:1028`; `siguienteCorreoS1` retoma en `correo_paso + 1` con `ESPERA_DIAS_S1` (`secuencia-diagnostico.ts:184-193`), nada con `TOTAL_CORREOS_S1` |

### RF-65 (bloque 2)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `secuencia-diagnostico.test.ts:1202`; orden `POST salidas → PATCH leads → POST correo_eventos` (RO-06), PATCH exacto `{ correo_ultimo_envio }` |
| C2 | OK | `secuencia-diagnostico.test.ts:1219`; 14 días nada, 15 días `s3-e2` (`S3_CADENCIA_MS`, `secuencia-diagnostico.ts:402`) |
| C3 | OK | `secuencia-diagnostico.test.ts:1227`; n = 5, 9, 13 invitación (`esInvitacionS3`, `:417`), `/agendar?t=` + `utm_source=email&amp;utm_medium=s3&amp;utm_content=s3-e<n>`, asunto con y sin nombre |
| C4 | OK | `secuencia-diagnostico.test.ts:1250`; k = 0,1,2,3,5 sin `/agendar`, con baja y cabeceras `List-Unsubscribe*` |
| C5 | OK | `secuencia-diagnostico.test.ts:1266`; q = n − ⌊(n−1)/4⌋ (`quincenalDeS3`, `:420`), contenidos A1 A2 A3 A1 A2 A3 |
| C6 | OK | `secuencia-diagnostico.test.ts:1289`; `null` y `"desconocido"` → rotación general (`procesoDe` devuelve `undefined`; `armarSalidaS3`, `:737`) · **Respuesta RF-66 · P4** cumplida |
| C7 | OK | `secuencia-diagnostico.test.ts:1303`; pausa a 90/91 días con filtro `id` + `correo_secuencia=eq.s3`, cuerpo exacto; clic de 89 días o casilla reciente corren el plazo; sin `s3-e<k>` nadie se pausa (`decisionS3`, `:530-540`) |
| C8 | OK | `secuencia-diagnostico.test.ts:1335`; pausado sin actividad: ni POST ni PATCH |
| C9 | OK | `secuencia-diagnostico.test.ts:1372`; PATCH con `correo_estado=eq.pausado` y cuerpo `{ correo_estado: "activo" }`, sin correo; la pasada siguiente encola `s3-e7` |
| C10 | OK | `secuencia-diagnostico.test.ts:1382`; `fecha_consentimiento` posterior a la pausa reactiva igual; ninguna etiqueta `boletin`/`s4-` · **Respuesta RF-66 · P3** cumplida |
| C11 | OK | `secuencia-diagnostico.test.ts:1393`; estados de salida, sin consentimiento, `s1`/`s2`/`s4`, cita futura o sin inicio → nada; `terminado`/`agendo`/`activo` → `s3-e2` |
| C12 | OK | `secuencia-diagnostico.test.ts:1423`; RN-25 frena a un día; sábado e importación sin hacer: ningún GET de S3 |
| C13 | OK | `secuencia-diagnostico.test.ts:1439`; 42703 → `secuencia_sin_migracion`, 500 → `secuencia_supabase_fallido`, S1 sigue encolando `s1-e1`, logs sin email ni nombre |
| C14 | OK | `secuencia-diagnostico.test.ts:1460`; cola en 500: sin PATCH ni evento; después misma clave `secuencia:<id>:s3-e1` con `ignore-duplicates` |
| C15 | OK | `secuencia-diagnostico.test.ts:1473`; 50 de 51, claves de `carga` exactas, sin celular ni `@` en URL |
| C16 | OK | `pnpm vitest run src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts` dentro de la suite en verde; `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts ':(exclude).fabrica' \| grep -E '^-.*it\('` → sin salida (corrido por mí); `integracion-asistencia.test.ts` no cambia |

### RF-66 (bloque 3)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/lead.test.ts:491`; `DESCARTES_BOLETIN` (`lead.ts:141`, transform `:479-483`) |
| C2 | OK | `src/lib/supabase.test.ts:236`; fila exacta con `correo_secuencia: "s4"` (`supabase.ts:62-63`); el cuerpo del embudo no la lleva |
| C3 | OK | `lead.test.ts:511`; los 6 casos fallan, mensaje de privacidad literal (`lead.ts:466-476`) |
| C4 | OK | `src/lib/registroLead.test.ts:351`; secuencia exacta `rpc/lead_por_email → leads?on_conflict=email → HubSpot → marca`, propiedades exactas con `lifecyclestage: "lead"` |
| C5 | OK | `registroLead.test.ts:381`; PATCH exacto `{ consentimiento_marketing: true, fecha_consentimiento }` por id; HubSpot solo email + casilla + fecha (`soloConsentimiento`, `registroLead.ts:530-535`); ningún cuerpo trae calificación, segmento, paso ni `lifecyclestage` · **Respuesta RF-66 · P3** cumplida |
| C6 | OK | `registroLead.test.ts:409`; 500 y `supabase: null` → 202, sin POST/PATCH a `leads`, HubSpot solo casilla, log `lead_supabase_fallido` / `lead_sin_supabase` con la fila |
| C7 | OK | `src/lib/boletin.test.ts:58`; `boletinSchema` (`boletin.ts:88-92`), `leadDelBoletin` = `ALTA` exacto · **Respuestas P1 y P2** |
| C8 | OK | `boletin.test.ts:73`; inválido no envía; válido llama `enviar(lead, "x")` una vez; sin red, `fetch("/api/lead")` una vez y `estado: "listo"` (`boletin.ts:134-139`) |
| C9 | OK | `boletin.test.ts:99`; textos de `/empezar` importados de `landing.ts`, `href="/legal/privacidad"`, 2 casillas sin marcar, `name="website"`, botón «Suscribirme», sin `type="tel"`, «Nombre» ni «Empresa» (`BoletinPie.tsx`) |
| C10 | OK | `boletin.test.ts:121`; `disabled` + «Suscribiendo…», «Listo…» sin botón, errores con resumen y `aria-invalid` en la casilla de marketing |
| C11 | OK | `src/lib/sitio.test.ts:201`; `boletinPie` en `src/content/sitio.ts:58-63`, título y botón en el copy §2.10; comando `grep -nE "Quiero recibir ideas\|Acepto la \|Email de trabajo\|Revisa los campos" src/content/sitio.ts src/components/BoletinPie.tsx` → sin salida (corrido por mí); `/seguridad` y «Términos» siguen prohibidos |
| C12 | OK | `sitio.test.ts:220`; `<BoletinPie` una vez dentro de `esRutaDelSitio` (`SiteFooter.tsx:28-32`) |
| C13 | OK | `email-campana.test.ts:558`; asunto, vista previa y línea final en el diseño §6.6 |
| C14 | OK | `email-campana.test.ts:567`; orden de bloques, sin `enlaceAgenda`, `/agendar`, «Elegir», «agendar», «Agendar» ni el asunto del banco |
| C15 | OK | `email-campana.test.ts:595`; enero–abril A1 D1 V1 A1 (`(a×12 + m − 1) mod N`, `email-campana.ts:405`), nunca A2, HTML igual con y sin proceso, genérico sin confirmados · **Respuesta RF-66 · P4** cumplida |
| C16 | OK | `email-campana.test.ts:619`; `codigoBoletin` en hora de Chile (`mesEnChile`, `:374-385`), escape y sin `!¡{}[` |
| C17 | OK | `secuencia-diagnostico.test.ts:1541`; GET con `correo_secuencia=eq.s4` y `consentimiento_marketing=is.true`, salida exacta, PATCH exacto `{ correo_ultimo_envio, boletin_ultimo_envio }`, evento, orden RO-06 |
| C18 | OK | `secuencia-diagnostico.test.ts:1592` |
| C19 | OK | `secuencia-diagnostico.test.ts:1606`; mismo mes nada, marzo `boletin-2027-03`, sin previo `boletin-2027-02` (`decisionS4`, `:604-612`) |
| C20 | OK | `secuencia-diagnostico.test.ts:1619`; RN-25 con `correo_ultimo_envio` y `boletin_ultimo_envio` |
| C21 | OK | `secuencia-diagnostico.test.ts:1633`; `pausado` también fuera; `oferta: escritura` recibe |
| C22 | OK | `secuencia-diagnostico.test.ts:1658` |
| C23 | OK | `secuencia-diagnostico.test.ts:1673`; 42703/500 con `secuencia: "s4"`, cola en 500 sin marcar, misma clave después |
| C24 | OK | `secuencia-diagnostico.test.ts:1712`; 50 de 51 |
| C25 | OK | `src/lib/integracion-campana.test.ts:741-746` y `:838-842`: DANI sale de las listas de «ningún correo», sus códigos cumplen `/^boletin-\d{4}-\d{2}$/` sin repetir mes; el diff no borra ningún `it(`; en verde |

### RF-97 (bloque 4)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/email/rutas.test.ts:828`; `CODIGO_S2` (`secuencia-escritura.ts:731`), fila `clic`, PATCH `{ correo_clics: 1, correo_ultimo_clic, interes: "caliente" }`, 0 llamadas a `api.hubapi.com` |
| C2 | OK | `rutas.test.ts:854`; `s3-e1`, `s3-c1`, `s3-invita` → PATCH `id=eq.<uuid>` sin filtro de segmento ni estado, `{ correo_estado: "baja", consentimiento_marketing: false }` |
| C3 | OK | `rutas.test.ts:869`; `s2-e2` y `boletin-2027-01` → `queja` |
| C4 | OK | `rutas.test.ts:887`; `condicionDeSalida` (`secuencia-escritura.ts:398-404`): `correo_secuencia=eq.<s>` + `or=(correo_estado.is.null,correo_estado.not.in.(baja,rebote,queja,convertido))`, sin `eq.activo`; S1 y SE siguen con `eq.activo` sin `or=` |
| C5 | OK | `rutas.test.ts:926`; apertura de S2–S4 → `correo_ultima_apertura` (`secuencia-escritura.ts:913-917`), sin `correo_clics` ni `interes` |
| C6 | OK | `rutas.test.ts:946`; clic a 1 minuto no escribe |
| C7 | OK | `rutas.test.ts:955`; `s4-e1` clic `tibio`; `tag: "s3-e1"` (texto) rebote con `correo_secuencia=eq.s3` |
| C8 | OK | `rutas.test.ts:976`; lista literal + `codigoCorreoS3(1|30)` y `codigoBoletin(...)` reconocidos en `tags` y `tag` JSON (`CODIGOS_MEDIDOS`, `secuencia-escritura.ts:743-749`) |
| C9 | OK | `rutas.test.ts:1001`; `aviso-asistencia`, `s5-e1`, `boletin`, `boletin-2027-13`, `s3-x` → 200 sin `fetch`; `codigoSeDelEvento(["s2-e1"])` sigue `null` |
| C10 | OK | `rutas.test.ts:1018`; 503 → 502, `email_supabase_fallido` con `ruta`, sin email ni enlace |
| C11 | OK | `rutas.test.ts:1034`; `codigoDeLaBaja` (`secuencia-escritura.ts:377-381`): `s3`, `s2`, `s4`; `s1-e3` y `se-e2` como hoy |

### INT-1 (bloque 5)
| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/integracion-campana-c.test.ts:651`; Ana `s3-e1..5` en 01-04, 01-19, 02-03, 02-18, 03-05; A7 200, clic, `caliente` |
| C2 | OK | `integracion-campana-c.test.ts:673`; Eva pasa a `s3` y recibe `s3-e1` sin `/agendar` en la misma pasada |
| C3 | OK | `integracion-campana-c.test.ts:686`; pausa exacta el 01-04, clic A3, `activo` el 01-07, `s3-e7..10`, solo `s3-e9` con agenda, nunca vuelve a `pausado` |
| C4 | OK | `integracion-campana-c.test.ts:708`; baja de Brevo, `ninguna` el 01-06, A5 sin `correo_*`, vuelve con A6 en P(02-02) con `s3-e2`, códigos correlativos |
| C5 | OK | `integracion-campana-c.test.ts:749`; rebote de Dani sin `eq.activo`, Carla sigue `baja` |
| C6 | OK | `integracion-campana-c.test.ts:768`; G1 202, primera llamada `rpc/lead_por_email`, fila de Gabi, boletines 01-14, 02-01, 03-01 · **Respuesta P1** |
| C7 | OK | `integracion-campana-c.test.ts:805`; apertura F1, queja F2 apaga, `ninguna` el 02-03 |
| C8 | OK | `integracion-campana-c.test.ts:825`; H1 un PATCH exacto y ningún POST a `leads`, `activo` el 01-21, `s3-e7..9` · **Respuesta P3** |
| C9 | OK | `integracion-campana-c.test.ts:847`; I0 400 sin Supabase, I1 PATCH exacto, P(01-28) `{ correo_secuencia: "s3", correo_estado: null }` + `s3-e1` · **Respuestas P1 y P3** |
| C10 | OK | `integracion-campana-c.test.ts:872`; 10 mensajes, etiquetas reconocidas, quincenales iguales al armado real, invitación con UTM, boletines iguales para Gabi y Fede, sin celular/`undefined`, sin `@` en URL · **Respuesta P4** |
| C11 | OK | `integracion-campana-c.test.ts:940`; `leadDelToken` ok, bajas con `codigo: "s3"` y `"s4"`, nada más después, URLs sin datos personales |
| C12 | OK | `integracion-campana-c.test.ts:981`; 401, 400, `{ ok: false }`, 401 sin Supabase, trampa 200 sin escribir; modelo intacto |
| C13 | OK | `integracion-campana-c.test.ts:1016`; 502 sin marcar, sin duplicar, Brevo 502→200, alta del pie 202 con `lead_supabase_fallido`, logs sin secretos ni datos |
| C14 | OK | Suite en verde; aserciones de «INT-1 · C2/C5/C6» de `integracion-campana.test.ts` (`:741-746`, `:821-853`, `:873-898`): S3 correlativo con 15 días, Dani solo boletines, Carla `se-e1..3` y vuelve a `s3`; grep de `-.*it(` vacío |
| C15 | OK | `pnpm vitest run <los 22 objetivos exactos>` → 29 archivos / 478 pruebas, 0 failed (corrido por mí); `git diff --name-only origin/dev...HEAD -- 'n8n' 'supabase/migrations' 'content/legal' 'docs/_md' 'docs/decisiones-equipo.md' 'src/lib/salidas.ts' 'src/app/api' 'src/app/agendar' 'src/lib/proveedores' … ':(exclude).fabrica'` → sin salida |

## Tabla `clase → Cn → OK/FAIL → evidencia` (medida por mí en el diff completo)

| Clase | Cn de INT-1 | Veredicto | Evidencia propia |
|---|---|---|---|
| navegación | C11 | OK | Único destino nuevo de pantalla: `BoletinPie.tsx:143` → `/legal/privacidad` (`src/app/legal/privacidad/page.tsx` existe). Los correos llevan a `/agendar`, `/email/baja` y `/api/email/baja` (`src/app/agendar/page.tsx`, `src/app/email/baja/page.tsx` existen; `pnpm build` los lista). No hay pantalla nueva: `BoletinPie` se monta en `SiteFooter.tsx:30` dentro de `esRutaDelSitio` |
| permisos | C12 | OK | Sin sesión ni roles (skill `stack-app`). Ningún Route Handler nuevo (`git diff --name-only … src/app/api` vacío). Las puertas que la tanda usa verifican antes de leer: Bearer de Brevo, HMAC de la cola, tokens `agendar`/`baja` que no se cruzan, campo trampa de `/api/lead`; `POST /api/lead` valida con `leadSchema` y responde 400 sin privacidad o sin casilla (`lead.ts:461-477`) |
| estados | C1–C9, C13 | OK | Toda transición la decide el servidor: `s3 → pausado` y `pausado → activo` en `pasadaS3` (`secuencia-diagnostico.ts:941-956`), `baja → null` en `transicionSegmento` (`segmentos.ts:372-376`), `→ rebote/queja/baja` en `aplicarSalidaSe`; la UI (`BoletinPie`) solo captura y envía. El recorrido de punta a punta tiene su test (`integracion-campana-c.test.ts`, 13 casos con las rutas reales) |
| documentos | C10 | OK | Cada correo (quincenal, invitación, boletín) se arma y se compara con datos inventados y `fetch` simulado (`secuencia-diagnostico.test.ts`, `email-campana.test.ts`, `integracion-campana-c.test.ts:872`); Brevo nunca se llama desde la app (`n8n-sin-negocio.test.ts` en verde); ningún secreto ni email real en los tests |

Las cuatro clases tienen al menos un Cn marcado `**Integración:** <clase>` en `01-spec-INT-1.md`.

## Alcance (archivo del diff → dentro / fuera)

Unión de las tablas §4 de las cinco specs. Los 23 archivos del diff están dentro:

| Archivo | Spec que lo nombra |
|---|---|
| `src/lib/correos/segmentos.ts`, `segmentos.test.ts` | RN-27 §4 |
| `src/lib/correos/secuencia-diagnostico.ts`, `.test.ts` | RN-27, RF-65, RF-66 §4 |
| `src/content/email-campana.ts`, `.test.ts` | RN-27, RF-65, RF-66 §4 |
| `src/lib/integracion-campana.test.ts` | RF-65, RF-66, INT-1 §4 |
| `src/lib/lead.ts`, `lead.test.ts`, `supabase.ts`, `supabase.test.ts`, `registroLead.ts`, `registroLead.test.ts` | RF-66 §4 |
| `src/lib/boletin.ts`, `boletin.test.ts`, `src/components/BoletinPie.tsx`, `SiteFooter.tsx`, `src/content/sitio.ts`, `src/lib/sitio.test.ts` | RF-66 §4 |
| `src/lib/correos/secuencia-escritura.ts`, `src/lib/email/rutas.ts`, `rutas.test.ts` | RF-97 §4 |
| `src/lib/integracion-campana-c.test.ts` | INT-1 §4 |

No se tocaron `src/lib/hubspot.ts`, `motor.ts` ni `integracion-asistencia.test.ts` (filas «solo si hace falta»). Fuera de alcance: ninguno.

## Reglas duras

- **Spec, legales y decisiones intactos:** `docs/_md/**`, `content/legal/**`, `docs/decisiones-equipo.md` no cambian (diff vacío, INT-1 · C15). `.claude/`, `.github/`, `scripts/` tampoco.
- **Secretos:** CE2 OK; los tests generan sus secretos con `randomBytes`; ninguna `NEXT_PUBLIC_*` nueva.
- **Pantalla/servidor (`stack-app`):** `BoletinPie.tsx` es `"use client"` e importa solo `@/lib/boletin` (que usa `enviarLead` y `lead.ts`); `grep` de `"use client"` que importe `hubspot`/`supabase`/`registroLead` → vacío.
- **Textos literales (`reglas-proyecto`):** `boletinPie` en `src/content/sitio.ts`; los textos de `/empezar` se importan de `landing.ts`, no se copian; «Suscribiendo…» y «Listo…» salen de la Respuesta P2 y su prueba lo documenta (RO-03).
- **Ley 21.719:** la casilla de marketing nace sin marcar (`BoletinPie.tsx:13`), sin privacidad no se guarda nada (`lead.ts:463-465`), la baja y la queja de Brevo retiran el consentimiento (RF-97 · C2, C3), el celular nunca va a Brevo (RN-27 · C6, RF-65 · C15, INT-1 · C10).
- **`plataforma-datos`:** sin propiedades nuevas de HubSpot; `lifecyclestage = lead` solo en el alta nueva con `paso = contacto`; el lead existente recibe solo casilla y fecha; email siempre en el cuerpo (`rpc/lead_por_email`); las columnas que S3/S4 escriben ya existen en las migraciones aplicables (`20261214120000:12` `correo_secuencia`, `20261230120000:22-23` `correo_pausado_en`, `boletin_ultimo_envio`); ninguna migración nueva.
- **`plataforma-automatizacion`:** claves recalculables e idempotentes (`secuencia:<id>:s3-e<n>`, `secuencia:<id>:boletin-<aaaa-mm>`), encolar antes de marcar (RO-06), `src/lib/salidas.ts` y `n8n/**` sin cambios, `n8n-sin-negocio.test.ts` en verde, la app no llama a Brevo.
- **Skill vs spec:** ninguna skill choca con las specs; RN-27 § P3 ya se resolvió a favor de la skill (clave idempotente) y el código lo cumple (C14).

## Comandos que corrí

| Comando | Resultado |
|---|---|
| `git fetch origin dev` · `git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'` | 23 archivos, +4262/−104 |
| `node scripts/fabrica/alcance.mjs verificar 153` | CE1–CE3 OK, carril `completo`, CUMPLE |
| `TZ=UTC pnpm test` | 65 archivos, 844 pruebas, 0 failed |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 · 0 errores, 28 avisos (dos nuevos en `lead.test.ts:420,512`, variables `_` sin usar) |
| `pnpm build` | exit 0 |
| `TZ=UTC pnpm vitest run <22 objetivos de INT-1 · C15>` | 29 archivos, 478 pruebas, 0 failed |
| `git diff --name-only origin/dev...HEAD -- <lista de INT-1 · C15> ':(exclude).fabrica'` | sin salida |
| `git diff … -- src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts … \| grep -E '^-.*it\('` | sin salida |
| `grep -nE "telefono\|celular" …` (RN-27 · C6) · `grep -nE "Quiero recibir ideas\|…" …` (RF-66 · C11) | sin salida |

## Observaciones (no son FAIL; para quien siga)

1. `registroLead.ts:530-535` arma el lead «solo casilla» con `as unknown as Lead` (sin `paso`, que el tipo exige). Funciona porque `toHubSpotProperties` solo manda lo definido (`hubspot.ts:14-17`), pero es una mentira de tipos; una firma `Partial<Lead>` en `toHubSpotProperties` la evitaría. Severidad baja.
2. `urlLeadsS3` (`secuencia-diagnostico.ts:469`) lee a los `pausado` solo si su clic o su casilla son de los últimos 30 días (`S3_REACTIVA_VENTANA_MS`). La spec no lo fija; con la pasada cada 10 minutos no deja a nadie fuera, pero es un supuesto no escrito en la spec de RF-65.
3. Los códigos de S3 son `s3-e<n>` (Spec RF-97) y el boletín `boletin-<aaaa-mm>` (diseño §6.6); el webhook reconoce las dos familias. La decisión de retirar una familia de la Spec o del diseño sigue abierta para Sergio (`01-spec-RF-97.md` §7 P1).
4. Pasos fuera del PR que las specs dejan a Sergio: aplicar `20261230120000_campana_segmentos.sql` en producción, confirmar casos del banco (hoy vacío: todo quincenal y boletín sale con el genérico) y actualizar la columna «Estado» de RF-65, RF-66, RF-97 y RN-27 en la Spec con `pnpm spec:mapa`.
