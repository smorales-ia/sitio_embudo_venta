# Recepción · tarea 87 · docs: la Spec marca «pendiente» lo que ya está construido (RF-42, RF-43, RF-44, RF-50)

- **Interfaz:** APP (docs de la Spec y el mapa; sin código de `src/`)
- **Tipo:** docs · **Scope:** embudo-iapro

## Requisitos
| ID o § | Fila del mapa (línea inicial · nº de líneas) | Nota (⚠ si el mapa la marca) |
|---|---|---|
| RF-42 | 281 · 1 (§6.3) | Estado «pendiente» → migración `supabase/migrations/20261214120000_embudo_escritura.sql` existe; la tarea 66 (`.fabrica/tareas/66/`, en etapa `cerrada`) la construyó |
| RF-43 | 282 · 1 (§6.3) | Estado «pendiente» → `src/lib/proveedores/` con `agenda.ts`, `correo.ts`, `crm.ts`, `social.ts`, `elegir.ts`, `hubspot-crm.ts` y sus pruebas existen |
| RF-44 | 283 · 1 (§6.3) | Estado «pendiente» → `src/lib/salidas.ts`, `src/app/api/salidas/{pendientes,hecha}/route.ts` y `n8n/workflows/pruebas/embudo-salidas.json` existen |
| RF-50 | 299 · 1 (§6.4) | Estado «pendiente» → la migración define la vista `public.embudo_metrica`; existe `docs/embudo-escritura/metrica.md` |
| §6 (intro) | 246 · 120 | Dice «Todo requisito de esta sección nace `pendiente`»: no se cambia, solo se revisa el resto de §6 (ver Dudas) |
| RO-01 | `docs/brain/reglas/spec.md` | Solo aplica si cambia una RF, un secreto o una ruta. Este cambio es de estado: no dispara RO-01 |

Columna de estado: la Spec define «construido» como «está en `main` con su prueba» (Spec, líneas 18 y 45 de la cabecera de estado). Ver Dudas sobre `main` y `dev`.

## Archivos probables
| Ruta | Existe / a crear | Por qué |
|---|---|---|
| `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` | existe | Cambiar la columna «Estado» de RF-42, RF-43, RF-44, RF-50 (y de lo que se confirme en §6). Riesgo alto por `docs/_md/**` |
| `docs/brain/spec-mapa.md` | existe | Regenerar con `pnpm spec:mapa` en el mismo PR (en la nube; `spec:check` falla en CRLF del PC de Sergio) |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | existe | Solo lectura: prueba de RF-42 y RF-50 |
| `src/lib/proveedores/`, `src/lib/salidas.ts`, `src/app/api/salidas/` | existen | Solo lectura: prueba de RF-43 y RF-44 |
| `docs/embudo-escritura/metrica.md` | existe | Solo lectura: consulta fija de RF-50 |

## Riesgo previsible
**alto.** Toca `docs/_md/**` (contrato de riesgo: nunca auto-merge, etiqueta de revisión). No toca rutas que el candado no permita: `docs/brain/spec-mapa.md` es del brain y no está en la lista alta. Este cambio no altera contenido normativo (`No cambiar ni un requisito`).

## Pedidos hermanos
Sin pedidos hermanos en el issue ni en la Spec.

## Dudas
- **Estado «construido» y ramas.** El issue dice «mezclados en `dev`». La Spec, en su cabecera de estado, dice que «construido» = «está en `main`». No puedo comprobarlo desde esta sesión (no tengo `git`). Propuesta para el constructor: verificar con `git branch -r --contains` si la migración, `src/lib/proveedores/` y `src/lib/salidas.ts` ya están en `origin/main`. Si no están, escribir `construido (en dev, 2026-12-17)` en vez de `construido`, y anotarlo en el cuerpo del PR. Esto no bloquea: es un dato que el constructor confirma. (Pregunta para Sergio si queda duda: ¿la cabecera debe aceptar «construido en dev»?)
- **Otros requisitos de §6 en la misma situación (revisión de paso, sin cambiar el estado sin prueba):**
  - RF-46 y RN-17: existen `src/app/escritura/empezar/page.tsx`, `src/lib/ofertas/escritura.ts` y `src/lib/ofertas/escritura.test.ts`. Posible «construido»; el redactor confirma que la prueba cubre los criterios citados.
  - RF-54: existe `src/lib/enlaces-saas.ts`, pero no encontré `src/lib/enlaces-saas.test.ts` (criterio de la Spec). Queda «pendiente» hasta confirmarlo.
  - RF-45 y RF-49: existen `src/app/escritura/page.tsx` y `src/app/escritura/gracias/page.tsx`, pero no `src/lib/escritura.test.ts`. Quedan «pendiente».
  - RF-47 y RF-48: `src/lib/calendly-webhook.ts` menciona la oferta, y hay una tarea en curso (`.fabrica/tareas/74/`, con `01-spec-RF-47.md`). Quedan «pendiente» hasta que su tarea cierre.
  - RF-51 a RF-53, RF-55 a RF-59, RN-18 a RN-23: sus rutas o módulos no existen (`src/app/escritura/videos`, `src/app/api/conversion`, `src/app/api/social/meta`, `src/app/api/crm/etapas`, `src/app/api/publicaciones`, `src/lib/correos/`). Siguen «pendiente».
- **Cuerpo del PR.** Según el issue, cualquier requisito cuyo texto ya no calce con lo construido se anota en el cuerpo del PR como pregunta para Sergio. No se cambia el texto.
- Ninguna decisión de producto. No hay `BLOQUEADO`.

## Adjuntos
No hay `adjuntos/INDICE.md` en la tarea.
