# Recepción · tarea 74 · Tanda: escritura B · landing /escritura, flujo por pasos, demo y avisos

- **Interfaz:** `APP` (todo el producto)
- **Tipo:** feat · **Scope:** `embudo-iapro`

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-45 | 294 · 1 (§6.4) | Landing `/escritura` con textos de `src/content/escritura.ts` (diseño §12.1). Sin ⚠ |
| RN-17 | 303 · 1 (§6.4) | Calificación de la oferta `escritura` (`src/lib/ofertas/escritura.ts`). Textos de descarte: diseño §12.4 |
| RF-46 | 295 · 1 (§6.4) | `/escritura/empezar` reutiliza `Funnel` con la oferta; 4 preguntas (diseño §12.3) |
| RF-47 | 296 · 1 (§6.4) | Agenda con `calendlyUrlEscritura`; webhook de Calendly guarda `citas` y encola el negocio |
| RF-48 | 297 · 1 (§6.4) | Dos avisos por la cola (`salidas`, destino `correo`); textos de `src/content/email-escritura.ts` (diseño §12.6) |
| RF-49 | 298 · 1 (§6.4) | `/escritura/gracias` con el video solo si hay ID y el menú del sitio |
| §6.2 | 263 · 14 | Rutas de la oferta (de contexto: archivos y rutas que nombran RF-45 a RF-49) |
| RN-16 | 288 · 1 (§6.3) | Contexto: la persona sigue avanzando aunque falle un servicio (ya cubierto por la tanda A) |

Fuente de los textos: `docs/embudo-escritura/01-diseno-construccion.md` §12.1 a §12.6 (líneas 274 a 365). Plan: `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda B (líneas 85 a 95).
Fuente visual: `docs/embudo-escritura/v0/landing/` y `docs/embudo-escritura/v0/flujo/` (existen; la tanda A ya dejó la migración y los adaptadores).

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | textos y landing | RF-45 | sí |
| 2 | calificación de la oferta | RN-17 | no |
| 3 | flujo y preguntas | RF-46 | sí |
| 4 | agenda y citas | RF-47 | no |
| 5 | avisos al prospecto y al dueño | RF-48 | no |
| 6 | gracias y menú | RF-49 | no |
| 7 | integración | INT-1 | no |

Orden: el flujo (k 3) consume la calificación por oferta (RN-17), por eso la calificación va antes. El orden sugerido del issue es opcional.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `src/content/escritura.ts` | a crear | Textos literales de la landing, flujo y gracias (RF-45, §12.1 a §12.5) |
| `src/content/email-escritura.ts` | a crear | Textos de los avisos de la cita (RF-48, §12.6) |
| `src/lib/escritura.test.ts` | a crear | Prueba «tal cual» de los textos y de los UTM del botón de demo (RF-45, RF-49) |
| `src/app/escritura/page.tsx` | a crear | Landing de venta (RF-45) |
| `src/components/escritura/` | a crear | Secciones de la landing, adaptadas desde `docs/embudo-escritura/v0/landing/` (sin lo simulado) |
| `src/lib/ofertas/escritura.ts` y `escritura.test.ts` | a crear | Calificación y descarte de la oferta (RN-17) |
| `src/app/escritura/empezar/page.tsx` | a crear | Flujo por pasos de la oferta (RF-46) |
| `src/app/escritura/gracias/page.tsx` | a crear | Demo agendada (RF-49) |
| `src/lib/avisos.ts` y `avisos.test.ts` | a crear | Arma los dos avisos con hora de Chile (RF-48) |
| `src/components/funnel/Funnel.tsx` | existe | Recibe textos, preguntas y calificación por oferta; sin oferta usa `landing.ts` (RF-46) |
| `src/components/funnel/ContactStep.tsx`, `QuestionStep.tsx`, `CelularStep.tsx`, `ScheduleStep.tsx`, `DiscardScreen.tsx`, `Encabezado.tsx`, `ui.tsx` | existe | Piezas a reutilizar; no se duplican |
| `src/app/empezar/page.tsx` | existe | `/empezar` no cambia de comportamiento (RF-46) |
| `src/content/landing.ts` | existe | Textos del Diagnóstico; no cambian |
| `src/lib/calificacion.ts`, `src/lib/embudo.ts`, `src/lib/enviarLead.ts`, `src/lib/lead.ts` | existe | Diagnóstico y envío del lead; reutilizar y parametrizar por oferta |
| `src/lib/calendly.ts` | existe | Ruta de gracias según la oferta (RF-49) |
| `src/lib/calendly-webhook.ts` y `src/app/api/calendly/route.ts` | existe | Guardar la cita en `citas` y encolar el negocio (RF-47) |
| `src/lib/salidas.ts` y `src/lib/supabase.ts` | existe | Encolar `crm` y `correo`; `citas` y `etapa_venta` (RF-47, RF-48) |
| `src/lib/proveedores/agenda.ts` | existe | `urlReserva` del adaptador de agenda, si RF-47 lo usa |
| `src/config/publico.ts` | existe, sin las claves de escritura | Agregar `calendlyUrlEscritura`, `saasEscrituraUrl` y `videoComoFuncionaYoutubeId` (RF-45, RF-47, RF-49) |
| `src/content/sitio.ts` y `src/components/SiteHeader.tsx` | existen | Menú del sitio con «Escritura en un clic» (RF-45, RF-49) |
| `src/content/recordatorios.ts` y `src/lib/recordatorios.ts` | existen | RF-48 dice que los recordatorios de RF-28 salen con los textos de la oferta (ver Dudas) |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | existe | Tablas `citas` y `salidas` ya creadas por la tanda A; esta tanda no migra |

## Riesgo previsible
**medio.** Toca la capa de servidor (`src/app/api/calendly/route.ts`, por `src/app/api/**`, riesgo medio). Puede pasar de 400 líneas de código cambiadas (límite `frenos.limite_lineas_riesgo`), por el código de v0 adaptado. No toca rutas del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) ni `alto`.

## Pedidos hermanos
| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número (tanda D) | Enlace del SaaS con token (RF-54) en el botón de prueba gratis de la landing y de gracias. En esta tanda ese botón va a `saasEscrituraUrl` sin token | Spec §6.4 RF-45 y RF-49; Spec §6.7 RF-54; `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda D |
| sin número (tanda D) | Página `/escritura/videos` (RF-56) y `enlaces-saas.ts` | Spec §6.2 y §6.4; plan §Tanda D |
| sin número (tanda C) | Negocio creado y movido en el CRM (RF-51, RF-52) y la secuencia SE (RF-53). Esta tanda solo encola el negocio (RF-47) | Spec §6.5 y §6.6; plan §Tanda C |
| sin número (TBD-21) | Prueba social, oculta hasta TBD-21 (RF-45 dice que no se construye) | Spec §6.4 RF-45 |

## Dudas
- **Orden de bloques.** Se reordenó (RN-17 antes del flujo) porque `Funnel` necesita la calificación por oferta. Sin decisión de producto.
- **Prueba gratis sin token.** Hasta la tanda D, el botón a la prueba gratis (RF-45, RF-49) lleva a `saasEscrituraUrl` sin token. Supuesto a escribir en la spec de los bloques 1 y 6. El token lo pone RF-54 (pedido D). Ver «Pedidos hermanos».
- **Claves de `src/config/publico.ts`.** Hoy no existe ninguna clave de escritura. Esta tanda agrega `calendlyUrlEscritura`, `saasEscrituraUrl` y `videoComoFuncionaYoutubeId` vacías. La tanda D solo las completa.
- **Oferta del evento de Calendly (RF-47).** La Spec dice «según el evento», pero Calendly no trae la oferta por sí solo. Supuesto para la spec: la oferta se toma de la fila de `leads` por email (ya guarda `oferta`); sin fila, se trata como `diagnostico`. Sin decisión de producto.
- **Recordatorios de RF-28 (RF-48).** RF-48 pide que salgan con los textos de la oferta, pero `src/content/recordatorios.ts` es del Diagnóstico y su criterio no lo prueba. Supuesto: se hace en el bloque 5 con una prueba propia. Si `<responsable>` lo quiere en otro pedido, lo dice.
- **`EMAIL_AVISOS_DUENO`.** Es un correo personal: va en las variables de Railway, nunca en el repo ni en un test. Sin esa variable, el aviso al dueño no se encola y queda en los logs (RF-48). Lo pone `<responsable>` como paso suyo; no bloquea la construcción.
- **Textos de descarte y gracias.** Los textos de §12.4 y §12.5 vienen del diseño tal cual; ningún componente escribe un texto propio.
- Sin adjuntos (`<T>/adjuntos/INDICE.md` no existe).
