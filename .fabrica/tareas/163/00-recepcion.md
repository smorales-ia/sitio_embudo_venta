# Recepción · tarea 163 · tanda C de la réplica: entrada, contacto y preguntas; relectura y reanudación

**Interfaz:** `APP` (transversal a la réplica: `replica/` y lo que lee de la app).
**Tipo:** `feat` · **Scope:** `embudo-iapro`.

**Carril:** `completo` (hay código fuera de `.md`).

**Dependencia:** el issue dice «Empieza cuando la tanda B esté en dev». `.fabrica/tareas/162/estado.json` marca la tanda B como `cerrada` con PR #213 y auditoría PASA, y sus archivos (`replica/*.mjs`) están en el árbol de trabajo. No pude confirmar con git que el PR esté mezclado en `origin/dev` (esta sesión no tiene Bash). Ver Dudas.

## Requisitos (Spec v0.4.0, §7; todos `pendiente` en el mapa, ninguno con ⚠)

| Requisito | Qué pide (resumen) | Mapa (línea inicial · líneas) |
|---|---|---|
| RF-70 | Relectura por paso en `leads`, `lead_eventos`, `citas`, `salidas` y el espejo; comparación de pantallas con la ficha; una diferencia no detiene, un rótulo faltante sí | 444 · 1 (Spec §7.2, §7.2 = 437 · 13) |
| RF-71 | Reanudación por `paso_embudo` y `calificacion` con `--email`; sin marca `NO CORRIÓ` antes del navegador | 445 · 1 (§7.2) |
| RF-72 | Resumen con sus siete secciones fijas, horas de Chile y fila de `replica_corridas` | 446 · 1 (§7.2) |
| RF-75 | Etapa `entrada`: ruta de entrada con UTM, cookies, titular literal de `src/content` | 454 · 1 (Spec §7.3 = 450 · 12) |
| RF-76 | Etapa `contacto`: lead en `leads`, espejo con `lifecyclestage = lead` una vez, campo trampa, casilla de privacidad | 455 · 1 (§7.3) |
| RF-77 | Etapa `preguntas`: caminos de `diagnostico` (RN-01 a RN-03) y `escritura` (RN-17), atrás sin POST | 456 · 1 (§7.3) |
| RF-81 | Recorrido por oferta: el caso declara `oferta`; catálogo de la oferta; `escritura` entra como caso | 460 · 1 (§7.3) |

Reglas que la tanda toca (§7.9): RN-28 (508 · 1, nada de prueba toca producción), RN-30 (510 · 1, marca del runner), RN-31 (511 · 1, acciones fuera de pantalla declaradas en el resumen), RN-34 (514 · 1, la ficha sale de la Spec y de `src/content`).

Diseño: `docs/replica-autonoma/01-diseno-construccion.md` §5.2 (estados del lead), §5.3 (resultados), §6 (etapas), §7 (kit), §9 (comparación), §11 (barreras y red).

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | relectura contra el Supabase de pruebas y el espejo | RF-70 | sí |
| 2 | etapa entrada | RF-75 | no |
| 3 | etapa contacto | RF-76 | no |
| 4 | etapa preguntas | RF-77 | no |
| 5 | recorrido por oferta | RF-81 | no |
| 6 | reanudación y resumen | RF-71, RF-72 | no |
| 7 | integración | INT-1 | no |

El orden sigue el «Orden sugerido» del issue y el plan (`docs/replica-autonoma/02-plan-construccion-tandas.md`, Tanda C: seis bloques más integración). «Base» = `sí` en el bloque 1 porque cada etapa se verifica releyendo lo que escribió.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `replica/relectura.mjs` y `replica/relectura.test.mjs` | a crear | RF-70: relectura de leads, eventos, citas, salidas y espejo; comparación con la ficha |
| `replica/etapas/entrada.mjs`, `contacto.mjs`, `preguntas.mjs` y sus `*.test.mjs` | a crear | RF-75 a RF-77. El registro carga `replica/etapas/<nombre>.mjs` por nombre (`replica/etapas.mjs`, `cargarEtapa`) |
| `replica/reanudar.mjs` y `replica/reanudar.test.mjs` | a crear | RF-71: elegir la etapa por `paso_embudo` y `calificacion` |
| `replica/resumen.mjs` y `replica/resumen.test.mjs` | a crear | RF-72: las siete secciones y la hora de Chile |
| `replica/etapas.mjs` | existe | `ETAPAS` ya nombra `entrada`, `contacto` y `preguntas`; solo cambia si el registro necesita más datos |
| `replica/runner.mjs` | existe | `--email` (reanudación) y el resumen por etapa |
| `replica/evidencia.mjs`, `replica/resultado.mjs` | existen | imágenes por paso y los tres resultados (`ETAPA LISTA`, `DETENIDO`, `NO CORRIÓ`) |
| `replica/navegador.mjs` | existe | navegador a 375 px y filtro de red de las etapas |
| `replica/kit.mjs`, `replica/kit.test.mjs` | existen | RF-81: campo `oferta` y catálogo por oferta |
| `replica/casos/diagnostico-califica-agenda/kit/recorrido.json` | existe | RF-81: hay que declararle `oferta` |
| `src/content/landing.ts`, `src/content/escritura.ts` | existen, solo lectura | textos de la ficha (RN-34, RF-70). No se copian al runner |
| `src/lib/proveedores/espejo.ts` | existe, solo lectura | forma del espejo que se relee (`hubspot_espejo`) |
| `supabase/replica/20270101120000_replica.sql` | existe, solo lectura salvo que falte una columna | tabla `replica_corridas` (RF-72) |
| `replica/Dockerfile` | existe | hoy hace `COPY replica/ replica/`. Ver Riesgo |

## Riesgo previsible

- **Medio**: todo lo que toca `replica/**` (excepto tests) por la regla de `factory.config.json` (`riesgo.reglas_proyecto`, «réplica autónoma»).
- **Alto, si hace falta**: para que el runner compare textos con `src/content` (RF-70), el servicio tiene que tener esos archivos. `replica/Dockerfile` copia solo `replica/`. Copiar `src/content/` ahí es un cambio de configuración de despliegue, que el contrato de riesgo considera alto. No lo anticipo como cambio cerrado: ver Dudas.
- **Sin candado**: ninguna ruta de esta tanda está en `.claude/`, `.github/`, `*.check.mjs` ni en la tabla FIJAS.
- No hay migración de `supabase/migrations/`. Si RF-72 necesita una columna de `replica_corridas`, va a `supabase/replica/` (SQL de pruebas, fuera de RO-02).

## Dudas

1. **Dependencia de la tanda B.** El issue pide empezar con B en `dev`. `estado.json` de #162 dice `cerrada` con PR #213. Antes de construir el bloque 1, el director debe confirmar que ese PR está en `origin/dev`. No lo bloqueo: la tanda B está en el árbol de trabajo y sus pruebas son las de esa tanda.
2. **Cómo llega el literal al runner (RF-70, RN-34).** El issue dice que la ficha cita la clave de `src/content` y que no se copia ningún texto al runner. Pero el runner corre en el servicio `replica`, cuya imagen solo copia `replica/`. Hay que decidir cómo lee el archivo: (a) que el `Dockerfile` copie `src/content/` (riesgo alto, cambio de despliegue); (b) otra vía que el redactor proponga. Lo decide la spec con el responsable, no esta recepción.
3. **Caso de la oferta `escritura` (RF-81).** El criterio pide que un caso `escritura` recorra `/escritura/empezar` hasta `/escritura/gracias`. Hoy solo existe `diagnostico-califica-agenda`, y los nueve casos son de la tanda D. Propuesta para el redactor: una prueba de `replica/kit.test.mjs` con un recorrido de `escritura` en memoria, sin agregar un caso vigente.
4. **Prueba de etapas en subcarpeta.** Los criterios nombran `replica/etapas/<etapa>.test.mjs`. Hay que confirmar que `replica:check` recoge los tests de esa subcarpeta (hoy el paso los corre con su glob).
5. **Sin decisión de producto.** El issue y la Spec cubren la tanda; no hay una pregunta para `<responsable>`.

## Pedidos hermanos

| # | Qué se le deja | Cita |
|---|---|---|
| #164 (tanda D) | RF-78 (etapa cita), RF-79 (recordatorios), RF-80 (correos), RF-83 (vía por fixture y los nueve casos) | `docs/replica-autonoma/02-plan-construccion-tandas.md`, Tanda D |
| #165 (tanda E) y #166 (tanda F) | corrida automática, comparación, hallazgos, inventario humano | `docs/replica-autonoma/02-plan-construccion-tandas.md`, Tandas E y F |

No hay alcance de la Spec para esta pantalla que quede sin dueño: RF-78 a RF-80 son de otras etapas y tienen su tanda. No hay BLOQUEADO por alcance.

Sin adjuntos: no existe `<T>/adjuntos/INDICE.md`.
