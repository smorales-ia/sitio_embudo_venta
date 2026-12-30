# Réplica autónoma del embudo · Plan de construcción por tandas

> **Qué es:** el orden exacto para que la fábrica construya, sola y en la nube, lo que diseña
> [01-diseno-construccion.md](01-diseno-construccion.md), con el mínimo de tandas y lo mínimo de Sergio.
> **Requisitos:** Spec §7 (RF-67 a RF-95, RN-28 a RN-38) y §4 (RNF-09 a RNF-12); registro de lo insertado en
> [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md).
> **Sesiones y última tanda:** [04-sesiones-y-ultima-tanda.md](04-sesiones-y-ultima-tanda.md).

---

## 1. El plan en una mirada

```
 Paso 0  (este PR: Spec §7 + mapa + esta carpeta; 1 merge de Sergio)
    │
    ▼
 Tanda A (#161) · La app lista para la réplica y el espejo del CRM            ── la fábrica, sola · BASE
    ▼
 Tanda B (#162) · El runner: comandos, barreras, navegador y kit              ── la fábrica, sola · BASE
    ▼
 Tanda C (#163) · Entrada, contacto y preguntas; relectura y reanudación      ── la fábrica, sola
    ▼
 Tanda D (#164) · Cita, recordatorios, correos y la vía por fixture           ── la fábrica, sola
    ▼
 Tanda E (#165) · Corrida automática y comparación                            ── la fábrica, sola
    ▼
 Tanda F (#166) · Lo humano: inventario, verificador y pedidos                ── la fábrica, sola
    ▼
 Última tanda (en el PC de Sergio): Supabase de pruebas, servicio «replica»,
                                    variables, espejo desplegado y primera corrida real
```

**Son seis tandas de construcción, y no menos, por cuatro razones:**

1. **A es la base de todo y es la única que toca la app.** Sin el `commit` y el objeto `configuracion` de
   `GET /api/salud` el decisor no sabe qué probar y el verificador no puede comprobar nada; sin el adaptador espejo el
   runner no tiene qué releer del CRM. Además es la única tanda que cambia código que ya está en `production`, así que
   conviene que cierre sola, con su PR revisable.
2. **B es la base del runner.** Las barreras, el navegador, el limpiador y el lector de kit los usan todas las etapas:
   si entraran junto con las etapas, un bloque base bloqueado detendría toda la construcción.
3. **C, D, E y F tocan los mismos archivos** (`replica/runner.mjs`, `replica/etapas/`, `replica/kit.mjs`): la fábrica
   reserva los archivos de la tanda en curso, así que no pueden correr a la vez. Juntarlas daría unas 22 etapas de
   construcción en un solo PR, imposible de revisar.
4. **D necesita que las etapas previas existan** (la cita se simula sobre un lead que ya calificó) y **E necesita que
   haya corridas que comparar**. F cierra el ciclo y es lo único que puede empezar antes que E si hiciera falta: su
   verificador no depende del runner.

Cada tanda sigue la skill `fabrica` §Tanda: fase «solo specs» → **pausa** (`revision-responsable`) → bloques (3 a 4 por
sesión, con relevo del Reanudador) → integración → riesgo y auditor ciego → un PR borrador a `dev`. **La tanda A es de
riesgo alto** (toca una ruta pública y escribe en Calendly al arrancar): no entra sola. De la B en adelante el riesgo es
medio o bajo —son archivos nuevos bajo `replica/`, sin red en las pruebas— y pueden entrar por auto-merge; igual
conviene que Sergio las mire.

---

## 2. Lo que hace Sergio, y nada más

| Cuándo | Qué | Cuánto |
|---|---|---|
| Hoy | Mezclar el PR del paso 0 (este) | 1 clic |
| Al empezar cada tanda | Crear el issue (copiar y pegar de §5) y ponerle la etiqueta `fabrica` | 2 minutos |
| Apenas pone la etiqueta | Contestar en el issue, en el bloque `## Respuestas`, las preguntas que traiga la tanda | 10 minutos, **con plazo** (ver abajo) |
| Cuando la fábrica deje el PR borrador con `revision-responsable` | Leer las specs y quitar la etiqueta | 10 minutos |
| Al cerrar la tanda A | Mezclar el PR (riesgo alto) | 1 clic |
| Última tanda | Pegar lo que la sesión le marque en rojo (3 pegadas) y crear 2 cosas en paneles web | 40 minutos |
| Después, por cada vuelta de la réplica | Un clic en la etiqueta del pedido que deja el redactor | 5 segundos |

**Las cuentas que hacen falta son dos, y van al final.** El Supabase de pruebas (TBD-22) y el servicio `replica` del
hosting (TBD-23) se crean en la última tanda, no antes: la fábrica construye y prueba todo con `fetch`, reloj y
navegador simulados, y nada de lo que construye necesita esas cuentas para pasar el gate. **No hace falta ninguna
cuenta de Brevo, ni de Meta, ni DNS nuevo** (decisión D5 de 01).

**Las respuestas tienen plazo.** La fábrica lee el bloque `## Respuestas` solo al escribir la spec de cada bloque, y una
tanda cierra todos sus bloques en menos de una hora. Una respuesta publicada después no se aplica. Por eso el diseño ya
responde las dieciséis decisiones de producto y lo esperable es **cero preguntas**.

---

## 3. Paso 0 · Dejar lista la entrada (este PR)

- Spec: §7 nueva con RF-67 a RF-95 y RN-28 a RN-38; RNF-09 a RNF-12 en §4; TBD-22 a TBD-25 en §5; fila «Agregado a
  0.4.0» en la portada y la fuente en la nota metodológica. Mapa regenerado (`pnpm spec:mapa`) en el mismo commit.
- Esta carpeta `docs/replica-autonoma/` completa, con el pedido de origen en `docs/_pedidos/`.
- Fila nueva en `docs/brain/INDICE.md` y las líneas que RO-01 pide en `CLAUDE.md` y en las skills de proyecto.
- Verificación local: `pnpm spec:check` y `pnpm brain:check` (el gate completo corre en la nube).

**Lo que el paso 0 no hace:** no agrega reglas de riesgo ni el paso `replica:check` a `factory.config.json`. Eso entra en
la tanda B, que es la que crea el comando: agregarlo antes dejaría el gate en rojo.

---

## 4. Las seis tandas

### Tanda A · La app lista para la réplica y el espejo del CRM · BASE

- **Requisitos:** RF-92, RF-93, RF-94, RF-95.
- **Qué deja:** `commit` y el objeto `configuracion` en `GET /api/salud`, sin un solo valor de variable; el adaptador
  `espejo` del CRM con su batería de contrato y la función de borde `hubspot-espejo` con su migración
  (`hubspot_espejo`, `replica_corridas`, `replica_configuracion` y el bucket `replica`); la suscripción idempotente del
  webhook de Calendly al arrancar, que borra el paso humano H-05.
- **Bloques estimados:** 5 (migración y función de borde · adaptador espejo y batería · `commit` en salud ·
  `configuracion` en salud · suscripción al arrancar · integración). Dos sesiones con relevo.
- **Lo que no se rompe:** sin `CRM_PROVEEDOR=espejo` todo sigue yendo al CRM real, igual que hoy; `GET /api/salud`
  mantiene su contrato actual (503 en todo lo que no es `ok`, RF-33) y solo suma campos.
- **Riesgo:** alto. Toca una ruta pública y hace una escritura en Calendly al arrancar.
- **Lo que hace Sergio:** mezclar el PR.

### Tanda B · El runner: comandos, barreras, navegador y kit · BASE

- **Requisitos:** RF-67, RF-68, RF-69, RF-73, RF-74, RF-82.
- **Qué deja:** `replica/` con su `package.json` sin dependencias y su `Dockerfile`; la línea de comandos con los tres
  resultados y sus códigos; el registro de etapas con sus pasos nombrados y la evidencia por paso; el adaptador de
  navegador a 375 px con el filtro de red; el limpiador de secretos; las diez barreras con su prueba una por una; el
  lector y validador de kit y el primer kit (`diagnostico-califica-agenda`) con `vigente.json` y `ambientes.json`. El
  comando `pnpm replica:check` y su paso en `gate.completo` de `factory.config.json`.
- **Bloques estimados:** 6 (esqueleto y comandos · barreras · navegador y filtro de red · limpiador · kit y ambientes ·
  `replica:check` en el gate · integración). Dos o tres sesiones.
- **Riesgo:** medio, por el cambio en `factory.config.json` (archivo de riesgo alto por sí solo: lo aprueba Sergio).
- **Lo que hace Sergio:** mirar el cambio del gate.

### Tanda C · Entrada, contacto y preguntas; relectura y reanudación

- **Requisitos:** RF-70, RF-71, RF-72, RF-75, RF-76, RF-77, RF-81.
- **Qué deja:** las tres primeras etapas con sus pasos; la relectura contra el Supabase de pruebas y el espejo; la
  reanudación por el estado del lead, con una prueba por estado; el resumen con sus siete secciones y la fila de
  `replica_corridas`; el recorrido por oferta, que deja entrar `escritura` como dato.
- **Bloques estimados:** 6 (relectura · etapa entrada · etapa contacto · etapa preguntas · recorrido por oferta ·
  reanudación y resumen · integración). Dos o tres sesiones.
- **Empieza** cuando B esté en `dev`.
- **Lo que hace Sergio:** nada.

### Tanda D · Cita, recordatorios, correos y la vía por fixture

- **Requisitos:** RF-78, RF-79, RF-80, RF-83.
- **Qué deja:** la etapa de la cita con la reserva, la reprogramación y la cancelación simuladas y su verificación en
  `citas`, el espejo y la cola; la etapa de recordatorios con las ventanas de RN-06 y RN-07 y la idempotencia de la
  marca; la etapa de correos leyendo el segmento y la cola, que se omite mientras §2.7 no esté en `dev`; la vía por
  fixture con los nueve casos y el comando `pnpm replica:referencia`.
- **Bloques estimados:** 5 (etapa cita · etapa recordatorios · etapa correos · vía por fixture y referencia · los ocho
  kits restantes · integración). Dos sesiones.
- **Empieza** cuando C esté en `dev`.
- **Lo que hace Sergio:** nada.

### Tanda E · Corrida automática y comparación

- **Requisitos:** RF-84, RF-85, RF-86, RF-87.
- **Qué deja:** el recolector de solo lectura y el decisor puro con una prueba por fila de su tabla; el cron del
  servicio, los topes y el freno; la limpieza programada a 30 días; la comparación con los diez controles, la cobertura
  de la ficha y sus tres resultados; la clasificación de hallazgos con sus nueve estados y las cinco secciones de
  cierre.
- **Bloques estimados:** 5 (recolector y decisor · topes, freno y cron · limpieza · comparación y controles ·
  hallazgos y cierre · integración). Dos sesiones.
- **Empieza** cuando D esté en `dev`.
- **Lo que hace Sergio:** nada.

### Tanda F · Lo humano: inventario, verificador y pedidos

- **Requisitos:** RF-88, RF-89, RF-90, RF-91.
- **Qué deja:** `replica/humano/inventario.json` con los veinte pasos de 01 §10.1 y su prueba de forma; el verificador
  diario con un control por paso, cada uno probado en sus tres resultados; la reparación en tres niveles con su tope de
  dos por día; el redactor con sus tres plantillas (pedido a la fábrica, pedido exacto a Sergio y lista mensual) y el
  freno de dos pedidos abiertos.
- **Bloques estimados:** 5 (inventario · lecturas del verificador · controles · reparación en tres niveles · redactor y
  plantillas · integración). Dos sesiones.
- **Puede empezar antes que E** si alguna se bloquea: no depende del runner.
- **Lo que hace Sergio:** nada.

**Duración estimada de cada tanda:** de medio día a dos días, según bloqueos, relevos (el Reanudador pasa cada hora) y
el cupo de la cuenta.

---

## 5. Issues listos para pegar

> **Los seis issues ya están creados** (30-dic-2026), con este mismo título y cuerpo y **sin etiqueta**:
> [#161 tanda A](https://github.com/smorales-ia/sitio_embudo_venta/issues/161) ·
> [#162 tanda B](https://github.com/smorales-ia/sitio_embudo_venta/issues/162) ·
> [#163 tanda C](https://github.com/smorales-ia/sitio_embudo_venta/issues/163) ·
> [#164 tanda D](https://github.com/smorales-ia/sitio_embudo_venta/issues/164) ·
> [#165 tanda E](https://github.com/smorales-ia/sitio_embudo_venta/issues/165) ·
> [#166 tanda F](https://github.com/smorales-ia/sitio_embudo_venta/issues/166).
> Lo único que falta en cada uno es ponerle la etiqueta `fabrica`, que es lo que dispara la rutina. El cuerpo de abajo
> queda como referencia y para rehacer un issue si hiciera falta.

Crear cada issue en `smorales-ia/sitio_embudo_venta` → «New issue», pegar título y cuerpo tal cual y, **al final**,
poner la etiqueta `fabrica` (ponerla dispara la rutina). Un solo issue de tanda con la etiqueta a la vez.

> **Antes de pegar, revisa el código, no este documento.** Si algo de la tanda ya se construyó por otra vía, sácalo del
> cuerpo y di dentro del issue qué **no** se vuelve a construir: si no, la fábrica lo rehace desde cero. Pasó con la
> tanda D de `escritura` el 22-dic-2026.

### Issue de la tanda A

**Título:**
```
Tanda: réplica A · la app lista para la réplica y el espejo del CRM
```
**Cuerpo:**
```markdown
Requisitos: RF-92, RF-93, RF-94, RF-95
Orden sugerido (opcional): 1 migración de las tablas de la réplica y la función de borde hubspot-espejo (base) · 2 adaptador espejo del CRM con la batería de contrato de RNF-08 · 3 commit en GET /api/salud · 4 objeto configuracion en GET /api/salud · 5 suscripción idempotente del webhook de Calendly al arrancar · integración
Notas (opcional): Diseño completo en docs/replica-autonoma/01-diseno-construccion.md (§0, §2, §10 y §14): resuelve todas las decisiones de producto, úsalo como supuesto antes de preguntar. Es la única tanda que toca código que ya está en production: GET /api/salud mantiene su contrato actual (RF-33: 503 en todo lo que no es ok) y solo SUMA campos. El objeto configuracion no devuelve nunca un valor de variable ni una porción de uno: solo booleanos y estados cerrados, y la prueba busca cada secreto ficticio en la respuesta y falla si aparece (riesgo L-13 del diseño). El espejo NO es una variable de dirección: es un adaptador de src/lib/proveedores/ elegido con CRM_PROVEEDOR=espejo, que pasa la batería de contrato contrato.test-kit.ts y manda exactamente el mismo cuerpo que buildUpsertBody de src/lib/hubspot.ts, que no se toca. Sin la variable, el proveedor sigue siendo hubspot y en production nada cambia. La suscripción al arrancar reusa la lógica de scripts/calendly-suscribir.mjs, comprueba antes de crear (dos instancias no crean dos), nunca borra y, sin token, no llama a Calendly y lo registra. La migración de las tablas de la réplica (hubspot_espejo, replica_corridas, replica_configuracion y el bucket replica) va con RLS activo y sin políticas, como las demás, y NO se aplica en producción: se aplica en el Supabase de pruebas en la última tanda. Todo con fetch simulado (innegociable 3).

## Respuestas
```

### Issue de la tanda B

**Título:**
```
Tanda: réplica B · el runner, sus barreras, el navegador y el kit
```
**Cuerpo:**
```markdown
Requisitos: RF-67, RF-68, RF-69, RF-73, RF-74, RF-82
Orden sugerido (opcional): 1 esqueleto de replica/ con su package.json sin dependencias, el Dockerfile, la línea de comandos y los tres resultados (base) · 2 las diez barreras, una prueba por barrera · 3 adaptador de navegador a 375 px con el filtro de red · 4 limpiador de secretos · 5 lector y validador de kit, ambientes.json y el primer kit · 6 pnpm replica:check y su paso en gate.completo · integración
Notas (opcional): Diseño en docs/replica-autonoma/01-diseno-construccion.md (§2, §4, §6, §7, §11 y §13). Empieza cuando la tanda A esté en dev. Todo lo nuevo vive en replica/, fuera de src/: el runner no importa nada de la app salvo src/lib/firma.ts (las firmas se prueban contra ella con secretos ficticios) y los catálogos de src/lib/lead.ts y src/lib/ofertas/ para validar el kit. Sin dependencias de producción: solo Node 22 y un Chromium por CDP (RNF-10). production = solo_lectura va CODIFICADO, no en configuración, y con su prueba de contrato (RN-28): una barrera que falla antes del primer POST deja NO CORRIÓ y nada escrito; después, DETENIDO. Ninguna prueba del runner abre el dev real: navegador simulado y Supabase simulado. El limpiador cubre consola, resumen, filas, imágenes y errores, incluido un secreto que se define después del arranque. factory.config.json es de riesgo alto: el cambio es agregar el paso replica:check a gate.completo y las reglas de riesgo de replica/** (medio, excepto_tests: true); validar con node scripts/fabrica/config.mjs validar y decirlo en el PR.

## Respuestas
```

### Issue de la tanda C

**Título:**
```
Tanda: réplica C · entrada, contacto y preguntas, con relectura y reanudación
```
**Cuerpo:**
```markdown
Requisitos: RF-70, RF-71, RF-72, RF-75, RF-76, RF-77, RF-81
Orden sugerido (opcional): 1 relectura contra el Supabase de pruebas y el espejo (base) · 2 etapa entrada · 3 etapa contacto · 4 etapa preguntas · 5 recorrido por oferta · 6 reanudación por estado y resumen con sus siete secciones · integración
Notas (opcional): Diseño en docs/replica-autonoma/01-diseno-construccion.md (§5.2, §6 y §7). Empieza cuando la tanda B esté en dev. Los textos que compara la ficha son los literales de src/content/landing.ts y src/content/escritura.ts: la ficha cita la clave de cada uno y NO se copia ningún texto al runner (innegociable 4). Una diferencia se anota y la etapa sigue; solo detiene la corrida lo que impide avanzar, como un rótulo que la ficha espera y la pantalla no muestra. La reanudación se prueba con un caso por cada estado de la tabla de 01 §5.2, y un email sin la marca del runner termina en NO CORRIÓ antes de abrir el navegador. El recorrido por oferta no duplica etapas: la misma etapa lee del recorrido la oferta y usa sus rutas, su catálogo de respuestas y su pantalla de gracias (la oferta escritura termina en /escritura/gracias, RF-49). Toda hora del resumen va en hora de Chile y lo dice. Navegador y Supabase simulados; cero red.

## Respuestas
```

### Issue de la tanda D

**Título:**
```
Tanda: réplica D · cita, recordatorios, correos y la vía por fixture
```
**Cuerpo:**
```markdown
Requisitos: RF-78, RF-79, RF-80, RF-83
Orden sugerido (opcional): 1 etapa cita con la reserva, la reprogramación y la cancelación simuladas (base) · 2 etapa recordatorios · 3 etapa correos · 4 vía por fixture y pnpm replica:referencia · 5 los ocho kits restantes · integración
Notas (opcional): Diseño en docs/replica-autonoma/01-diseno-construccion.md (§6.2, §7.3 y §9). Empieza cuando la tanda C esté en dev. El runner NUNCA reserva en Calendly y NUNCA entrega un correo (RN-29): la reserva se simula con POST /api/calendly firmado con el secreto de dev y los correos se verifican leyendo las filas pendiente de salidas con destino correo (la cola de RF-44), nunca entregándolas; cualquier POST hacia calendly.com se bloquea siempre. Las tres acciones fuera de pantalla se declaran una por una en el resumen, con método y ruta (RN-31). La etapa de correos se escribe contra lo que existe: POST /api/salidas/pendientes, POST /api/salidas/hecha y leads.correo_secuencia (Spec §2.7), NO contra /api/marketing/* , que no existe ni va a existir; mientras RF-61 a RF-66 no estén en dev, la etapa se omite anotándolo y termina en ETAPA LISTA. La vía por fixture corre en el gate, en proceso y sin red, y compara contra la ficha campo por campo; su salida esperada se genera desde la ficha con pnpm replica:referencia <caso> y nunca editando la prueba. Un hallazgo del runner no se cierra con la vía por fixture, pero cada caso deja la suya (RN-37). Reloj y fetch simulados.

## Respuestas
```

### Issue de la tanda E

**Título:**
```
Tanda: réplica E · corrida automática y comparación
```
**Cuerpo:**
```markdown
Requisitos: RF-84, RF-85, RF-86, RF-87
Orden sugerido (opcional): 1 recolector de solo lectura y decisor puro, con una prueba por fila de la tabla de decisión (base) · 2 topes, freno y cron del servicio · 3 limpieza programada a 30 días · 4 comparación con los diez controles y la cobertura de la ficha · 5 clasificación de hallazgos y las cinco secciones de cierre · integración
Notas (opcional): Diseño en docs/replica-autonoma/01-diseno-construccion.md (§5.3, §5.4, §8, §9 y §12). Empieza cuando la tanda D esté en dev. El decisor es una FUNCIÓN PURA: sin red, sin secretos y determinista; el recolector solo lee (GET /api/salud de dev y las últimas filas de replica_corridas) y el cron solo aplica. Da un solo paso por ejecución y nunca promueve, despliega, cancela una corrida en curso ni desactiva su propio freno (RN-38). La tabla de decisión de 01 §8.2 se prueba fila por fila, con datos fijos. La limpieza es la ÚNICA excepción a la barrera «nada se borra» (B-10): corre aparte del runner, solo en el Supabase de pruebas, solo sobre leads con la marca del runner de más de 30 días, y nunca la fila centinela ni el lead de ejemplo. NO VERIFICABLE jamás se interpreta como conforme y la comparación nunca afirma que el embudo quedó bien si la corrida no terminó. Una excepción sin motivo escrito deja su control como no conforme: no se relaja ningún control. Reloj y fetch simulados.

## Respuestas
```

### Issue de la tanda F

**Título:**
```
Tanda: réplica F · lo humano, el verificador diario y los pedidos
```
**Cuerpo:**
```markdown
Requisitos: RF-88, RF-89, RF-90, RF-91
Orden sugerido (opcional): 1 replica/humano/inventario.json con los veinte pasos y su prueba de forma (base) · 2 lecturas del verificador, separadas de los controles · 3 un control por paso, probado en sus tres resultados · 4 reparación en tres niveles con su tope · 5 redactor con sus tres plantillas y el freno de dos pedidos · integración
Notas (opcional): Diseño en docs/replica-autonoma/01-diseno-construccion.md (§10 completo y §9.5). Puede empezar apenas la tanda B esté en dev: no depende del runner. El inventario es la tabla de 01 §10.1, con los siete campos por paso y ninguno «por definir». La lectura y el control van SEPARADOS, para probar los controles sin red. El verificador nunca lee una variable del hosting, nunca llama al CRM ni a Calendly con un token propio, nunca entra a Instagram o Facebook y nunca escribe en production: en production solo consulta GET /api/salud y lecturas públicas (DNS, enlaces) (RN-28). Un secreto o una cuenta NUNCA se repara por programa: se genera el pedido exacto con el nombre de la variable, el servicio, el ambiente, el camino menú por menú y el valor marcado en rojo, y el texto del pedido no contiene ningún valor (RN-36). Dos reparaciones del mismo paso en 24 horas agotan el camino: la tercera abre un hallazgo para la fábrica. El redactor abre el pedido a la fábrica SIN la etiqueta de disparo: la fábrica rechaza la etiqueta de un bot y la llave de tanda solo admite issues creados por su propio workflow (decisión D6 del diseño); junta todos los hallazgos de una vuelta en un solo pedido y nunca deja más de dos abiertos. El n8n de pruebas no existe (TBD-24): esos pasos quedan no_verificable, y los de producción se leen con la clave de solo lectura de TBD-25 o quedan no_verificable también. Todo con lecturas simuladas.

## Respuestas
```

---

## 6. Al cerrar cada tanda: qué revisa Sergio

| Tanda | Antes de mezclar, comprueba en el PR | Después de mezclar |
|---|---|---|
| **A** | Que la prueba busque cada secreto ficticio en la respuesta de `GET /api/salud` y falle si aparece; que sin `CRM_PROVEEDOR` el proveedor siga siendo el del CRM real; que la suscripción no se cree dos veces | Nada: la migración se aplica en la última tanda |
| **B** | Que `production = solo lectura` esté en el código y tenga su prueba de contrato; que `replica/package.json` no traiga dependencias; que `node scripts/fabrica/config.mjs validar` pase | Nada |
| **C** | Que ningún texto de pantalla esté copiado dentro de `replica/`; que haya una prueba de reanudación por cada estado | Nada |
| **D** | Que ninguna prueba toque `calendly.com` ni Brevo; que la etapa de correos se omita sola mientras §2.7 no esté en `dev` | Nada |
| **E** | Que el decisor no haga red; que la limpieza no pueda borrar el centinela; que `NO VERIFICABLE` no cuente como conforme | Nada |
| **F** | Que ningún texto de un pedido a Sergio traiga un valor; que el redactor no ponga la etiqueta de disparo | Pasar a la última tanda |

**Si algo sale mal en una tanda:** un bloque **no base** que no cierra queda PARCIAL con su causa y la tanda sigue;
Sergio decide en el PR. Un bloque **base** que no cierra detiene la tanda: la fábrica abre el PR borrador con el motivo y
una sesión aparte lo repara, nunca se relanza desde cero. La tanda siguiente no parte hasta que no queden reparaciones
pendientes.

---

## 7. Cierre: qué queda andando

Con las seis tandas en `main` y la última tanda hecha:

- Cada vez que `dev` publique algo que no se probó, una hora después hay una corrida completa del embudo con sus
  imágenes, su comparación y sus hallazgos, sin que nadie la opere.
- Todos los días hay una fila por cada paso humano del embudo: variables, webhook, propiedades, flujos, contenido y
  enlaces del perfil.
- Lo que se puede reparar por programa se repara solo; lo que necesita código llega como un pedido listo, al que Sergio
  solo le pone la etiqueta; lo que necesita una cuenta o un secreto llega como un pedido exacto con lo único que él
  tiene que pegar, marcado en rojo.
- Un paso humano menos para siempre: el webhook de Calendly se suscribe solo (H-05).
- TBD-01 deja de ser la única forma de saber si el embudo funciona: queda como la confirmación final, una vez, desde el
  celular de Sergio.
