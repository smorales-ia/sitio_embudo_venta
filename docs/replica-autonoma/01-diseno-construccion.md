# Réplica autónoma del embudo · Diseño de la construcción

> **Qué es:** probar y reparar el embudo completo sin que nadie apriete nada. Un programa lo recorre como lo haría una
> persona, compara contra una ficha escrita de antemano y entrega cada diferencia como un hallazgo; un verificador
> revisa todos los días lo que una persona configuró.
> **Requisitos:** Spec §7 (RF-67 a RF-95, RN-28 a RN-38) y §4 (RNF-09 a RNF-12). **Manda la Spec:** si algo de este
> documento choca con ella, gana la Spec.
> **Pedido de origen:** `docs/_pedidos/Pedidos_Nuevos_20261230/RF_ReplicaAutonoma_EmbudoVta_V1.docx` (versión 1,
> revisión 2, 30-dic-2026), escrito contra la Spec 0.3.0. Lo que cambió al reconciliarlo con la 0.4.0 está en
> [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md).

---

## 0. Decisiones de partida

Las tomó el equipo de expertos el 30-dic-2026, cerrando las doce preguntas que el pedido dejaba abiertas y las cuatro
que aparecieron al leer el código. Cada una dice qué se decidió, por qué y qué se descartó.

| # | Decisión | Por qué, y qué se descartó |
|---|---|---|
| D1 | **Los requisitos entran a la Spec con IDs de la Spec** (RF, RN, RNF), no con los `RA-xx`/`RR-xx` del pedido | La fábrica solo reconoce `RF`, `RN`, `RNF`, `RT` y `CU` en el issue de una tanda (`scripts/fabrica/avance.mjs`) y exige que cada ID esté en el mapa de la Spec (`estado.mjs`). Con `RA-01` la tanda no arranca. El mapa `RA → RF` queda en 03 |
| D2 | **`production` es de solo lectura, sin excepción, y está en el código** | Más estricto que la referencia: no hay autorización por caso. Se descartó dejarlo en configuración, porque una variable mal puesta escribiría en el registro real de leads |
| D3 | **Supabase de pruebas propio** (`embudo-iapro-pruebas`, misma organización, plan gratis, misma región y misma migración) | Hoy `dev` no guarda nada: sus leads se van a los registros (`docs/brain/infra-y-cuentas.md` §3), así que el runner no tendría qué releer. Se descartó usar el Supabase real con leads marcados: mezcla datos de prueba con leads reales (RN-28) |
| D4 | **El espejo del CRM es un adaptador, no una variable de dirección** | La Spec ya obliga a que toda herramienta externa pase por su adaptador y su batería de contrato (RNF-08). `CRM_PROVEEDOR=espejo` encaja sin tocar `hubspot.ts`; el `HUBSPOT_API_BASE` que pedía el pedido abriría un segundo camino a la misma herramienta. El espejo guarda en `hubspot_espejo` del Supabase de pruebas |
| D5 | **El runner no manda correos y no necesita Brevo de pruebas** | Desde el 14-dic-2026 los correos salen por la cola de salida (RF-44): el runner verifica las filas `pendiente` de `salidas` y nunca la entrega. Esto borra del plan una cuenta nueva, una clave más y un paso humano. Se descartó la segunda cuenta de Brevo que pedía el pedido |
| D6 | **La fábrica la enciende Sergio con un clic por vuelta** | La llave de tanda (`.fabrica/llave.json`, ADR-107) **no sirve** para esto: `admiteIssue` exige que el issue lo haya creado y etiquetado el workflow de la propia fábrica, y rechaza la etiqueta de cualquier otro bot. Se descartó pedirle un token personal a Sergio (es un secreto suyo y abriría el repo a un programa). El redactor junta todos los hallazgos de una vuelta en **un** pedido, así que el clic es por vuelta, no por hallazgo |
| D7 | **El runner corre en el hosting, ambiente `dev`, servicio `replica`, con cron horario** | `.github/workflows` es de la fábrica y no se toca; el hosting ya tiene los secretos de `dev` y ya se paga. Se descartó GitHub Actions (habría que negociar la carpeta y el repo es público) y la nube de la fábrica (su ambiente no carga secretos por diseño) |
| D8 | **Un caso vigente a la vez; los demás a mano** | Cada corrida consume horas del hosting y filas del plan gratis. El caso vigente inicial es `diagnostico-califica-agenda`. Se descartó correr los nueve casos en cada ciclo |
| D9 | **La réplica cubre las dos ofertas, y la segunda entra como dato** | `escritura` ya está publicada (§6) y es la mitad del embudo. El recorrido declara su `oferta` y el runner usa sus rutas y sus textos (RF-81): un caso nuevo no es código nuevo |
| D10 | **La etapa de correos se escribe contra el motor que existe**, no contra las rutas del pedido | El pedido pedía `GET /api/marketing/pendientes`; eso no existe ni va a existir: los correos salen por `POST /api/salidas/pendientes` y el segmento vive en `leads.correo_secuencia` (§2.7). Mientras §2.7 no esté en `dev`, la etapa se omite anotándolo |
| D11 | **Los leads de prueba se borran a los 30 días**, solo en el Supabase de pruebas, por una rutina aparte del runner | Treinta días alcanzan para diagnosticar cualquier corrida y caben de sobra en el plan gratis. Se descartaron 7 días (se pierde el historial de una misma réplica) y no borrar (el plan gratis se llena) |
| D12 | **El runner mira `production` una vez al día, en solo lectura** | Es la única forma de enterarse de que `production` se cayó antes que un lead real. No acepta cookies (así el Pixel no carga), no pasa de la primera pantalla y no usa ningún secreto de `production` |
| D13 | **Lo que no tiene API se declara, no se promete** | Instagram y Facebook no tienen API gratuita para leer el perfil publicado: se verifica el lado de la app (cada enlace llega a la landing con sus UTM) y lo demás va en una lista mensual generada con los puntos exactos (RF-91). Prometer una verificación que no existe es el autoengaño que el método prohíbe |
| D14 | **El n8n de pruebas no existe y no se crea ahora** | Hoy solo hay n8n de iapro · **PRODUCCIÓN** (`infra-y-cuentas.md` §4). El verificador lo lee en solo lectura; la reparación por programa de flujos queda sin instancia donde actuar y esos pasos quedan `no_verificable` (TBD-24). Se descartó crear la instancia en esta construcción: es otra pieza que mantener y no bloquea nada |
| D15 | **La prueba real de punta a punta (TBD-01) sigue siendo de Sergio, una vez** | Es lo único que la réplica no puede probar sin reservar de verdad y escribir en el CRM real, y conviene que lo haga quien después atiende la llamada |
| D16 | **El merge a `main` sigue siendo de Sergio** | Regla 4 del `CLAUDE.md`. El resumen dice «dev está listo para production desde `<hora de Chile>`». Se revisa cuando tres réplicas seguidas cierren con cero hallazgos reabiertos |

---

## 1. El problema y qué entrega el sistema

Hoy una prueba completa exige que una persona abra la landing en un celular, llene el formulario con datos inventados,
conteste las preguntas, reserve una hora real en Calendly (que manda invitaciones reales y ocupa la agenda), revise el
CRM y Supabase a mano, espere 24 horas para ver si llega el recordatorio y después borre el contacto de prueba. Son
seis intervenciones y un día de espera por cada verificación, y deja basura en producción. Por eso no se hace, y por
eso TBD-01 lleva abierto desde el 25-nov-2026.

El embudo, además, no es solo la app: una persona configuró cuentas, pegó variables, suscribió un webhook, importó
flujos y publicó un perfil con enlaces. Eso también se rompe, y nadie lo mira.

Lo que entrega la réplica, en cada corrida:

1. Un recorrido completo del embudo en `dev`, con una imagen por paso, sin que nadie lo opere.
2. Una comparación con una fila por dato: lo que la ficha esperaba, lo que se vio en pantalla y lo que quedó guardado.
3. La lista de hallazgos clasificada, lista para convertirse en un pedido a la fábrica.
4. Un resumen en español simple cuya primera línea dice el resultado.
5. Una fila por paso humano en `replica_configuracion`, todos los días.

---

## 2. Dónde vive cada pieza

| Dónde | Pieza | Qué hace |
|---|---|---|
| Repositorio | `replica/runner.mjs` y sus módulos | Etapas, barreras, lector de kit, adaptador de navegador, relectura, firmas y limpiador |
| Repositorio | `replica/decisor.mjs` y `replica/recolector.mjs` | Función pura que decide `nada`, `esperar` o `correr`; el recolector solo lee |
| Repositorio | `replica/verificador/` y `replica/humano/inventario.json` | Los controles de configuración y el inventario de pasos humanos |
| Repositorio | `replica/redactor/` | Pedidos a la fábrica, pedidos a Sergio y lista mensual |
| Repositorio | `replica/casos/<caso>/kit/` y `replica/casos/vigente.json` | Ficha, recorrido y README por caso; el caso de la corrida automática |
| Repositorio | `replica/ambientes.json` | Dirección, perfil, marca, centinela, topes, freno y enlace de agenda por ambiente |
| Repositorio | `replica/Dockerfile` | Node 22 + Chromium, con la misma estrategia liviana de `infra/n8n` |
| Repositorio | `src/lib/replica/via-fixture.test.ts` | La vía por fixture: cada caso repetido en segundos, sin red, en el gate |
| Hosting, `dev` | Servicio `replica` | Cron horario: corre el decisor y, si toca, el runner; después el verificador y el redactor |
| Hosting, `dev` | Servicio del sitio | `sitioembudoventa-dev.up.railway.app`, con el Supabase de pruebas y `CRM_PROVEEDOR=espejo` |
| Supabase de pruebas | `leads`, `lead_eventos`, `citas`, `salidas`, `correo_eventos` | La misma migración de producción: es la fuente principal de `dev` |
| Supabase de pruebas | `hubspot_espejo`, `replica_corridas`, `replica_configuracion`, bucket `replica` | El espejo del CRM y la memoria de la réplica |
| Supabase de pruebas | Función de borde `hubspot-espejo` | Acepta las rutas del CRM que usa la app y guarda cada llamada tal cual llegó |
| La fábrica | Rutina en la nube | Repara los hallazgos y abre el PR hacia `dev` |

### 2.1 Principios

| # | Principio | Consecuencia práctica |
|---|---|---|
| P1 | Todo pasa por la pantalla | Lo que el runner no puede hacer por la landing es un hallazgo. Las tres excepciones existen porque esas rutas no tienen pantalla |
| P2 | Falla cerrada | Ante cualquier duda sobre ambiente, base o estado, no se escribe |
| P3 | La decisión va separada de la ejecución | El decisor es una función pura; el recolector solo lee; el cron solo aplica |
| P4 | Un paso por ejecución | El decisor nunca encadena dos efectos |
| P5 | La configuración es dato | Un caso es un kit; un ambiente es una entrada de `ambientes.json` |
| P6 | El runner no trae dependencias | Solo Node 22 y Chromium |
| P7 | Los secretos nunca salen | El limpiador se aplica a toda salida |
| P8 | Hallazgo no es lo mismo que falla | Una diferencia con la ficha es información del negocio; una parada es un defecto del runner. No se mezclan |
| P9 | Reanudar en vez de reintentar | Cada etapa reconoce el trabajo ya hecho y lo salta |
| P10 | La evidencia va primero | Cada paso deja su imagen |
| P11 | `production` es de solo lectura, siempre | Está en el código, no en la configuración |
| P12 | Lo humano va declarado | Cada intervención que queda está en el inventario de §10 |

---

## 3. Actores

| Actor | Responsabilidad | Qué nunca hace |
|---|---|---|
| Sergio | Pide la réplica, pone la etiqueta al pedido de cada vuelta, decide producto cuando un hallazgo choca con la Spec, mezcla a `main` y hace lo que solo él puede con sus cuentas (§10) | No opera pantallas; no pega secretos en el chat |
| El lead | Recorre la landing, agenda, recibe recordatorios, asiste o no | El runner lo imita; nunca se prueba con un lead real |
| Sesión asistida | Claude Code en el PC de Sergio: arma el kit, revisa lo ambiguo, cierra la réplica y registra lo aprendido | No mezcla; no pega secretos |
| Runner | Recorre la landing, relee, compara, deja resumen e imágenes | No toca `production`, no reserva, no manda correos |
| Verificador | Comprueba cada paso humano del inventario, todos los días | No lee valores secretos; no escribe en `production` |
| Redactor | Convierte hallazgos en pedidos con el contrato de la fábrica o en pedidos exactos a Sergio | No pone la etiqueta de disparo (D6); no inventa reglas |
| Decisor | Decide si toca correr | No promueve, no despliega, no desactiva su freno |
| La fábrica | Convierte un pedido en un PR probado hacia `dev` | No aplica nada en `production`; no decide producto |

### 3.1 Quién decide qué

| Decisión | Quién decide | Quién ejecuta |
|---|---|---|
| Qué caso se corre y qué entra al kit | Sesión asistida | Decisor y runner |
| Si una diferencia es hallazgo o es esperada | La lista cerrada del kit; lo ambiguo, la sesión asistida | Comparación |
| Cómo se arregla un hallazgo | La fábrica | La fábrica |
| Si un hallazgo contradice la Spec | Sergio, una sola vez y con recomendación | Sesión asistida |
| Cuándo corre el runner | Decisor | Cron del servicio |
| Qué pedido se construye | Sergio, con un clic en la etiqueta | La fábrica |
| Si un secreto falta o venció | Sergio, siempre, con el pedido exacto | Sergio |
| Cuándo se publica en `production` | Sergio | Sergio (merge a `main`) |

---

## 4. Ambientes

| Ambiente | Rama | Dirección | Supabase | CRM | n8n | Qué hace el runner |
|---|---|---|---|---|---|---|
| `dev` | `dev` | `sitioembudoventa-dev.up.railway.app` | `embudo-iapro-pruebas` | Espejo (`CRM_PROVEEDOR=espejo`) | — (TBD-24) | Recorrido completo, escribe |
| `production` | `main` | `iapro.cl` | `embudo-iapro` | Portal `52065410` | iapro · PRODUCCIÓN | Solo `GET /` y `GET /api/salud`, una vez al día |

### 4.1 Perfil de ambiente (`replica/ambientes.json`)

| Atributo | Qué es |
|---|---|
| `nombre` | `dev` o `production` |
| `direccion` | Origen exacto de la app |
| `perfil` | `escribe` o `solo_lectura`. `production` solo admite `solo_lectura`: el runner rechaza otro valor antes de abrir el navegador |
| `centinela` | Email de la fila que debe existir en `leads` y el valor esperado de `supabase` en `GET /api/salud` |
| `marca` | Dominio del email de los leads del runner |
| `topes` | Corridas por día (parte en 6) |
| `freno` | Nombre de la variable que pausa todo: `REPLICA_PAUSA` |
| `calendly_url` | Enlace que debe aparecer en el `iframe`, por oferta |
| `correos` | `true` o `false`: si la etapa de correos se ejecuta (D10) |

### 4.2 Matriz de ambiente por capacidad

| Capacidad | `dev` | `production` |
|---|---|---|
| Abrir la landing y leer pantallas | Sí | Sí, solo la primera |
| Decidir las cookies | Sí | No (no toca el banner) |
| Enviar el formulario | Sí | Nunca |
| Simular el webhook de la cita | Sí, con el secreto de `dev` | Nunca |
| Llamar a las rutas de recordatorios y de la cola | Sí, con el HMAC de `dev` | Nunca |
| Reservar en Calendly · enviar correos · llamar a Meta, al CRM real o a Brevo | Nunca | Nunca |
| Borrar algo | Solo la limpieza de los leads del runner con más de 30 días | Nunca |

### 4.3 Secretos por ambiente

| Secreto | Dónde vive | Regla |
|---|---|---|
| URL y clave del Supabase de pruebas | `dev`: servicio del sitio y servicio `replica` | Nunca la del Supabase de producción |
| `N8N_HMAC_SECRET` de `dev` | `dev`: sitio y `replica` | Distinto del de `production` |
| `CALENDLY_WEBHOOK_SECRET` de `dev` | `dev`: sitio y `replica` | Distinto del de `production`; en `dev` no hay suscripción real a Calendly |
| `HUBSPOT_TOKEN`, `BREVO_API_KEY`, `META_*`, `CONVERSION_HMAC_SECRET` | Solo `production` | El runner no tiene ningún secreto de `production` |

---

## 5. El flujo de punta a punta

### 5.1 Las fases

**Fase 0 · el pedido.** Sergio dice «corre la réplica del embudo» o «agrega el caso X». Nada más le toca hasta el
final.

**Fase 1 · el kit.** La sesión asistida escribe o actualiza el kit del caso —la ficha, sacada de `src/content`, de la
Spec §2.1.1 y de las migraciones, y el recorrido— y declara el caso vigente. PR a `dev`: son datos, riesgo bajo.

**Fase 2 · la corrida.** El decisor ve un commit nuevo de `dev` sin probar, hay cupo y no hay freno: lanza el runner.
El runner recorre las etapas, relee, deja imágenes, resumen y datos en el Supabase de pruebas.

**Fase 2b · la configuración.** Una vez al día, aparte de la corrida, el verificador recorre el inventario de §10 y
deja una fila por paso.

**Fase 3 · la comparación.** El redactor confronta cada diferencia con la lista cerrada y la clasifica con reglas
deterministas; lo ambiguo queda marcado para la sesión asistida.

**Fase 4 · la corrección.** Cada hallazgo toma uno de tres caminos: lo que se arregla por programa se arregla y se
anota; lo que necesita código o contenido se junta en **un** pedido a la fábrica, que Sergio enciende con un clic; lo
que necesita una cuenta o un secreto abre un pedido exacto, con el nombre, el lugar y el valor marcado en rojo.

**Fase 5 · el ciclo.** `dev` se vuelve a desplegar, el decisor vuelve a correr y la comparación confirma o reabre,
hasta que da `IGUAL SALVO LO ESPERADO` y el inventario queda en verde. Cada hallazgo arreglado deja su caso en la vía
por fixture para que no vuelva. Entonces Sergio mezcla `dev` en `main`.

| Fase | Quién | Entrada | Salida | Qué hace Sergio |
|---|---|---|---|---|
| 0 Pedido | Sergio | Una frase | Petición | Pega una frase |
| 1 Kit | Sesión asistida | Spec, textos, migraciones | Kit, caso vigente, PR a `dev` | Nada |
| 2 Corrida | Decisor y runner | `dev` publicado sin probar | Imágenes, resumen, datos | Nada |
| 2b Configuración | Verificador | Inventario de §10 | Hallazgos de configuración | Nada |
| 3 Comparación | Redactor y la sesión en lo ambiguo | Resultado, ficha y lista cerrada | Hallazgos clasificados | Nada |
| 4 Corrección | Servicio, fábrica o Sergio | Hallazgo clasificado | Arreglo anotado, PR probado o pedido exacto | Un clic en la etiqueta del pedido; pega lo que un pedido le marque en rojo |
| 5 Cierre | Sesión asistida y Sergio | Comparación sin hallazgos e inventario en verde | `production` al día, caso en la vía por fixture, registro | Mezcla a `main` |

### 5.2 Estados del lead y reanudación

El estado vive en Supabase (`paso_embudo` y `calificacion`), no en un archivo: así la reanudación aguanta un corte.

| Estado del lead al retomar | Qué hace el runner |
|---|---|
| No existe | Empieza por la etapa de contacto |
| `contacto` / `pendiente` | Salta el contacto y sigue por las preguntas |
| `preguntas` con motivo de descarte | No vuelve a responder: verifica la pantalla de descarte y termina |
| `agenda` / `califica` | Salta a la etapa de cita |
| `agendado`, con cita en el espejo | Salta a recordatorios |
| Recordatorios ya marcados | Salta a correos, si la etapa está encendida; si no, `ETAPA LISTA` |
| El email no lleva la marca del runner | `NO CORRIÓ`, antes de abrir el navegador |

### 5.3 Resultados de una corrida

| Resultado | Significado | Código | Qué se hace |
|---|---|---|---|
| `ETAPA LISTA` | La etapa, o todas, terminaron | 0 | Nada: se lee el resumen |
| `DETENIDO` | Ya escribió un lead y se cortó | 3 | Se retoma el mismo lead, por su email |
| `NO CORRIÓ` | No escribió nada | 1 | Se corrige la causa y se vuelve a lanzar |

La distinción entre `DETENIDO` y `NO CORRIÓ` es el centro del diseño: dice si el ambiente quedó tocado. Una barrera que
falla antes del primer `POST /api/lead` da `NO CORRIÓ`; la misma barrera después da `DETENIDO`.

### 5.4 Estados de un hallazgo

| Estado | Sale de ahí cuando |
|---|---|
| `detectado` | El redactor le pone categoría y causa |
| `clasificado` | Se repara, se declara, se eleva o se traspasa |
| `reparado por programa` | La verificación siguiente lo confirma → `cerrado` |
| `en la fábrica` | El PR entra a `dev` y la corrida siguiente lo confirma → `cerrado` |
| `pedido a Sergio` | Sergio lo hace y la verificación siguiente lo confirma → `cerrado` |
| `esperada` | Cerrado de inmediato, con su motivo |
| `choca con la Spec` | Sergio decide: arreglar (vuelve a `clasificado`) o dejar (pasa a `esperada`, con la decisión registrada). Se eleva una sola vez |
| `traspasado` | Entra al pedido siguiente, que existe |
| `cerrado` | Confirmado midiendo, nunca por la palabra de quien lo arregló. Si reaparece, vuelve a `detectado` y se anota que reapareció: la regla no era general |

---

## 6. Las etapas del recorrido

Seis, con pasos nombrados y un contrato común. Cada etapa devuelve `resultado`, `etapa`, `paso`, `causa`, `email`,
`fuera_de_pantalla` (`[{ metodo, ruta }]`), `diferencias` (`[{ campo, esperado, guardado }]`), `textos_distintos`
(`[{ pantalla, esperado, visto }]`), `pixel` (`[{ evento, intentado }]`), `fotos` y `notas`.

| Etapa | Qué hace | Cota | RF |
|---|---|---|---|
| `entrada` | Abre la ruta de entrada de la oferta con sus UTM, decide las cookies, compara el encabezado | 1 min | RF-75 |
| `contacto` | Llena el formulario, marca las casillas, relee el lead y el espejo | 2 min | RF-76 |
| `preguntas` | Responde las cuatro preguntas, comprueba el progreso y la pantalla final | 2 min | RF-77 |
| `cita` | Comprueba el `iframe`, simula reserva, reprogramación y cancelación, verifica lo que quedó | 2 min | RF-78 |
| `recordatorios` | Con citas en las ventanas justas, comprueba qué toca y la idempotencia de la marca | 2 min | RF-79 |
| `correos` | Comprueba el segmento y lo que la cola entregaría; nunca entrega | 3 min | RF-80 |

Cota total 12 minutos; tope del servicio, 20. Una prueba verifica que el segundo cubre a la primera (RNF-10).

### 6.1 Contrato de la pestaña

`navegar(url)` · `emular(ancho)` · `clic(rotulo)` (pulsa el botón o enlace con ese texto exacto; si hay más de uno,
falla) · `escribir(rotulo, texto)` · `marcar(rotulo, valor)` · `textoDe(selector)` · `focoEn()` ·
`anchoDocumento()` · `iframe(origen)` · `bloquear(fn)` · `pedir({ metodo, ruta, cuerpo, cabeceras })` (solo para las
acciones fuera de pantalla declaradas) · `foto(nombre)`.

### 6.2 Las tres acciones fuera de pantalla

| Acción | Por qué no tiene pantalla | Con qué se firma |
|---|---|---|
| `POST /api/calendly` | Lo llama Calendly, no la persona | `CALENDLY_WEBHOOK_SECRET` de `dev` |
| `GET /api/recordatorios/pendientes` y `POST /api/recordatorios/enviado` | Los llama n8n | `N8N_HMAC_SECRET` de `dev` |
| `POST /api/salidas/pendientes` y `POST /api/salidas/hecha` | Los llama n8n | `N8N_HMAC_SECRET` de `dev` |

Van una por una en la sección «Acciones fuera de la pantalla» del resumen (RN-31). Nada más sale de la pantalla.

---

## 7. El kit del caso

`replica/casos/<caso>/kit/ficha.json` · `recorrido.json` · `README.md`; la comparación del caso queda en
`replica/casos/<caso>/replica/comparacion.md`; el caso vigente, en `replica/casos/vigente.json`.

### 7.1 La ficha

| Campo | Contenido | Fuente que cita |
|---|---|---|
| `pantallas` | Por pantalla: título, textos y botones que deben verse, y el texto de progreso | Clave en `src/content/*` |
| `supabase` | Fila esperada en `leads` al final de cada etapa, columna por columna; `null` distingue de `""` | `supabase/migrations/` |
| `hubspot` | Propiedades esperadas en el espejo al final de cada etapa | Spec §2.1.1 |
| `pixel` | Eventos que deben intentarse según la decisión de cookies | Spec §2.3 |
| `recordatorios` | Qué tipo toca en cada hora de prueba, con el asunto literal | `src/content/recordatorios.ts`, RN-06, RN-07 |
| `correos` | Segmento esperado y si el lead debe aparecer en la cola | Spec §2.7, `src/content/email-campana.ts` |
| `esperadas` | La lista cerrada de diferencias esperadas del caso | §9.4 |

### 7.2 El recorrido

`oferta` (`diagnostico` o `escritura`) · `email` (se genera: `<caso>-<fecha>@` del dominio de réplica; el runner
rechaza otro dominio) · `contacto` (nombre «Réplica `<caso>`», empresa, `consentimientoMarketing`) · `utm` ·
`cookies` (`aceptar` o `rechazar`) · `respuestas` (los valores internos del catálogo de la oferta) · `cita`
(`inicio_en_horas`, `reservada_hace_horas`, `cancelar`) · `recordatorios` (las horas de prueba) · `bot`.

### 7.3 Los nueve casos iniciales

| Caso | Recorrido | Qué prueba |
|---|---|---|
| `diagnostico-califica-agenda` | Dueño, 11-50, documentos, este mes; acepta cookies; simula reserva; sin marketing | El camino feliz completo, el Pixel y los recordatorios. **Caso vigente inicial** |
| `diagnostico-califica-marketing` | Igual, con la casilla de marketing | Consentimiento con su fecha y el segmento `s1` → `s2` |
| `diagnostico-no-es-para-ti` | Estudiante; rechaza cookies | Descarte por rol, sin Pixel |
| `diagnostico-no-es-momento-solo` | Dueño, solo yo, atención, este mes | Descarte por tamaño |
| `diagnostico-no-es-momento-explorando` | Gerente, 51-200, ventas, explorando | Descarte por plazo |
| `diagnostico-bot` | Campo trampa lleno | Que no quede nada guardado |
| `diagnostico-sin-privacidad` | Casilla de privacidad sin marcar | Que no salga ningún `POST` (RN-05) |
| `diagnostico-reprograma-cancela` | Califica; reserva, reprograma y cancela por webhook | Las `iapro_cita_*` y las marcas vacías |
| `escritura-demo` | Oferta `escritura`: rol con mutuarias, operaciones, plazo este mes; simula reserva | La segunda oferta: sus rutas, su calificación (RN-17), su negocio en el CRM y su pantalla de gracias |

---

## 8. El decisor de corrida

### 8.1 Qué recolecta (solo lectura)

`ahora` y si el freno está puesto · `commit_dev` y `supabase_ok`, del `GET /api/salud` de `dev` · las últimas filas de
`replica_corridas` con su commit, caso, estado y fecha · el caso vigente y si su kit existe · cuántas corridas se
lanzaron hoy, en hora de Chile.

### 8.2 Tabla de decisión

| # | Condición | Acción | Motivo informado |
|---|---|---|---|
| 1 | El freno está puesto | `nada` | Está en pausa |
| 2 | Hay una corrida en curso | `esperar` | Hay una réplica corriendo |
| 3 | `commit_dev` es `desconocido` o `supabase` no es `ok` | `esperar` | Dev no está listo |
| 4 | No hay caso vigente válido | `nada` | El caso vigente no está declarado |
| 5 | El kit del caso no existe | `nada` | El kit no está completo |
| 6 | Se alcanzó el tope diario | `nada` | Se alcanzó el tope de corridas |
| 7 | `commit_dev` ya se probó con el caso vigente | `nada` | Dev está al día |
| 8 | Ninguna de las anteriores | `correr` | Dev publicó `<commit>` y todavía no se probó con `<caso>` |

### 8.3 Lo que el decisor nunca hace

No promueve ni despliega. No recibe secretos de `production`. No cancela corridas en curso. No modifica kits ni código.
No reintenta una corrida fallida. No desactiva su propio freno.

---

## 9. La comparación

### 9.1 Los diez controles

| ID | Control | Tolerancia | Por qué |
|---|---|---|---|
| K1 | Pantallas en el orden de la ficha, con el texto de progreso correcto | Exacto | Una pantalla de más o de menos cambia el embudo |
| K2 | Textos de cada pantalla iguales a los literales de `src/content` | Exacto | Innegociable 4: un componente nunca escribe un texto propio |
| K3 | Fila de `leads` igual a la ficha, columna por columna, distinguiendo `null` de vacío | Exacto, salvo las horas | Supabase es la fuente principal |
| K4 | `lead_eventos`: uno por cambio de paso, calificación o etapa | Exacto | Es el historial del embudo |
| K5 | Propiedades del espejo del CRM iguales a la ficha | Exacto, salvo las horas | Es la copia de trabajo del CRM |
| K6 | Respuestas HTTP: código y campos `guardadoEn*` de cada `POST` | Exacto | Dicen si la app cree que guardó |
| K7 | Eventos del Pixel intentados solo con las cookies aceptadas | Exacto | Innegociable 6 |
| K8 | Cita y recordatorios: estado, marcas y qué toca en cada hora | Exacto | RN-06 a RN-08 |
| K9 | Ancho del documento a 375 px y foco en el título al cambiar de paso | Exacto | RNF-06 y accesibilidad |
| K10 | Segmento y filas de la cola, sin teléfono ni gente sin consentimiento | Exacto | Ley 21.719; se omite mientras §2.7 no esté en `dev` |

### 9.2 Excepciones

Una diferencia aceptable se declara en el kit con el control al que aplica, el campo y un motivo no vacío; jamás se
acomoda relajando un control. Una excepción sin motivo deja el control como no conforme.

### 9.3 Resultados

`IGUAL SALVO LO ESPERADO` (0): los diez controles conformes y toda diferencia restante declarada · `CON DIFERENCIAS`
(1): queda al menos un hallazgo sin arreglar o traspasado · `NO VERIFICABLE — <causa>` (3): la corrida no terminó o no
hay fila que comparar. `NO VERIFICABLE` nunca se interpreta como conforme.

### 9.4 Diferencias que se esperan aunque todo esté bien

Lista cerrada: nada se le agrega durante una réplica (RN-35).

| Diferencia | Por qué es esperada |
|---|---|
| `guardadoEnHubSpot: false` en la respuesta de `POST /api/lead` (202), y el contacto llega al espejo, no al CRM | En `dev` no hay `HUBSPOT_TOKEN`: `processLead` no escribe en el CRM y el contacto llega al espejo por la cola `crm` (RF-44) |
| `privacidad_aceptada_en`, `fecha_consentimiento`, `creado_en` y `hubspot_intento_en` cambian en cada corrida | Son horas del servidor |
| El `iframe` de Calendly muestra la agenda real | Es el enlace público; el runner solo lo mira y nunca reserva |
| Los eventos del Pixel aparecen como «intentados» y no como enviados | La red los bloquea a propósito |
| `/gracias` no muestra video ni logos | TBD-08 y TBD-09 |
| `/escritura` no muestra la prueba social | TBD-21 |
| La etapa de correos se omite | §2.7 todavía no está en `dev` (D10) |

### 9.5 Clasificación de hallazgos

| Categoría | Qué significa | Dónde se arregla |
|---|---|---|
| Dato de la ficha | La ficha está mal copiada | En el kit, contra la Spec y `src/content` |
| Texto | La pantalla muestra algo distinto del literal | `src/content/*` o el componente que lo pisa |
| App | La app guarda o calcula distinto de la Spec | `src/lib` o `src/app/api` |
| Integración | Supabase, el CRM, Calendly o la cola reciben o devuelven otra cosa | El adaptador o el módulo de esa integración |
| Configuración | Un paso humano del inventario falló | Según su camino: programa, fábrica o Sergio (§10) |
| Infraestructura | Un ambiente o una API de pruebas no respondió | Hosting, Supabase de pruebas |
| Diferencia esperada | Está en la lista cerrada | No se arregla |
| Choque con la Spec | Arreglarlo contradice la Spec | No se construye: se eleva con la definición y una recomendación |

**Desempate.** Entre dato de la ficha y app: si la Spec dice lo que la ficha no trae, es dato; si la ficha lo trae y la
app no lo produce, es app. Entre app e integración: si el cuerpo que la app mandó está bien y el servicio guardó otra
cosa, es integración.

### 9.6 Las cinco secciones de cierre

Pistas del kit (cada pista resuelta como hallazgo o descartada citando la Spec o el literal) · Choca con la Spec (los
elevados, con la definición que lo impide y la recomendación) · Quedan para el pedido siguiente (los traspasados, con
causa y regla propuesta; cada uno nombra el pedido que lo tomará) · Casos anteriores (qué pasó con los otros ocho en la
vía por fixture) · Para la Spec (el texto exacto a integrar, por sección; lo redacta la fábrica y lo integra la sesión
asistida con la decisión de Sergio).

---

## 10. Lo que hace una persona

Regla RN-36: un paso humano que no esté en esta tabla con su verificación es un defecto del propio sistema. Niveles de
autonomía: **programa** = el servicio lo repara solo · **fábrica** = pedido con código o contenido · **Sergio** =
pedido exacto, con el valor en rojo · **lista** = lista de comprobación mensual, porque no hay API.

### 10.1 Inventario del embudo

| ID | Paso humano | Cómo se verifica por programa | Si falla, se repara así | Con qué se quitaría |
|---|---|---|---|---|
| H-01 | Pegar `HUBSPOT_TOKEN` en `production` | `GET /api/salud` de `production`: `configuracion.hubspot_token = true` (RF-94) | Sergio: pedido exacto con el camino en el CRM y en el hosting | No se quita: es un secreto |
| H-02 | Pegar `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en `production` (TBD-13) y en `dev` (TBD-22) | `GET /api/salud`: `supabase = ok` en cada ambiente | Sergio: pedido exacto por ambiente | No se quita |
| H-03 | Crear las propiedades `iapro_*` en el CRM (hecho el 25-nov-2026) | `GET /api/salud` de `production`: `crm_propiedades = completas` (RF-94, solo lectura) | Sergio: pedido con el nombre exacto de cada propiedad que falta y su tipo (§2.1.1) | La app las crearía al arrancar si se ampliara el alcance del token: queda como candidato |
| H-04 | Pegar `CALENDLY_TOKEN` y `CALENDLY_WEBHOOK_SECRET` en `production` | `GET /api/salud`: los dos booleanos en `true` | Sergio: pedido exacto | No se quita |
| H-05 | Suscribir el webhook de Calendly corriendo el script en la consola del hosting | `GET /api/salud`: `calendly_webhook = suscrito` | **Programa:** la app lo hace sola al arrancar (RF-95). Si sigue en `no_suscrito` con el token puesto, pedido a la fábrica | **Se quita con RF-95** |
| H-06 | Configurar el evento de Calendly: 30 min, videollamada, solo nombre y email, disponibilidad | Solo lectura con el token: duración y ubicación del evento del enlace público. Las preguntas y la disponibilidad, no | Sergio: pedido con la lista de la Spec | Lista, para lo no verificable |
| H-07 | Importar y publicar los flujos de n8n y crear sus credenciales | API del n8n de iapro · PRODUCCIÓN, solo lectura: el flujo existe, está publicado y tuvo ejecuciones sin error en 24 h (TBD-25) | Sergio: pedido exacto nombrando el flujo y la instancia. Las credenciales, siempre Sergio | En pruebas se repararía por programa, cuando exista la instancia (TBD-24) |
| H-08 | Pegar `N8N_HMAC_SECRET` igual en la app y en n8n del mismo ambiente | En `dev`: una llamada firmada del runner responde 200. En producción: el flujo tuvo ejecuciones sin 401 en 24 h | Sergio: pedido exacto nombrando el ambiente; nunca el valor | No se quita |
| H-09 | Entregar los datos legales para `content/legal/privacidad.md` | El archivo publicado no trae `[[FALTA` ni campos vacíos, y el dominio del correo de datos tiene MX | Fábrica si el texto está mal; Sergio si falta el dato | No se quita: es un dato de la empresa |
| H-10 | Completar los `[[FALTA]]` del perfil o borrar esas láminas | `docs/contenido/perfil-instagram.md` sin marcas en lo que se publica | Sergio: pedido con cada marca y su línea | No se quita |
| H-11 | Publicar la bio con su enlace, los posts fijados y las destacadas | Lado de la app: cada enlace de la tabla responde 200 en la landing y conserva sus UTM. Lado de Instagram: no verificable sin API | Lista mensual (RF-91); los enlaces rotos, fábrica | Una API de Instagram con cuenta de desarrollador: fuera del alcance |
| H-12 | Mantener la app de Meta, su token de larga duración y pasar cada URL nueva por el Sharing Debugger (RF-59) | API de n8n: el flujo publicado y con ejecuciones sin error. Lado de la app: el enlace del DM llega a la landing con sus UTM y la ruta tiene `og:image`. Token: si la última ejecución da 401 o 190, venció | Flujo y enlace, fábrica; token o app de Meta, Sergio con pedido exacto | Renovación del token dentro del propio flujo: candidato |
| H-13 | Activar la respuesta instantánea de Messenger y el botón Reservar de la página | Lado de la app: el enlace del botón llega a la landing con sus UTM | Lista mensual | No hay API gratuita |
| H-14 | Dominio y registros hacia el hosting (TBD-03) | Resolución DNS y certificado válido, en solo lectura | Sergio: pedido con los registros exactos | No se quita |
| H-15 | Poner la etiqueta de disparo a cada pedido | `node scripts/fabrica/issue.mjs revisar <N>` dice si corresponde | Sergio, un clic por vuelta (D6) | No se quita con esta versión de la fábrica |
| H-16 | Mezclar `dev` en `main` | `GET /api/salud`: el commit de `production` igual al último de `dev` con réplica «igual» | Sergio, siempre (regla 4) | Decisión de Sergio, revisable con la métrica de hallazgos reabiertos (D16) |
| H-17 | Prueba real TBD-01: reservar una hora desde el celular en `production` | No verificable sin reservar. El runner comprueba todo lo previo | Sergio, una vez (D15) | No se quita |
| H-18 | Marcar la asistencia después de la reunión (RF-63) | En `dev`: el runner marca la asistencia con su token y verifica que el segmento cambie. En producción: que la ruta responda | Fábrica si el segmento no cambia; el acto de marcar es del negocio | Calendly podría informarlo por webhook: candidato |
| H-19 | Crear el Supabase de pruebas y el servicio `replica`, y pegar sus variables (TBD-22, TBD-23) | El servicio responde y `GET /api/salud` de `dev` dice `supabase: ok` | Sergio: pedido exacto (última tanda) | No se quita |
| H-20 | Publicar el flujo `supabase-despierto` y apagar el cron del hosting | API de n8n: el flujo publicado y con su ejecución diaria en verde | Sergio: pedido exacto | No se quita |

**Lo que el verificador puede comprobar en `production` pasa siempre por `GET /api/salud` o por lecturas públicas (DNS,
enlaces).** Nunca toca el hosting, el CRM o Calendly de `production` con un secreto propio: esos secretos viven solo en
la app de `production` (RN-28).

### 10.2 Lo que una persona hace dentro de la réplica

| Cuándo | Qué hace | ¿Siempre? | Con qué se quita |
|---|---|---|---|
| Al abrir el pedido de una vuelta | Pone la etiqueta de disparo | Sí, una vez por vuelta | Nada, con esta versión de la fábrica (D6) |
| Al empezar | Aprueba el PR del kit si el riesgo salió alto | Solo si el kit toca algo fuera de `replica/casos` | Queda por diseño |
| Durante la corrección | Responde un choque con la Spec | Solo si ocurre | Es una decisión de producto |
| Durante la corrección | Ejecuta un pedido exacto: pega un secreto, crea una cuenta | Solo si el inventario falló en algo suyo | Cada paso que se convierte en paso de la app (RN-36) |
| Al entregar la fábrica | Aprueba el PR si el riesgo es alto | Solo si toca legales o configuración del despliegue | Queda por diseño |
| Paso a `production` | Mezcla `dev` en `main` | Sí, cuando cambió la app | D16: revisable con la métrica |
| Cada mes | Recorre la lista de comprobación de Instagram y Facebook | Sí, mientras no haya API | Una API o la cuenta de desarrollador de Meta |

### 10.3 Cuánto queda humano

Una réplica sin nada que arreglar pide **0 clics**. Una que corrige la app pide **2**: la etiqueta del pedido y el
merge a `main`. Una que encuentra un secreto vencido pide, además, pegar ese secreto, y nada puede evitarlo. De los
veinte pasos del inventario, uno se convierte en paso de la app en esta construcción (H-05, con RF-95), nueve son
secretos o cuentas que quedan de Sergio con pedido exacto, tres quedan en lista mensual por falta de API y el resto son
decisiones de negocio.

---

## 11. Seguridad

### 11.1 Las diez barreras

| ID | Barrera | Qué comprueba |
|---|---|---|
| B-01 | Dirección del ambiente | Sale de `ambientes.json`; ninguna opción la cambia en tiempo de ejecución |
| B-02 | Origen efectivo | Antes de cada escritura, el origen de la página es exactamente el del perfil |
| B-03 | Base correcta | `GET /api/salud` responde `supabase: ok` y la fila centinela existe; si no, posible lectura cruzada: `NO CORRIÓ` |
| B-04 | Perfil de `production` | Si el ambiente es `production`, el perfil es `solo_lectura`; cualquier otro valor se rechaza antes de abrir el navegador |
| B-05 | Marca del lead | El email lleva el dominio de réplica y el nombre empieza con «Réplica» |
| B-06 | Red fuera del ambiente | El navegador bloquea toda escritura hacia otro origen; siempre Meta y siempre los `POST` a Calendly |
| B-07 | Sin correos | Ninguna ruta del runner envía nada: las de recordatorios y la cola solo preguntan y marcan |
| B-08 | Estado del lead | Antes de la primera escritura de cada etapa, el lead está en un estado que la etapa acepta |
| B-09 | Secretos por ambiente | Los cargados son los de `dev`; si alguno coincide con el nombre de uno de `production`, `NO CORRIÓ` |
| B-10 | Nada se borra | Ningún `DELETE`, salvo la limpieza programada de §12.2, que corre aparte del runner |

### 11.2 Manejo de secretos

Cada secreto llega solo al servicio que lo usa, en el ambiente `dev`. `production` no tiene ninguno de la réplica.
Nunca en la salida: el limpiador cubre consola, resumen, filas, imágenes y errores. Nunca en el código ni en el chat: no
se leen ni se imprimen valores, y no se le piden a Sergio por el chat —él los pega en el hosting—. Las pruebas del
runner nunca llaman al `dev` real: usan un navegador y un Supabase simulados.

### 11.3 Superficie de red permitida

| Destino | Lectura | Escritura |
|---|---|---|
| App de `dev` | Sí | Sí, según el perfil |
| Supabase de pruebas | Sí | Sí, solo `replica_*` y el bucket |
| `calendly.com` (el `iframe`) | Sí | No |
| `connect.facebook.net`, `facebook.com` | No | No |
| CRM real, Brevo, Meta, el SaaS | No | No |
| `production` | Solo `GET /` y `GET /api/salud` | No |

---

## 12. Operación

### 12.1 Lanzar y retomar

| Acción | Cómo |
|---|---|
| Lanzar una corrida completa | En la consola del servicio `replica`: `node replica/runner.mjs --caso <caso> --etapa todo --ambiente dev` |
| Lanzar una etapa suelta | Igual, con `--etapa <nombre>`; las etapas después del contacto exigen `--email` |
| Retomar una corrida detenida | Igual, agregando `--email <el del resumen>` |
| Pausar toda la automatización | Crear la variable `REPLICA_PAUSA` en el servicio `replica` de `dev` |
| Reanudar | Borrar esa variable |
| Cambiar el caso vigente | Editar `replica/casos/vigente.json` en un PR hacia `dev` |

### 12.2 Qué deja cada corrida y su limpieza

| Dónde | Qué queda | Limpieza |
|---|---|---|
| Supabase de pruebas, `leads` y `lead_eventos` | Un lead del runner por corrida | Rutina del servicio: borra los de más de 30 días, salvo el centinela y el lead de ejemplo |
| Supabase de pruebas, `hubspot_espejo` | Los contactos de prueba | Igual, 30 días |
| Supabase de pruebas, `replica_corridas` y `replica_configuracion` | Resumen, datos y el estado del inventario | 90 días |
| Bucket `replica` | Imágenes por corrida | 30 días |
| Repositorio | La comparación del caso | Permanente: es la evidencia |
| Comunicaciones | Ninguna. Ni a personas reales ni a buzones de prueba | — |

### 12.3 Qué ves y qué haces

| Qué ves | Qué significa | Qué haces |
|---|---|---|
| `ETAPA LISTA` | La corrida terminó | Leer los hallazgos y seguir el ciclo |
| `DETENIDO` con email | Quedó un lead a medias | Corregir la causa y retomar ese lead |
| `NO CORRIÓ` | No se escribió nada | Corregir la causa y lanzar de nuevo |
| El decisor dice `esperar` muchas veces | Hay algo bloqueando | Revisar si quedó una corrida marcada en curso |
| Aviso de `production` | `GET /api/salud` de `production` falló | Revisar el hosting y Supabase |

---

## 13. Cómo se prueba el propio runner

| Nivel | Qué se prueba | Credenciales | Dónde corre |
|---|---|---|---|
| Unitario | El decisor, con la tabla de decisión completa | Ninguna | Gate (paso `replica:check`) |
| Unitario | Cada barrera, con entradas válidas e inválidas, y que las causas no traen secretos | Ninguna | Gate |
| Unitario | El lector de kit: faltantes, `null` frente a vacío, valores fuera del catálogo | Ninguna | Gate |
| Unitario | El limpiador, incluido un secreto que aparece después del arranque | Ninguna | Gate |
| Unitario | La cota de duración frente al tope del servicio | Ninguna | Gate |
| Unitario | Las firmas, con secretos ficticios, contra `src/lib/firma.ts` | Ninguna | Gate |
| Unitario | Cada control del verificador, en sus tres resultados | Ninguna | Gate |
| Unitario | Las reglas del redactor: un hallazgo, una categoría y un camino | Ninguna | Gate |
| Unitario | El inventario: los siete campos de cada paso, ninguno «por definir» | Ninguna | Gate |
| Integración | Las etapas contra un navegador simulado que responde como la landing | Ninguna | Gate |
| Integración | La vía por fixture de los nueve casos, contra su ficha | Ninguna | Gate |
| Contrato | El runner se niega a correr sin variables; `production = solo lectura` está codificado | Ninguna | Gate |
| Punta a punta | La corrida real sobre `dev` y la verificación diaria | Las de `dev` | Servicio `replica`, programado |

El paso `replica:check` se agrega a `gate.completo` de `factory.config.json`. **Ese archivo es de riesgo alto: lo
aprueba Sergio.**

---

## 14. Riesgos y límites conocidos

| ID | Riesgo o límite | Severidad | Mitigación |
|---|---|---|---|
| L-01 | La fábrica exige que una persona ponga la etiqueta de cada pedido, y la llave de tanda no sirve para un bot propio | Alta | Un pedido por vuelta, con todos los hallazgos: un clic por vuelta (D6). Si alguna versión de la fábrica lo permite, se revisa |
| L-02 | `dev` no tiene Supabase ni espejo: hoy sus leads se van a los registros | Alta | Son prerrequisitos (TBD-22) y van en la última tanda |
| L-03 | El CRM no tiene portal de pruebas | Media | El espejo prueba la forma exacta de la llamada; la prueba real queda en TBD-01 |
| L-04 | Calendly no tiene modo de prueba | Media | Se simula con el webhook firmado |
| L-05 | El plan gratis de Supabase se pausa a los 7 días sin uso | Media | La corrida diaria lo mantiene despierto, y además `GET /api/salud` de `dev` |
| L-06 | Cada corrida deja un lead de prueba | Baja | Limpieza a los 30 días (§12.2) |
| L-07 | El runner depende del texto visible de los botones | Alta | Los textos salen de `src/content`: la ficha se regenera desde ahí en el mismo PR y el runner nombra el rótulo que no encontró |
| L-08 | Un redespliegue de `dev` a mitad de corrida | Media | `DETENIDO` con email; se retoma el mismo lead (RN-38) |
| L-09 | `.github/workflows` es de la fábrica | Media | El runner corre en el hosting (D7) |
| L-10 | El n8n de pruebas no existe | Media | Verificación en solo lectura contra producción; los pasos de pruebas quedan `no_verificable` (TBD-24) |
| L-11 | Instagram y Facebook no tienen API gratuita para leer el perfil publicado | Media | Se verifica el lado de la app y el resto va en la lista mensual (D13) |
| L-12 | Los secretos y las cuentas son de Sergio: uno vencido detiene el embudo hasta que él lo pegue | Alta | Verificación diaria y pedido exacto el mismo día: el tiempo caído se mide en horas, no en semanas |
| L-13 | RF-94 agrega estados a una ruta pública | Alta | Solo booleanos y estados cerrados; la prueba busca cada secreto ficticio en la respuesta; lo revisa el revisor de seguridad |
| L-14 | RF-95 escribe en Calendly al arrancar la app de `production` (crea una suscripción, no una reserva) | Media | Idempotente, comprueba antes de crear, nunca borra, y es lo mismo que hoy hace el script a mano |
| L-15 | El espejo debe imitar bien las rutas del CRM que usa la app; si el CRM cambia su API, el espejo miente | Media | El espejo valida la forma del cuerpo contra `buildUpsertBody`, con prueba, y pasa la batería de contrato de RNF-08 |
| L-16 | El `iframe` de Calendly puede tardar o no cargar en un navegador sin cabeza | Media | Tope propio y control del `iframe` por su dirección, no por su contenido |
| L-17 | Chromium en la imagen pesa | Baja | Una sola imagen, con la estrategia liviana de `infra/n8n` |

---

## 15. Métricas de éxito

| Métrica | Definición | Meta |
|---|---|---|
| Intervenciones por réplica | Clics de Sergio después del pedido | 2 (etiqueta y merge), o 0 si no hubo que corregir |
| Inventario en verde | Pasos del inventario en `en_orden` sobre los verificables | 100 % al cerrar una réplica |
| Hallazgos reabiertos | Los que vuelven a `detectado` después de cerrados | 0: indican una regla que no era general |
| Pasos humanos convertidos | Filas del inventario que pasaron a ser paso de la app | Creciente: 1 en esta construcción (H-05) |
| Casos en la vía por fixture | Casos con prueba de integración en el gate | Uno por caso del kit y uno por hallazgo del runner cerrado |
| Corridas hasta «igual» | Corridas necesarias para cerrar una réplica | A medir con el primer caso; bajar con cada uno |
| Duración de una corrida | Tiempo de la corrida completa | Bajo 12 minutos |
| Cobertura de la ficha | Valores con fila en la comparación | 100 % |
| Leads reales afectados | Filas o contactos de producción tocados por el runner | 0, siempre |
| Correos enviados por el runner | A cualquier buzón | 0, siempre |

---

## 16. Anexos

### 16.1 Ejemplo de resumen de corrida

```
RESULTADO: ETAPA LISTA — todo — diagnostico-califica-agenda-20261230@<dominio de réplica>
Caso «diagnostico-califica-agenda» · etapa «todo» · 30-12-2026 11:40 (hora de Chile) · dev, commit 0b078a2.

Qué pasó
- Entrada: la landing cargó con utm_source=ig_bio; cookies aceptadas; el Pixel intentó cargar y la red lo bloqueó.
- Contacto: el lead quedó con paso contacto y calificación pendiente; el espejo recibió el contacto con lifecyclestage lead.
- Preguntas: dueño, 11-50, documentos, este mes; llegó a la agenda; Supabase y espejo con califica.
- Cita: el iframe cargó con el nombre y el email; se simuló la reserva por webhook; cita agendada a 48 horas.
- Recordatorios: a 23 horas toca el de 24h con el asunto esperado; a 30 minutos toca el de 1h; la marca no se repite.
- Correos: §2.7 no está en dev, etapa omitida.

Acciones fuera de la pantalla
- POST /api/calendly (firmado, dev) · GET y POST /api/recordatorios/* (HMAC, dev)

Valores distintos de la ficha
- leads.empresa: la ficha dice «Réplica SpA» y quedó «Réplica SpA » (espacio final).

Textos distintos de la ficha
- Ninguno.

Eventos del Pixel
- Lead: intentado · Schedule: intentado

Diferencias que se esperan
- /gracias sin video ni logos (TBD-08, TBD-09).

Cómo seguir
Nada: la etapa quedó lista. Hay 1 hallazgo para el pedido.
```

### 16.2 Ejemplo de decisión del decisor

```json
{ "accion": "correr", "motivo": "dev publicó 0b078a2 y todavía no se probó con «diagnostico-califica-agenda»", "caso": "diagnostico-califica-agenda" }
{ "accion": "nada", "motivo": "dev está al día: 0b078a2 ya se probó con «diagnostico-califica-agenda» el 30-12-2026 11:40 (hora de Chile)" }
```

### 16.3 Kit mínimo de un caso

```
replica/casos/diagnostico-califica-agenda/kit/ficha.json
replica/casos/diagnostico-califica-agenda/kit/recorrido.json
replica/casos/diagnostico-califica-agenda/kit/README.md
replica/casos/vigente.json  →  { "caso": "diagnostico-califica-agenda" }
```

`recorrido.json` mínimo:

```json
{
  "oferta": "diagnostico",
  "contacto": { "nombre": "Réplica califica-agenda", "empresa": "Réplica SpA", "consentimientoMarketing": false },
  "utm": { "source": "ig_bio", "medium": "social" },
  "cookies": "aceptar",
  "respuestas": { "rol": "dueno", "tamano": "11-50", "proceso": "documentos", "plazo": "este_mes" },
  "cita": { "inicio_en_horas": 48, "reservada_hace_horas": 0, "cancelar": false },
  "recordatorios": [{ "inicio_en_horas": 23, "reservada_hace_horas": 4 }, { "inicio_en_minutos": 30 }],
  "bot": false
}
```

### 16.4 Fuentes

- Pedido: `docs/_pedidos/Pedidos_Nuevos_20261230/RF_ReplicaAutonoma_EmbudoVta_V1.docx` (versión 1, revisión 2).
- Spec normativa: `docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` (§1 a §7) y su mapa.
- Pasos humanos: `docs/guias/tus-pasos.md`, `docs/brain/puesta-en-marcha.md`, `docs/brain/infra-y-cuentas.md`,
  `infra/n8n/README.md`, `docs/contenido/perfil-instagram.md`, `scripts/calendly-suscribir.mjs`.
- Fábrica: `scripts/fabrica/issue.mjs`, `scripts/fabrica/llave.mjs` y `.claude/hooks/llave.mjs` (de ahí sale D6).
- Código: `src/content/`, `src/lib/registroLead.ts`, `src/lib/recordatorios.ts`, `src/lib/salidas.ts`,
  `src/lib/proveedores/`, `src/app/api/*`, `supabase/migrations/`.
