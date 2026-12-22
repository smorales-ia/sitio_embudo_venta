# Tanda #125 · Tanda: escritura D · cierre en línea (contrato embudo → SaaS)

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 3 · listos 0 · parciales 0 · bloqueados 0 · por hacer 3
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | enlace con token saas | RF-54 | no | spec | — | 0 | — |
| 2 | webhook de conversión | RF-55, RN-21 | no | spec | — | 0 | — |
| 3 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-54 | 1 | lista | — |
| RF-55 | 2 | lista | — |
| RN-21 | 2 | lista | — |
| INT-1 | 3 | lista | — |

## Preguntas para Sergio
- **RF-54** · P1 · ¿El botón «Probar gratis» de `/escritura/gracias` (y el del descarte) debe llevar `l`? El diseño §9.1 y el plan de tandas §5 («enlace con token y UTM en landing, gracias, correos y respuestas») lo sugieren, pero el navegador no sabe quién es el lead (`POST /api/lead` responde solo `{ ok: true }`): habría que devolverle un token tras guardar el contacto, y cualquiera que mande un email ajeno a `/api/lead` recibiría el token de ese lead y podría marcarlo `prueba` en RF-55. Mientras, van sin `l` y RF-55 los une por email (S2) · **Bloquea:** no · **Se resuelve con:** decisión de Sergio; Spec RF-54 («sin lead (visita anónima) va sin `l`») frente a diseño §9.1.
- **RF-54** · P2 · El descarte «todavía no es el momento» va a `<SaaS>/crear-cuenta` sin `origen` ni UTM y `/escritura/gracias` a la raíz del SaaS, no al enlace de entrada de RF-54 (el issue los da por hechos). ¿Se pasan a `crear-cuenta?origen=embudo&utm_*` y con qué `utm_content` cada uno? Es la misma P2 de `.fabrica/tareas/74/01-spec-INT-1.md` (línea 353), que quedó sin respuesta · **Bloquea:** no · **Se resuelve con:** Spec RF-54 (formato y «lo usan … el descarte, `/escritura/gracias`») + valor de `utm_content` que fije Sergio (la Spec deja «…»).
- **RF-55** · P1 · ¿`cuenta_cancelada` también saca al lead de la secuencia SE? RN-19 solo nombra a quien «crea la cuenta o contrata»; esta spec no lo saca (C16). · **Bloquea:** no · **Se resuelve con:** Spec RN-19 (§6.6).
- **RF-55** · P2 · Un lead que ya existía pero nunca agendó demo no tiene negocio en el CRM: su `mover_negocio` gasta los 5 intentos y queda `fallida` con el log «El lead no tiene negocio en el CRM». ¿Se acepta así o RF-55 debería crear el negocio en esa etapa? · **Bloquea:** no · **Se resuelve con:** Spec RF-51 (el negocio nace en «Demo agendada») · queda como pendiente del PR.
- **RF-55** · P3 · El 422 a un lead nuevo sin privacidad: si el SaaS reintenta ante cualquier respuesta que no sea 2xx, lo hará dos veces sin efecto. ¿El SaaS siempre manda `privacidadAceptadaEn`? El issue del SaaS lo pone sin `?`. · **Bloquea:** no · **Se resuelve con:** `02-plan-construccion-tandas.md` §Issue del lado del SaaS.
- **RN-21** · P1 · ¿El cambio de «Estado» a construido de RF-54, RF-55 y RN-21 en la Spec (y la corrección de RF-56 y RN-22 en §6.8 que pide `issue.md:18`) va todo junto en la spec de integración de esta tanda (INT-1), con `pnpm spec:mapa` en el mismo commit? · **Bloquea:** no · **Se resuelve con:** `issue.md:18` y la práctica de la tanda C (su spec INT-1 §8 lo dejó fuera); este bloque no lo toca.
- **RN-21** · P2 · ¿Sergio pone `CONVERSION_HMAC_SECRET` en Railway production solo después de publicar el párrafo de la política que dice que el embudo recibe del SaaS el email y el plan (RF-60)? · **Bloquea:** no · **Se resuelve con:** `CLAUDE.md` innegociable 1 («un proveedor nuevo de datos se agrega a `content/legal/privacidad.md` antes de usarlo») y Spec RF-60; sin el secreto la ruta responde 503 (RF-55) y no recibe nada.
- **INT-1** · P1 · El issue pide corregir el «Estado» de RF-56 y RN-22 en Spec §6.8 y la tanda deja hechos RF-54, RF-55 y RN-21, pero la fábrica no puede escribir `docs/_md/**` (candado del constructor). ¿Lo hace una sesión tuya al pasar la tanda a `main`, junto con las filas de la tanda C (RF-51, RF-52, RN-18, RF-53, RN-19, RN-20), que también siguen «pendiente»? · **Bloquea:** no · **Se resuelve con:** Spec, portada línea 18 («construido» = está en `main`) y `.claude/hooks/candado.mjs:107`; queda en §6 como paso del responsable.
- **INT-1** · P2 · Un lead que convierte después de recibir `se-e3` (el último de la rama «no agendó») queda con `correo_estado = "terminado"`, no `convertido`, porque RF-55 solo saca de SE a un `activo`. No recibe más correos igual (`siguienteCorreoSe` no manda nada a `prueba` ni `cliente`), pero la métrica de «qué correo trajo la conversión» no lo distingue. ¿Basta así? · **Bloquea:** no · **Se resuelve con:** Spec RN-19 (solo pide sacar de SE) y RF-50 (la vista `embudo_metrica` no mira la secuencia).
