# Recepción · tarea 162 · Tanda B: réplica autónoma, el runner, sus barreras, el navegador y el kit

**Interfaz:** `APP` (Embudo iapro, scope `embudo-iapro`). Todo lo nuevo vive en `replica/`, fuera de `src/`.
**Tipo:** `feat` · commit: `feat(embudo-iapro): …`
**Modo tanda:** sí (el pedido dice «Requisitos: RF-67, RF-68, RF-69, RF-73, RF-74, RF-82»). Sin llave de tanda.

## Requisitos (Spec v0.4.0, mapa `docs/brain/spec-mapa.md`)

| ID | Qué pide (resumen) | Mapa: línea (§) | Estado |
|---|---|---|---|
| RF-67 | Servicio `replica` y línea de comandos `node replica/runner.mjs --caso --etapa --ambiente [--email]`; tres resultados con código (`ETAPA LISTA` 0, `DETENIDO` 3, `NO CORRIÓ` 1); topes de 12 y 20 min | 440 (§7.2) | pendiente |
| RF-68 | Etapas nombradas y encadenadas (`entrada`…`correos`), extensibles sin tocar las demás; una imagen por paso en el bucket `replica` | 441 (§7.2) | pendiente |
| RF-69 | Navegador a 375 px (RNF-06) con filtro de red: bloquea escrituras fuera del origen, Pixel «intentado», ningún POST a `calendly.com` | 442 (§7.2) | pendiente |
| RF-73 | Limpiador de secretos: ningún secreto ni firma en consola, resumen, filas, imágenes ni errores; reemplazo por `[oculto]` | 446 (§7.2) | pendiente |
| RF-74 | Diez barreras antes de cada escritura, fallan cerradas; `production` = `solo_lectura` codificado, no en configuración (RN-28, §7.9 línea 507) | 447 (§7.2) · §7.5 | pendiente |
| RF-82 | Kit del caso en `replica/casos/<caso>/kit/` (`ficha.json`, recorrido, README) y `vigente.json` | 465 (§7.4) · §7.9 | pendiente |

Apoyos no-RF del pedido: RNF-06 y RNF-10 (Spec §4, línea 248). Ningún ⚠ en estas filas del mapa.
Diseño: `docs/replica-autonoma/01-diseno-construccion.md` §2 (dónde vive cada pieza), §4.1 (`ambientes.json`), §4.3 (secretos), §5.2 (estados del lead), §11.1 (barreras B-01 a B-10), §13 (cómo se prueba el runner). Plan: `docs/replica-autonoma/02-plan-construccion-tandas.md` §4, Tanda B.

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | esqueleto, comandos y registro de etapas | RF-67, RF-68 | sí |
| 2 | barreras | RF-74 | no |
| 3 | navegador a 375 px y filtro de red | RF-69 | no |
| 4 | limpiador de secretos | RF-73 | no |
| 5 | kit, ambientes y `replica:check` en el gate | RF-82 | no |
| 6 | integración | INT-1 | no |

Nota: el pedido sugiere 6 pasos de construcción; `replica:check` y el kit van juntos en el bloque 5 porque el paso del gate no tiene RF propia.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `replica/` (carpeta entera: `runner.mjs`, `package.json` sin dependencias, `Dockerfile`, módulos de barreras, navegador, limpiador, kit) | a crear | Todo lo nuevo de la tanda va aquí (pedido, Spec §7.2) |
| `replica/*.test.mjs` (`runner`, `etapas`, `navegador`, `barreras`, `limpiador`, `reanudar`…) | a crear | Pruebas que cita cada criterio de la Spec |
| `replica/casos/diagnostico-califica-agenda/kit/` y `replica/casos/vigente.json`, `replica/ambientes.json` | a crear | Primer kit y perfiles (diseño §4.1, §7.3, RF-82) |
| `factory.config.json` | existe | Agregar `replica:check` a `gate.completo` y las reglas de riesgo `replica/**` (medio, `excepto_tests: true`); validar con `node scripts/fabrica/config.mjs validar` |
| `package.json` (raíz) | existe | Script `replica:check` que llama el gate |
| `src/lib/firma.ts` | existe (solo lectura) | Las firmas se prueban contra ella con secretos ficticios |
| `src/lib/lead.ts`, `src/lib/ofertas/escritura.ts` | existen (solo lectura) | Catálogos para validar el kit |
| `src/lib/proveedores/espejo.ts` | existe (tanda A) | Base del espejo del CRM que usa el entorno dev (no se toca) |

## Riesgo previsible

- **Alto:** `factory.config.json` (riesgo alto por sí solo; el pedido lo cambia) y la raíz `package.json` (script `replica:check`; `package.json` es alto en el contrato). El nivel efectivo sale alto: lo aprueba `<responsable>`.
- **Dudoso, alto por precaución:** `replica/Dockerfile`. El contrato alto cubre «la configuración del despliegue»; si `riesgo.mjs` no lo cuenta, queda medio.
- **Medio por tamaño:** `replica/` nuevo suma muchas líneas de código; si pasa `frenos.limite_lineas_riesgo` (400), sube a medio. Los tests `*.test.mjs` no cuentan (`lineas_tests`).
- **Candado:** ninguna ruta del pedido cae en `.claude/`, `.github/`, `scripts/fabrica/`, `*.check.mjs` ni en la tabla FIJAS. No hay bloqueo de candado previsto.
- **Plan vs. contrato:** el plan (`02-plan…` §4, Tanda B) dice riesgo «medio», pero el cambio a `factory.config.json` lo deja alto. Gana el contrato.

## Pedidos hermanos

Las RF que la tanda B no toca tienen número de pedido (plan `docs/replica-autonoma/02-plan-construccion-tandas.md` §4 y §5, issues listos):

| # | Qué se le deja | Cita |
|---|---|---|
| #163 (tanda C) | RF-70 relectura, RF-71 reanudación, RF-72 resumen, RF-75 a RF-77 (etapas `entrada`, `contacto`, `preguntas`) | Spec §7.2 líneas 443–445; §7.3 líneas 453–455; plan §4 Tanda C |
| #164 (tanda D) | RF-78 `cita`, RF-79 `recordatorios`, RF-80 `correos`, RF-81 recorrido por oferta, RF-83 vía por fixture | Spec §7.3 líneas 456–459; §7.4 línea 466; plan §4 Tanda D |
| #165 (tanda E) | RF-84 decisor, RF-85 limpieza programada, RF-86 comparación, RF-87 clasificación de hallazgos | Spec §7.5 líneas 472–473; §7.6 líneas 479–480; plan §4 Tanda E |
| #166 (tanda F) | RF-88 redactor de pedidos, RF-89 inventario humano | Spec §7.6 línea 481; §7.7 línea 487; plan §4 Tanda F |

Sin sin-dueño: cada RF tiene número de tanda.

## Dudas

1. **Tanda A en `dev`.** El pedido dice «empieza cuando la tanda A esté en dev». El espejo (`src/lib/proveedores/espejo.ts`) y la salud (`src/app/api/salud/route.ts`, comentario «Desde RF-94 suma `configuracion`») ya están en el checkout, pero no encuentro `replica_corridas` ni `hubspot_espejo` en `supabase/migrations/`. Antes de construir, `<responsable>` o el director confirman que #161 llegó a `dev` (no lo pude comprobar con git: esta sesión no tiene Bash).
2. **Bloque 6 del pedido** («replica:check en el gate») unido al bloque 5 del kit (ver Bloques). Si el director prefiere 6 bloques de construcción, la Spec no lo impide; solo cambia la tabla.
3. **`replica/Dockerfile`:** riesgo alto o medio según `riesgo.mjs` (ver Riesgo). No es decisión de producto.

No hay decisión de producto ni medición previa: no hay `BLOQUEADO`.

## Adjuntos
No hay adjuntos en la tarea.
