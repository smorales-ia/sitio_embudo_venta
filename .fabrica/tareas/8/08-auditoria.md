VEREDICTO: PASA

# Auditoría ciega · tarea 8 · vuelta 1 · Celular después de calificar (RF-23, RF-24)

- Rama: `fabrica/8-celular-despues-de-calificar` · HEAD auditado: `501b238d58993dccddbd3465fcdf853d53ae630b`
- Diff medido: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 9 archivos, +298 / −44.
- Leído: `01-spec.md`, el diff completo, `Funnel.tsx`, `CelularStep.tsx`, `enviarLead.ts`, `ui.tsx` (por Grep), Spec §1.2 y
  §2.1 por el mapa (RF-13, RF-15, RF-17, RF-23, RF-24, RN-03, RN-04), `docs/decisiones-celular-recordatorios-email.md` §1,
  las 4 skills de proyecto. No leí informes 00, 02–07, `contexto.md`, `estado.json`, `issue.md` ni capturas ajenas.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 8`, salida literal)

```
CE1 OK · 36 archivos, todos en la spec o en .fabrica/tareas/8/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```
CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de un archivo que el diff no toca
(`.claude/agents/revisor-ux.md` no está en los 9 archivos); viene de `dev`.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/lead.test.ts` › «C1 · contactoSchema acepta un contacto sin teléfono» ✓ (vitest verbose). `src/lib/lead.ts:49-56` `contactoSchema` sin `telefono`; zod descarta la clave sobrante. |
| C2 | OK | «C2 · contactoSchema da mensajes por campo sin teléfono» ✓; afirma claves exactas `aceptaPrivacidad, email, empresa, nombre` y los 4 literales. |
| C3 | OK | «C3 · textos del paso de contacto y de la pantalla del celular» ✓. `src/content/landing.ts:52-57` campos `nombre, email, empresa`; `:75-86` `pasoCelular` con los 7 valores. Contrastado con `docs/decisiones-celular-recordatorios-email.md:32-36` (título, etiqueta, ayuda, botón y error idénticos). |
| C4 | OK | «C4 · normaliza con +56 por defecto» ✓ ×3 (`9 1234 5678`, `+56 9 1234 5678`, `56912345678` → `+56912345678`). |
| C5 | OK | «C5 · rechaza con el mensaje de hoy» ✓ ×2 (`+56 `, `123`); mensaje = `pasoCelular.error`. `src/lib/lead.ts:42-45` `telefonoSchema` usa `pasoCelular.error`. |
| C6 | OK | `src/lib/embudo.test.ts` › «C6 · el celular va entre el plazo y la agenda» ✓. `src/lib/embudo.ts:14` `SECUENCIA = ["contacto", ...PREGUNTAS, "celular", "agenda"]`. `Funnel.tsx:134` barra con `total={SECUENCIA.length}` (7) → «Paso 6 de 7». |
| C7 | OK | «C7 · solo quien califica ve el celular» ✓ y «C7 · el resultado de calificar decide el paso…» ✓. `src/lib/embudo.ts:21-23`. |
| C8 | OK | «C8 · la 4.ª llamada lleva solo email, paso agenda y celular» ✓ (`toEqual`, claves exactas, `leadSchema.safeParse` true). `src/lib/embudo.ts:29-34`. |
| C9 | OK | `src/lib/hubspot.test.ts` › «C9 · envía phone con paso agenda» ✓ (sin `lifecyclestage` ni `iapro_calificacion`). `src/lib/hubspot.ts` sin cambios en el diff. |
| C10 | OK | «C10 · la llamada del celular hace upsert con phone» ✓: 1 llamada a `HUBSPOT_UPSERT_URL`, `POST`, `Bearer t`, cuerpo = `buildUpsertBody(...)`. `fetchImpl` simulado, sin red. |
| C11 | OK | «C11 · sin token, el celular queda en los logs con 202» ✓: `fetchImpl` no llamado, `evento: lead_sin_hubspot`, `payload.inputs[0].properties.phone = +56912345678`. |
| C12 | OK | `src/lib/lead.test.ts` › «C12 · el paso de contacto no envía phone» ✓ y «mapea el paso 1 a propiedades estándar e iapro_*» ✓ ya sin `phone` (diff `lead.test.ts`, línea `- phone: "+56912345678"`). |
| C13 | OK | `Grep "telefono" src/components/funnel/ContactStep.tsx` → 0 coincidencias. `Grep "@/lib/embudo" Funnel.tsx` → 1 (`Funnel.tsx:7`). `Grep "^const SECUENCIA" Funnel.tsx` → 0 (hoy es `const ORDEN: readonly Paso[] = SECUENCIA;`, `:20`). `pnpm typecheck` → exit 0. |
| C14 | OK | C5 ✓. `CelularStep.tsx:28` `telefonoSchema.safeParse(valor)`; `:4,24` `pasoCelular`; `:62` `aria-invalid={error ? true : undefined}` (React lo emite como `"true"`). Lectura del manejador `:26-35`: con error → `setError`, `inputRef.current?.focus()` y `return` antes de `onSubmit` (no hay llamada a `/api/lead`, no se cambia de paso); con dato válido → `onSubmit(resultado.data)` → `Funnel.tsx:108-113` `setPaso("agenda")`. La mirada a 375 px no la puedo medir desde aquí (sin navegador): el campo usa las mismas clases que los de `ContactStep.tsx:47` (`w-full`, `py-3`, tokens). |
| C15 | OK | `CelularStep.tsx:41` `<TituloPaso principal>` (`ui.tsx:19` lleva `data-focus-target`; `Funnel.tsx:52-59` le da el foco al cambiar de paso); `:82` `<BotonAtras onClick={onBack} />` → `Funnel.tsx:123-126` `atras()` usa `ORDEN` y C6 fija `plazo` antes de `celular`. |
| C16 | OK | `Grep "enviarLead\(\s*leadDelCelular" Funnel.tsx` → 1 (`:110`, con `trampa`); `Grep "await" Funnel.tsx` → 0. `src/lib/enviarLead.ts:4-16` `try/catch` sin relanzar. `Funnel.tsx:108-113`: `void enviarLead(...)` y `setPaso("agenda")` en el mismo manejador, sin esperar. |

## Alcance (archivo del diff → dentro / fuera de §4)

| Archivo | §4 | Dentro |
|---|---|---|
| `src/components/funnel/CelularStep.tsx` (nuevo) | crear | sí |
| `src/components/funnel/ContactStep.tsx` | modificar | sí (solo quita el teléfono y su lugar en `ORDEN`) |
| `src/components/funnel/Funnel.tsx` | modificar | sí |
| `src/content/landing.ts` | modificar | sí (quita `telefono` de `pasoContacto`, agrega `pasoCelular`; el comentario «Paso 2 de 7» acompaña) |
| `src/lib/embudo.ts` (nuevo) | crear | sí |
| `src/lib/embudo.test.ts` (nuevo) | crear | sí |
| `src/lib/hubspot.test.ts` | modificar | sí |
| `src/lib/lead.test.ts` | modificar | sí |
| `src/lib/lead.ts` | modificar | sí |

Alcance NO respetado, comprobado con `git diff --stat origin/dev...HEAD -- <rutas>` → vacío:
`docs/decisiones-equipo.md`, `content/legal/`, `docs/_md/`, `.claude/`, `.github/`, `package.json`, `pnpm-lock.yaml`,
`next.config.ts`, `src/app/api/`, `src/lib/hubspot.ts`, `src/lib/calificacion.ts`, `src/lib/calendly.ts`,
`src/components/funnel/ScheduleStep.tsx`. Sin dependencias nuevas. Sin evento nuevo del Pixel (`Grep trackPixel Funnel.tsx`:
solo `Lead` `:78` y `Schedule` `:119`, los de antes; `CelularStep.tsx` no lo importa).

## Reglas duras

- **reglas-proyecto:** textos solo en `src/content/landing.ts` (ningún literal propio en `CelularStep.tsx`: usa `t.*`);
  tuteo y sin exclamaciones; reglas de descarte intactas (`calificacion.ts` fuera del diff); `docs/decisiones-equipo.md` y
  `content/legal/` intactos. OK.
- **plataforma-datos:** escritura solo por `processLead` (el navegador llama `/api/lead` vía `enviarLead`); `phone` es campo
  estándar, no se crea propiedad; `lifecyclestage` solo con `paso = contacto` (C9 lo afirma); tests con `fetchImpl` y
  `sleep` inyectados, sin red; `CelularStep.tsx` (`"use client"`) no importa `src/lib/hubspot.ts`; sin `NEXT_PUBLIC_HUBSPOT_*`
  ni token en el diff (CE2). OK.
  - **Choque a reportar (no bloquea):** la skill dice «se llama 3 veces por lead (contacto, preguntas, agendado)»; la Spec
    RF-15 vigente en `dev` (`docs/_md/Embudo_iapro_Especificacion_v0_2_0.md:66`, sin cambios en este diff) dice «hasta
    4 veces … agenda con el celular de RF-24» por decisión del 26-nov-2026. La skill cita a la Spec §2.1 como su fuente
    y su frase es descriptiva, no una regla intocable; el código sigue a la Spec. La skill queda desactualizada:
    ajustarla va por el carril de reglas del responsable, no por esta tarea (`.claude/` está fuera de alcance).
- **plataforma-automatizacion:** no aplica (sin webhooks ni orquestador en el diff).
- **stack-app:** lógica pura en `src/lib/embudo.ts` con prueba co-ubicada; colores por clases de tokens (`text-ink`,
  `border-error`, `bg-surface`, `text-muted`, `border-line-strong`); sin dependencias nuevas; `aria-describedby` y
  `role="alert"` en el error; `min-h-11` en «Atrás» (`ui.tsx:58`). OK.
- **Dato personal:** el celular viaja solo en el cuerpo de `POST /api/lead` (`enviarLead.ts:6-12`), no en la URL ni al Pixel. OK.

## Comandos que corrí (en la nube, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 8` | CE1 OK · CE2 OK · CE3 OK · CUMPLE |
| `pnpm typecheck` (`next typegen && tsc --noEmit`) | exit 0 |
| `TZ=UTC pnpm test` (vitest) | 8 archivos, 81 tests, 81 pasan · exit 0 |
| `TZ=UTC pnpm exec vitest run src/lib/{lead,embudo,hubspot}.test.ts --reporter=verbose` | 48/48; los 12 nombres «Cn · …» de la spec aparecen y pasan |
| `pnpm lint` | 0 errores, 15 warnings (todos `no-unused-vars` en `scripts/fabrica/*.mjs`, fuera del diff; vienen de `dev`) · exit 0 |
| `pnpm brain:check` | exit 0 (avisos `[tamano]`/`[excepcion-nucleo]` de `.claude/`, fuera del diff) |
| `pnpm spec:check` | mapa al día (sha 52fe50eee6ef3424) · 100 archivos, 0 errores · exit 0 |
| `pnpm build` | compila; rutas `/empezar`, `/api/lead`, `/gracias`, legales · exit 0 |
| `pnpm test:hooks` | 948 tests, 922 pasan, 26 saltados, 0 fallan · exit 0 |

## Observaciones (no son FAIL)

1. La skill `plataforma-datos` §Cómo se escribe sigue diciendo «3 veces»; la Spec RF-15 y este código dicen 4. Para el carril de reglas.
2. Spec §1.2: RF-23 y RF-24 siguen con Estado `pendiente` (`docs/_md/...v0_2_0.md:46-47`). La spec de la tarea lo deja fuera
   (P1, no bloquea; `docs/_md/` es riesgo alto): lo cierra el director o Sergio en un PR de la Spec.
3. La revisión visual a 375 px (C14) no la puedo hacer sin navegador; va como mirada en el PR, tal como la spec la enuncia.
