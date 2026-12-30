# Réplica autónoma · registro de lo insertado en la Spec

> **Estado (30-dic-2026):** ya insertado en la Spec `0.4.0`, §7, por el paso 0 de
> [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md). Desde ahora **la fuente es la Spec**: un cambio de
> requisito se hace allí y se regenera el mapa (`pnpm spec:mapa`) en el mismo commit. Este archivo queda como registro.
> **Diseño que lo explica:** [01-diseno-construccion.md](01-diseno-construccion.md). Si algo choca, manda la Spec.

## Qué se insertó

| Dónde | Qué |
|---|---|
| Portada | Fila «Agregado a 0.4.0 · 30-dic-2026 · Entra la réplica autónoma del embudo» |
| Nota metodológica | La fuente de las decisiones de §7, y que la réplica no agrega ningún texto de interfaz |
| **§7 (nueva)** | §7.1 decisiones de partida · §7.2 runner (RF-67 a RF-74) · §7.3 etapas (RF-75 a RF-81) · §7.4 kit y vía por fixture (RF-82, RF-83) · §7.5 corrida automática (RF-84, RF-85) · §7.6 comparación y hallazgos (RF-86 a RF-88) · §7.7 lo humano (RF-89 a RF-91) · §7.8 cambios en la app (RF-92 a RF-95) · §7.9 reglas (RN-28 a RN-38) |
| §4 Requisitos no funcionales | RNF-09 a RNF-12 |
| §5 Pendientes | TBD-22 (Supabase de pruebas), TBD-23 (servicio `replica`), TBD-24 (n8n de pruebas), TBD-25 (clave de solo lectura del n8n de producción) |

**Lo que no cambia:** ningún requisito del embudo. La réplica es una herramienta que lo mira; los cuatro cambios en la
app (RF-92 a RF-95) solo suman campos a `GET /api/salud`, agregan un adaptador más y mueven un paso humano al arranque.
El comportamiento que ve una persona en la landing no cambia en nada.

## Los IDs, en una línea

| ID | Qué dice | Tanda |
|---|---|---|
| RF-67 | Servicio `replica` y línea de comandos; tres resultados con su código; cota de duración | B |
| RF-68 | Etapas nombradas, encadenadas y extensibles, con una imagen por paso | B |
| RF-69 | Navegador a 375 px y filtro de red que bloquea y anota | B |
| RF-70 | Relectura y comparación por paso; una diferencia no detiene, un rótulo que falta sí | C |
| RF-71 | Reanudación por el estado del lead, sin repetir efectos | C |
| RF-72 | Resumen con sus siete secciones y la fila de `replica_corridas` | C |
| RF-73 | Limpiador: ningún secreto ni firma en ninguna salida | B |
| RF-74 | Las diez barreras, que fallan cerradas; `production` de solo lectura, en el código | B |
| RF-75 | Etapa `entrada`: UTM, cookies y encabezado | C |
| RF-76 | Etapa `contacto`: formulario, casillas, campo trampa y relectura | C |
| RF-77 | Etapa `preguntas`: las cuatro preguntas, el progreso y la pantalla final de cada camino | C |
| RF-78 | Etapa `cita`: `iframe`, reserva, reprogramación y cancelación simuladas | D |
| RF-79 | Etapa `recordatorios`: las ventanas de RN-06 y RN-07 y la idempotencia de la marca | D |
| RF-80 | Etapa `correos`: segmento y cola de salida, sin entregar nada | D |
| RF-81 | Recorrido por oferta: `escritura` entra como dato, no como código | C |
| RF-82 | Kit del caso: ficha, recorrido, README, validación previa y caso vigente | B |
| RF-83 | Vía por fixture: una prueba de integración por caso, en el gate, sin red | D |
| RF-84 | Decisor: función pura, un paso por ejecución, tabla de decisión, topes y freno | E |
| RF-85 | Limpieza programada de los datos de prueba a los 30 días | E |
| RF-86 | Comparación: diez controles, excepciones declaradas, cobertura y tres resultados | E |
| RF-87 | Clasificación de hallazgos, sus nueve estados y las cinco secciones de cierre | E |
| RF-88 | Redactor: un pedido por vuelta con las seis secciones, sin la etiqueta de disparo | F |
| RF-89 | Inventario verificable de los pasos humanos, con sus siete campos | F |
| RF-90 | Verificación diaria de la configuración, sin secretos y sin tocar `production` | F |
| RF-91 | Reparación en tres niveles: programa, fábrica o pedido exacto; más la lista mensual | F |
| RF-92 | `commit` en `GET /api/salud` | A |
| RF-93 | Adaptador `espejo` del CRM, con la batería de contrato de RNF-08 | A |
| RF-94 | Objeto `configuracion` en `GET /api/salud`, sin un solo valor | A |
| RF-95 | Suscripción idempotente del webhook de Calendly al arrancar (borra H-05) | A |
| RN-28 | Nada de prueba toca `production` ni las bases reales; `production` es de solo lectura | B |
| RN-29 | El runner no reserva, no entrega correos y no llama a Meta, al CRM real ni a Brevo | D |
| RN-30 | Marca del runner en el email y el nombre; sin marca no se crea ni se retoma | B |
| RN-31 | Todo pasa por la pantalla; las tres excepciones van declaradas una por una | D |
| RN-32 | Ningún secreto en ninguna salida; ninguno se pide por el chat | B |
| RN-33 | Todo hallazgo tiene dueño y se arregla con una regla general | E |
| RN-34 | La ficha sale de la Spec y de `src/content`; si chocan, manda la Spec | C |
| RN-35 | La lista de diferencias esperadas es cerrada y solo la cambia Sergio | E |
| RN-36 | Un paso humano sin verificación es un defecto; tres niveles y un límite | F |
| RN-37 | Un hallazgo del runner no se cierra con la vía por fixture, pero deja su caso ahí | D |
| RN-38 | Un paso por ejecución, topes, freno único y `DETENIDO` ante un redespliegue | E |
| RNF-09 | Falla cerrada, idempotencia por estado y decisor determinista | B |
| RNF-10 | Sin dependencias y con la duración acotada (12 de cota, 20 de tope) | B |
| RNF-11 | Aislamiento de secretos por ambiente y confidencialidad en toda salida | B |
| RNF-12 | Costo cero adicional y salida legible, en español de Chile y hora de Chile | C |

## De los `RA`/`RR`/`RNA` del pedido a los IDs de la Spec

El pedido numeraba sus requisitos `RA-01` a `RA-51`, sus reglas `RR-01` a `RR-27` y sus requisitos no funcionales
`RNA-01` a `RNA-10`, a propósito, «para no mezclarlos con los RF de la Spec». **No se puede.** La fábrica solo reconoce
`RF`, `RN`, `RNF`, `RT` y `CU` en el issue de una tanda (`scripts/fabrica/avance.mjs`, `RE_IDS`) y exige que cada ID
esté en el mapa de la Spec (`scripts/fabrica/estado.mjs`): con `RA-01` la tanda no arranca. Por eso entran con IDs de la
Spec (decisión D1 de 01), y varios `RA` se juntan en un requisito cuando son criterios del mismo entregable.

| Pedido | Dónde quedó |
|---|---|
| RA-01, RA-08, RA-12 | RF-67 (comandos, resultados y códigos, cota de duración) |
| RA-02, RA-03, RA-06 | RF-68 (etapas, cadena y evidencia) |
| RA-04, RA-29 | RF-69 (375 px y filtro de red) |
| RA-05 | RF-70 |
| RA-07 | RF-71 |
| RA-09, RA-10 | RF-72 (resumen y fila de datos) |
| RA-11 | RF-73 |
| RA-28, RA-30 | RF-74 y RN-28 |
| RA-13 a RA-17 | RF-75 a RF-79 |
| RA-18 | RF-80, **reescrita**: contra la cola de salida y `leads.correo_secuencia` (§2.7), no contra `/api/marketing/*` |
| RA-19 a RA-23 | RF-82 (ficha, recorrido, validación previa, caso nuevo y caso vigente) |
| RA-24 a RA-27 | RF-84 (decisor, topes y freno) |
| RA-31 a RA-34 | RF-86 |
| RA-35, RA-37 | RF-87 |
| RA-36 | RF-88, **corregida**: el redactor no pone la etiqueta de disparo (D6) |
| RA-38 | RF-92 |
| RA-39 | RF-93, **cambiada**: adaptador `espejo` en vez de `HUBSPOT_API_BASE` (D4) |
| RA-40 | RF-94 |
| RA-41 | RF-95 |
| RA-43 a RA-47 | RF-89, RF-90 y RF-91 |
| RA-48 a RA-51 | RF-83 y RN-37 |
| RA-42 (candidato: crear las propiedades del CRM al arrancar) | No entra: exigiría ampliar el alcance del token. Queda como candidato en el inventario (H-03) |
| RR-01, RR-02, RR-03, RR-06, RR-25 | RN-33 |
| RR-04, RR-05 | RN-34 |
| RR-07 | **No se cumple como estaba escrita** (D6): la llave de tanda no sirve. Queda en RF-88 y H-15 |
| RR-08 a RR-12 | RN-38 |
| RR-13, RR-21, RR-22, RR-23 | RN-36 |
| RR-14 | RN-31 |
| RR-15, RR-20 | RN-32 y RN-29 |
| RR-16, RR-27 | RN-28 |
| RR-17 | RN-29 |
| RR-18 | RN-30 |
| RR-19 | RN-35 |
| RR-24, RR-26 | RN-37 |
| RNA-01, RNA-02, RNA-08 | RNF-09 |
| RNA-04, RNA-05 | RNF-10 |
| RNA-03, RNA-09 | RNF-11 |
| RNA-06, RNA-07, RNA-10 | RNF-12 |

## Lo que el pedido daba por cierto y había cambiado

El pedido se escribió mirando la Spec **0.3.0** (28-nov-2026). La Spec de `dev` ya iba en **0.4.0** con 66 RF. Esto es
lo que hubo que reconciliar, y es la parte que más vale leer antes de construir:

| El pedido dice | Lo que pasa de verdad |
|---|---|
| «El embudo es la landing `/empezar`» | Desde el 14-dic-2026 hay una **segunda oferta** publicada, `escritura` (§6), con su landing, su flujo, su CRM con negocios y su secuencia de correo. Por eso la réplica cubre las dos ofertas y `escritura` entra como caso (RF-81, D9) |
| «La campaña de correo no existe (TBD-11), la etapa 5 queda apagada» | TBD-11 **se cerró el 30-dic-2026**: la campaña está especificada en §2.7 (RF-61 a RF-66) con un solo motor, el estado en Supabase y los envíos por la cola de salida. La etapa de correos se escribe contra eso (D10) |
| «Hace falta una segunda cuenta de Brevo de pruebas» | **No hace falta.** Los correos salen por la cola (RF-44): el runner lee las filas `pendiente` y nunca entrega. Un paso humano y una cuenta menos (D5) |
| «`GET /api/marketing/pendientes`, `POST /api/marketing/sincronizado`, workflow `embudo-email-marketing`» | No existen ni van a existir: son `POST /api/salidas/pendientes`, `POST /api/salidas/hecha` y `embudo-salidas`, desde el 22-dic-2026 |
| «La app manda los recordatorios con el nodo Gmail» | Desde el 29-nov-2026 salen con la API transaccional de Brevo (RF-28) |
| «`HUBSPOT_API_BASE` configurable en `dev`» | La Spec ya obliga a pasar por un adaptador con batería de contrato (RNF-08): el espejo es un adaptador (D4) |
| «La llave de tanda (DF-107) deja que el redactor etiquete solo» | **No.** `admiteIssue` exige que el issue lo haya creado y etiquetado el workflow de la propia fábrica y rechaza la etiqueta de cualquier otro bot. Queda un clic de Sergio por vuelta (D6, L-01) |
| «n8n de pruebas, con reparación por programa de sus flujos» | El n8n de pruebas **no existe** (`infra-y-cuentas.md` §4): hay uno solo, el de iapro · PRODUCCIÓN. Se lee en solo lectura y esos pasos quedan `no_verificable` (TBD-24, D14) |
| «`go.iapro.cl`» | Desde el 28-nov-2026 el dominio es `iapro.cl` (TBD-03) |
| «Hoy el embudo tiene 90 pruebas unitarias» | Son bastantes más, y hay módulos nuevos completos (cola de salida, adaptadores, conversión, social) que el pedido no conocía |
| Ocho casos iniciales | Nueve: se suma `escritura-demo` (01 §7.3) |

## Lo que el pedido pedía y no se construye

| Pedido | Qué pasó |
|---|---|
| Cuenta de Brevo de pruebas (Q-06) y su clave en el n8n de pruebas | **No se crea** (D5) |
| Instancia de n8n de pruebas (H-07, H-12 en pruebas, RA-45 sobre flujos) | **No se crea ahora**: queda como TBD-24 y esos pasos quedan `no_verificable` (D14) |
| Llave de tanda para que la réplica encienda la fábrica sola (Q-09, ADR-R9, RR-07) | **No se construye:** la fábrica no lo admite (D6). El pedido queda listo y Sergio pone la etiqueta |
| `HUBSPOT_API_BASE` (RA-39) | Reemplazado por el adaptador `espejo` (D4) |
| Crear las propiedades del CRM desde la app (candidato RA-42) | **No entra:** exigiría ampliar el alcance del token |
| Reemplazar la prueba real TBD-01 | **No se reemplaza:** queda como está, una vez, de Sergio (D15) |
| Publicar en `production` cuando todo dé «igual» (Q-12) | **No:** el merge a `main` sigue siendo de Sergio (regla 4 del `CLAUDE.md`, D16) |
