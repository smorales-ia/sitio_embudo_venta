# Recepción · issue #8 · Celular después de calificar (RF-23, RF-24)

**Interfaz:** `APP` (Embudo iapro, la app)
**Tipo:** `feat` · **scope:** `embudo-iapro`

## Requisitos

| Requisito | Fila del mapa | Notas |
|---|---|---|
| RF-23 · Paso de contacto sin teléfono: nombre, email de trabajo, empresa, casilla de privacidad obligatoria y casilla de marketing sin marcar | `docs/brain/spec-mapa.md` línea 75 (§1.2), 1 línea · Spec `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md` línea 46 | Estado en la Spec: `pendiente`. Criterio: `src/lib/lead.test.ts` («contactoSchema») |
| RF-24 · Pantalla propia del celular para quien califica, antes de la agenda; obligatoria para ver horarios; número a HubSpot `phone` con `paso = agenda`; descartados no la ven | `docs/brain/spec-mapa.md` línea 76 (§1.2), 1 línea · Spec línea 47 | Estado: `pendiente`. Criterio: `src/lib/lead.test.ts` («telefonoSchema») y `src/lib/hubspot.test.ts` («envía phone con paso agenda») |
| RF-02 (retirada) | Spec línea 34 | Reemplazada por RF-23 y RF-24: el WhatsApp sale del paso de contacto |

Textos literales: `docs/decisiones-celular-recordatorios-email.md` §1 (título, etiqueta, ayuda, botón, error). Van a `src/content/landing.ts`.
No se tocan preguntas, calificación (`src/lib/calificacion.ts`) ni Calendly (RF-06 a RF-08).

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `src/lib/lead.ts` | existe | `contactoSchema` (línea 51 `telefono` obligatorio) y `telefonoSchema` (línea 42) |
| `src/lib/lead.test.ts` | existe | criterios de RF-23 y RF-24 |
| `src/lib/hubspot.ts` | existe | `set("phone", lead.telefono)` (línea 20): debe enviarse solo con `paso = agenda` |
| `src/lib/hubspot.test.ts` | existe | criterio «envía phone con paso agenda» |
| `src/content/landing.ts` | existe | `pasoContacto.campos.telefono` (línea 56) y textos nuevos del paso del celular |
| `src/components/funnel/ContactStep.tsx` | existe | quitar el campo `telefono` (`ORDEN`, línea 10; campo, línea 101) |
| `src/components/funnel/Funnel.tsx` | existe | `SECUENCIA` (línea 22) y `datos.telefono` en el paso contacto (línea 71); pantalla del celular entre `plazo` y `agenda` |
| `src/components/funnel/CelularStep.tsx` | a crear | pantalla propia del celular (RF-24) |
| `src/app/api/lead/route.ts` | existe | valida el lead con zod; si el contacto ya no trae teléfono y `paso = agenda` lo trae, debe aceptarlo. Ruta de servidor: riesgo medio |

## Riesgo previsible

- **Medio.** Cambia qué se escribe en HubSpot (`phone` pasa del paso contacto al paso agenda; el paso contacto deja de enviarlo). Según la skill `plataforma-datos`, cambiar lo que se escribe en HubSpot es al menos `medio`. Además `src/app/api/lead/route.ts` es capa de servidor (`app/api/**`, medio).
- Sin rutas del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`).

## Pedidos hermanos

| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número · tanda de recordatorios (app) | `POST /api/calendly`, RF-25 a RF-29 (§2.4): no entran en este pedido | `docs/decisiones-celular-recordatorios-email.md` §2 · Spec línea 113 |
| sin número · tanda de email marketing | TBD-11 y TBD-12 (Brevo): tanda independiente | `docs/decisiones-celular-recordatorios-email.md` §3 · Spec líneas 167-168 |

Ninguno de los dos es requisito de RF-23 ni RF-24: no hay alcance sin dueño que bloquee.

## Dudas

1. **Dependencia declarada:** el issue dice «depende de que el PR de la Spec 0.2.0 esté en `dev`». El archivo `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md` existe en este checkout, pero no pude confirmar con git si ya está en `dev` (no tengo Bash en esta sesión). Lo confirma el director antes de construir.
2. **Fuente de los textos:** la skill `reglas-proyecto` dice que los textos de la interfaz son literales de `docs/decisiones-equipo.md`. Los del celular están en `docs/decisiones-celular-recordatorios-email.md` §1, que es el que cita el issue y la Spec (RF-24). No hay choque de contenido; lo reporto por la regla de la skill.
3. **Decisión ya tomada con condición:** si la llegada al calendario cae más de 10 puntos, el celular pasa a opcional (variante B) según `docs/decisiones-celular-recordatorios-email.md` §1, decisión 3. Hoy es obligatorio (RF-24); la variante B no se construye sin decisión de Sergio.
4. **Mensaje de error del celular:** el texto dice «El de hoy»; hay que reusar el mensaje existente de `pasoContacto.errores.telefono` (`src/content/landing.ts` línea 71), no escribir uno nuevo.
5. **Dos RF en un issue:** el issue pide RF-23 y RF-24. Están acopladas (el paso de contacto deja de pedir el teléfono y la pantalla nueva lo pide), por eso van juntas. Si `<responsable>` prefiere la regla «una RF por tarea», se parte en dos: RF-23 primero, RF-24 después.
6. **Descartados:** el issue dice que quien es descartado nunca ve la pantalla del celular. Eso sigue la Spec RF-24 y `docs/decisiones-celular-recordatorios-email.md` §1, decisión 2. Sin conflicto.
7. **HubSpot:** `phone` es propiedad estándar (`plataforma-datos`). No se crean propiedades nuevas.
8. **CLAUDE.md:** no existe en la raíz de este checkout (la lectura falló). No cambia la recepción; el director lo confirma.

No hay adjuntos, no hay datos personales en el issue y no hay `BLOQUEADO`.
