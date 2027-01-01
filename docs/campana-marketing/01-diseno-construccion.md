# Campaña de email marketing · Diseño de la construcción

> **Qué es:** el diseño de la campaña completa de email marketing del embudo del Diagnóstico: los cuatro segmentos
> (S1 a S4) sobre un solo motor, la asistencia a la reunión en un clic y el boletín mensual.
> **Para quién:** la fábrica (que lo construye con [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md))
> y Sergio.
> **Fecha:** 30-dic-2026 · **Decidió:** el equipo de expertos (arquitectura de datos, correo saliente, producto,
> ley 21.719) a partir del pedido `docs/_pedidos/Pedidos_Nuevos_20261230/RF_CampMarketing_EmbudoVta_V1.docx` y del
> diseño que Sergio aprobó el 26-nov-2026 (`docs/decisiones-celular-recordatorios-email.md` §3).
> **Manda sobre este documento:** la Spec (`docs/_md/Embudo_iapro_Especificacion_v0_4_0.md` §2.6 y §2.7). Los
> requisitos que la fábrica construye son RF-61 a RF-66 y RN-24 a RN-27; aquí está el cómo y el porqué.

---

## 0. Decisiones de partida

Son las que el equipo tomó para que esta campaña no quede a medias ni rompa lo que ya funciona. Ninguna tarea de la
fábrica las puede cambiar sola.

| # | Decisión | Por qué |
|---|---|---|
| **D1** | **Un solo motor de correo, el de la oferta `escritura` (RF-53):** el estado en Supabase, la app decide, la cola de salida (RF-44) entrega y el workflow `embudo-salidas` envía con Brevo | El pedido proponía dos rutas nuevas (`/api/marketing/*`) y un tercer workflow. Sería un segundo cerebro, contra RN-15, y dejaría el estado repartido entre HubSpot y Supabase. Con el motor que ya está en producción desde el 21-dic-2026, S2 a S4 son reglas y textos, no infraestructura |
| **D2** | **S1 se muda a Supabase antes de construir S2 (cierra TBD-20)** | Si S1 se queda en las 9 propiedades `iapro_email_*` y S2 a S4 nacen en Supabase, la regla «un correo cada 2 días por persona» (RN-25) no se puede calcular: nadie sabría todo lo que ya recibió esa persona |
| **D3** | **Brevo no decide nada: no se usan sus listas ni sus automatizaciones** | Es la misma regla que n8n (RN-15). Las automatizaciones del plan gratis están limitadas a 2.000 contactos y meterían la lógica del embudo en una herramienta que no se prueba ni se versiona. Brevo envía, avisa eventos y gestiona la baja: nada más |
| **D4** | **No se crea ninguna propiedad nueva en HubSpot** | El plan gratis va en 9 de 10 propiedades personalizadas (§2.1.1) y un segundo pipeline o una propiedad más exige plan pago. El segmento vive en `leads.correo_secuencia` y la asistencia en `leads.asistio` |
| **D5** | **La asistencia se marca en un clic desde un correo, no en el CRM** | El pedido dejaba a Sergio marcando `iapro_asistio` en HubSpot después de cada reunión. Un clic en un botón del aviso que ya le llega es menos trabajo, no gasta la última propiedad libre y deja el dato donde se decide (Supabase) |
| **D6** | **S1 se queda como está: 7 correos** | La sección 4 del pedido repetía el diseño del 26-nov-2026 (4 correos en 10 días). Esos 7 correos ya están escritos, aprobados por Sergio el 4-dic-2026 y publicados en producción: cambiarlos ahora sería rehacer trabajo terminado sin ninguna razón de negocio |
| **D7** | **El boletín de S4 es el mismo boletín mensual del pie del sitio (cierra TBD-16)** | Dos boletines serían dos listas, dos bajas y dos textos para lo mismo: una idea de automatización y algo para copiar, una vez al mes (prometía «un caso real»; Sergio cambió la promesa el 31-dic-2026, §6.4) |
| **D9** | **El lead viejo que calificó y aceptó marketing, sin cita y fuera de la ventana de 7 días de RN-09, entra a `s3`** | Son los leads que ya estaban guardados cuando se encendió S1: dieron el consentimiento y hoy no reciben nada. S3 es la puerta más suave (contenido cada 15 días, sin venta, con pausa automática a los 90 días sin clic). Responde también la pregunta abierta del pedido: la campaña parte con los leads ya guardados, no solo con los nuevos |
| **D10** | **Quien está en `s3` o `s4` del Diagnóstico y después pide la oferta `escritura` y califica, pasa a SE** | Pidió algo más específico y con venta propia. Sale del segmento del Diagnóstico mientras dure SE y vuelve a `s3` al terminarla. RN-25 ya impide que reciba dos correos con menos de 2 días. Es la única excepción a RN-19 |
| **D8** | **Ningún secreto nuevo, ninguna cuenta nueva, ningún workflow nuevo** | Brevo, su dominio autenticado (`correo.iapro.cl`), `BREVO_API_KEY`, `BREVO_WEBHOOK_TOKEN` y `embudo-salidas` ya están en producción desde diciembre. Lo único que Sergio pega en la última tanda es la migración de Supabase |

---

## 1. Lo que ya existe y no se toca

Antes de construir nada, esto ya está en producción y la campaña se apoya en ello. **Ninguna tanda puede dejarlo sin
funcionar.**

| Pieza | Dónde | Qué pasa si se rompe |
|---|---|---|
| Secuencia S1, 7 correos | Spec §2.6, `docs/email/secuencia-s1.md` | Quien calificó y no agendó deja de recibir la única secuencia viva hoy |
| Recordatorios de la cita | Spec §2.4 (RF-25 a RF-29) | Quien agendó no sabe que tiene reunión. **Son mensajes de servicio: no dependen del consentimiento de marketing (RN-08) y nunca se posponen** |
| Cola de salida y `embudo-salidas` | Spec §6.3 (RF-44), n8n iapro · **PRODUCCIÓN** | No sale ningún correo de la oferta `escritura`, ni ningún dato al CRM |
| Webhook de eventos de Brevo | Spec §2.6 (RF-36), `POST /api/email/brevo` | No se registran clics, bajas, rebotes ni quejas: el interés queda congelado y una baja no se respeta |
| Baja en un clic y `/agendar` | Spec §2.6 (RF-37, RF-38) | Un correo sin baja válida es una infracción de la ley 21.719 y una denuncia de spam |
| Secuencia SE de la oferta `escritura` | Spec §6.6 (RF-53) | La venta del SaaS jurídico deja de seguirse por correo |
| Dominio `correo.iapro.cl` autenticado | Cloudflare + Brevo (4-dic-2026) | Todo correo cae en spam |

**Regla de la tanda A:** la mudanza de S1 (RF-61) se hace sin perder ni un envío. Quien esté a medio camino de la
secuencia sigue en el mismo paso: la migración copia el estado de las 9 propiedades a `leads.correo_*` antes de que el
motor nuevo tome el control, y `embudo-email-envios` se despublica recién cuando la pasada nueva responda bien.

---

## 2. Arquitectura: un solo motor

```
  [ la app ]  decide todo, leyendo Supabase
      │
      │  1. calcula el segmento de cada lead        (RF-62 · leads.correo_secuencia)
      │  2. calcula qué correo toca de ese segmento (RF-61, RF-64, RF-65, RF-66)
      │  3. arma el correo entero: asunto, HTML, texto, cabeceras de baja
      ▼
  [ salidas ]  cola en Supabase, destino «correo»   (RF-44, ya construido)
      ▼
  [ n8n · embudo-salidas ]  cada 10 minutos, sin ningún IF de negocio
      ▼
  [ Brevo ]  envía con la API transaccional, etiqueta <segmento>-e<n>
      │
      ▼
  [ POST /api/email/brevo ]  apertura, clic, rebote, queja, baja  (RF-36, ya construido)
      ▼
  [ Supabase ]  correo_eventos + leads.interes            y, de copia, las 9 propiedades de HubSpot
```

**Lo que no hay:** ni `/api/marketing/pendientes`, ni `/api/marketing/sincronizado`, ni `embudo-email-marketing`, ni
listas de Brevo, ni automatizaciones de Brevo. Los requisitos del pedido RF-31, RF-32 y RF-33 quedan cubiertos por
RF-44 y RF-36, que ya existen y ya están probados.

### Por qué esto es más barato que lo que pedía el documento

| Pedido original | Este diseño |
|---|---|
| 2 rutas firmadas nuevas | 0: usa `POST /api/salidas/{pendientes,hecha}` |
| 1 workflow nuevo de n8n | 0: usa `embudo-salidas` |
| 3 propiedades nuevas en HubSpot (`iapro_segmento_email`, `iapro_brevo_sincronizado`, `iapro_asistio`) | 0: el plan gratis no las tiene |
| 4 secuencias armadas a mano en Brevo | 0: los correos los arma la app y se prueban con `fetch` simulado |
| Clave de API de Brevo por pegar | 0: ya está en n8n iapro · PRODUCCIÓN desde el 30-nov-2026 |
| Registros DNS por agregar | 0: `correo.iapro.cl` quedó autenticado el 4-dic-2026 |

---

## 3. Los cuatro segmentos

Una persona está en **un solo segmento a la vez** (RN-24) y lo decide la app en cada pasada de la cola, nunca una
herramienta externa.

| Segmento | Quién entra | Qué recibe | Cuándo sale |
|---|---|---|---|
| **S1** · Calificó y no agendó | RN-09, sin cambios | Los 7 correos de `docs/email/secuencia-s1.md` | Agenda → S2 · termina los 7 → S3 · baja, rebote o queja → fuera |
| **S2** · Agendó | Cita `agendada` o `hecha` | **Nada** entre la reserva y el fin de la cita (RN-26). Después: asistió → 1 correo de resumen y próximos pasos; no asistió → 2 correos para reagendar (a las 2 h y a los 3 días) | Reagenda → vuelve a S2 desde cero · contrata o responde → fuera (lo marca Sergio) · termina → S3 |
| **S3** · Todavía no es el momento | `no_es_momento`, o terminó S1 o S2 sin agendar | Un correo cada 15 días con un caso y una idea según su proceso; cada 2 meses, la invitación al diagnóstico | Agenda → S2 · 90 días sin ningún clic → `pausado` · baja → fuera |
| **S4** · No es para ti | `no_es_para_ti`, o se suscribió al boletín del pie del sitio | Solo el boletín mensual: un caso y una idea, sin venta ni invitación a agendar | Baja → fuera |
| **ninguna** | Sin la casilla de marketing marcada | Nada, nunca | — |

### Las transiciones, una por una

| De | A | Qué la dispara | Dónde queda |
|---|---|---|---|
| cualquiera | `s2` | El webhook de Calendly (RF-25) deja la cita `agendada` | `correo_agendo_desde` guarda el último correo que recibió antes de agendar (RN-14) |
| `s1` | `s3` | Se envió el correo 7 y no agendó | `lead_eventos` |
| `s2` | `s2` (de nuevo) | Reprograma la cita | El contador de S2 vuelve a 0; los recordatorios se vacían (RF-25) |
| `s2` | `s1` | Cancela la cita y le quedaban correos de S1 | Retoma en el paso donde estaba |
| `s2` | `s3` | Cancela y ya no le quedan correos de S1, o terminó S2 | `lead_eventos` |
| `s3` | `pausado` | 90 días corridos sin ningún clic válido | `correo_estado = pausado`; no se le vuelve a escribir |
| `pausado` | `s3` | Un clic válido, o vuelve a entrar por el formulario | `correo_estado = activo` |
| sin segmento | `s3` | Calificó, aceptó marketing, no tiene cita y su ventana de 7 días de RN-09 ya cerró (D9) | `lead_eventos`; parte en el primer correo quincenal, nunca en la invitación |
| `s3` o `s4` | `se` | Pide la oferta `escritura` y califica (D10) | Al terminar SE vuelve a `s3` |
| cualquiera | fuera | Baja, rebote duro o queja de spam | `correo_estado` y `consentimiento_marketing = false` (RN-27) |

**La asistencia no cambia el segmento:** decide qué rama de S2 corre. Sin respuesta a la asistencia después de 72
horas, S2 no manda nada y el lead espera; a los 15 días pasa a S3 igual, para que nadie quede detenido por un clic que
nunca llegó.

---

## 4. Datos nuevos

Migración `supabase/migrations/20261230120000_campana_segmentos.sql`. Todo lo demás ya existe desde la migración del
14-dic-2026: `correo_secuencia`, `correo_paso`, `correo_estado`, `correo_ultimo_envio`, `correo_ultimo_clic`,
`correo_clics`, `correo_agendo_desde`, `interes` y la tabla `correo_eventos`.

| Dato | Dónde | Valores | Para qué |
|---|---|---|---|
| `asistio` | `leads` · boolean, nulo por defecto | `true` · `false` · nulo (sin respuesta) | Elige la rama de S2 (RF-63, RF-64) |
| `asistio_en` | `leads` · timestamptz | Cuándo se marcó | Idempotencia del clic |
| `asistio_aviso_en` | `leads` · timestamptz | Cuándo salió el aviso al dueño | Que el aviso salga una sola vez por cita |
| `correo_pausado_en` | `leads` · timestamptz | Cuándo se pausó por desinterés | Regla de los 90 días de S3 (RF-65) |
| `boletin_ultimo_envio` | `leads` · timestamptz | Último boletín enviado | Que el boletín salga una vez al mes (RF-66) |
| `correo_ultima_apertura` | `leads` · timestamptz | Última apertura registrada | Que `iapro_email_ultima_apertura` del CRM no quede con una fecha vieja que parece actual. Solo referencia: ninguna decisión la lee (RN-12) |

Valores de `correo_secuencia`: `s1` · `s2` · `s3` · `s4` · `se` (la de la oferta `escritura`) · `ninguna`.
Valores de `correo_estado` (ya existentes): `activo` · `terminado` · `agendo` · `baja` · `rebote` · `queja` ·
`pausado` · `convertido`.

**Copia al CRM.** Cada cambio de `correo_secuencia`, `correo_paso`, `correo_estado`, `interes` o `asistio` encola una
salida `crm` que escribe las 9 propiedades `iapro_email_*` e `iapro_interes` del contacto. Es solo para que Sergio lo
vea en HubSpot: **ninguna decisión las lee** (D4). La asistencia no tiene propiedad en HubSpot y queda en el aviso del
correo y en Supabase.

---

## 5. Asistencia a la reunión, en un clic

1. La cita termina (`iapro_cita_inicio` + 30 min).
2. A los 30 minutos, la cola manda a `EMAIL_AVISOS_DUENO` un aviso con el nombre, la empresa, el email, el proceso
   principal y dos botones.
3. Sergio aprieta uno. Se abre `/cita/asistencia` con el resultado y no hay nada más que hacer.

- Los dos botones son enlaces con el token firmado de RN-13, con **otro propósito** que el de agendar y el de la baja:
  un token de baja no sirve para marcar asistencia ni al revés.
- El clic hace `POST`, nunca un `GET` que escriba: los antivirus de correo abren los enlaces y marcarían asistencia
  sola. El `GET` solo pinta la pantalla con el botón.
- Es idempotente: dos clics dejan una sola marca, y el segundo muestra «Ya estaba marcada».
- Si Sergio no aprieta nada, no pasa nada malo: S2 calla y a los 15 días el lead pasa a S3.

---

## 6. Los textos

Viven en `src/content/email-campana.ts` con una prueba «tal cual» (como `escritura.ts`). Se leen con las mismas reglas
de `docs/email/secuencia-s1.md` §2: `{nombre}` es la primera palabra del nombre; `{empresa}`, la empresa;
**[Variante por proceso]** cambia con los 6 valores de `iapro_proceso_principal`; `[DATO REAL: …]` lo completa Sergio y
si no hay dato se borra la frase entera; **Confirmar** marca un caso que no se envía hasta que Sergio lo confirme
(mientras tanto va el bloque genérico). Tono: tuteo, español de Chile neutro, sin exclamaciones, sin jerga y sin
culpar a nadie. El pie legal, la baja en un clic y el escape del HTML son los mismos de §2.6.1.

### 6.1 S2 · asistió · `s2-e1` · a las 2 horas del fin de la reunión

- **Asunto:** {nombre}, lo que vimos hoy y por dónde partir · Sin nombre: Lo que vimos hoy y por dónde partir
- **Vista previa:** Tu resumen en tres puntos y el siguiente paso.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Gracias por los 30 minutos. Este es el resumen de lo que conversamos sobre {empresa}, para que no se pierda:
  >
  > 1. La tarea que más horas te quita hoy.
  > 2. Cómo se puede hacer sin que nadie la repita a mano.
  > 3. Por cuál conviene partir, y por qué esa primero.
  >
  > **[Variante por proceso]** — la frase con el primer paso concreto de su proceso, de la lista de más abajo. Sin
  > proceso, el correo va sin esta frase.
  >
  > Si quieres avanzar, respóndeme este correo con una línea y te mando la propuesta. Si prefieres esperar, también
  > está bien: te seguiré escribiendo una idea o un caso cada tanto.
  >
  > Equipo iapro

- **utm_content:** `s2-e1`

- **Las frases del primer paso**, una por proceso. Casi todas piden juntar 10 ejemplos de lo que ya existe, que es lo
  que de verdad destraba el diagnóstico; `contenido` pide 3, porque quien recién empieza puede no tener 10
  publicaciones que lo representen, y `otro` pide los pasos de la tarea, no una cantidad. Sin proceso no va ninguna.

  - **atención** — «En tu caso, el primer paso es anotar las 10 preguntas que más te hacen los clientes: con eso ya se puede ver cuáles se pueden responder automáticamente y cuáles necesitan a una persona.»
  - **documentos** — «En tu caso, el primer paso es juntar 10 documentos de los que más repites: con eso ya se puede armar la plantilla.»
  - **datos** — «En tu caso, el primer paso es guardar 10 ejemplos de donde sacas los datos, sean correos, facturas o mensajes, y la planilla donde los anotas: con eso ya se puede ver qué dato va a qué columna.»
  - **ventas** — «En tu caso, el primer paso es anotar las últimas 10 personas que te preguntaron por lo que vendes, en qué quedó cada una y cuándo hablaste con ella por última vez: con eso ya se puede ver dónde se corta el seguimiento.»
  - **contenido** — «En tu caso, el primer paso es elegir 3 publicaciones tuyas que te representan y anotar qué te gusta de cada una: con eso ya se puede armar el calendario y el tono.»
  - **otro** — «En tu caso, el primer paso es escribir paso a paso cómo haces hoy la tarea que más horas te quita: con eso ya se puede ver qué parte deja de hacerse a mano.»

### 6.2 S2 · no asistió · `s2-e2` · a las 2 horas de la hora reservada

- **Asunto:** {nombre}, ¿lo dejamos para otro día? · Sin nombre: ¿Lo dejamos para otro día?
- **Vista previa:** Tu hora quedó libre. Elegir otra toma un minuto.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Te esperamos hoy y no alcanzaste a entrar. Pasa, no hay problema.
  >
  > La reunión son 30 minutos y sales con las 3 tareas de {empresa} que más horas se llevan y por cuál conviene
  > partir. No tienes que preparar nada.
  >
  > **Una idea mientras tanto:** la tarea que más conviene automatizar casi nunca es la más difícil, es la que se
  > repite todos los días sin cambiar.
  >
  > **[Elegir otra hora]({enlace_agenda})**
  >
  > Equipo iapro

- **utm_content:** `s2-e2`

### 6.3 S2 · no asistió · `s2-e3` · a los 3 días

- **Asunto:** Última vez que te escribo por esto
- **Vista previa:** Dejo tu hora disponible para otra persona.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > No te escribo más por la reunión. Si en algún momento te sirve, el enlace queda abajo y lo puedes usar cuando
  > quieras.
  >
  > **[Variante por proceso]** — un caso de su proceso, en dos líneas, de los guiones de los pilares 1 y 2 de
  > `docs/contenido/guiones.md`. Nunca el caso que ese proceso ya recibió en el correo 2 de la S1. **La forma dice de
  > qué se está hablando** (`pilares.md`): un guion del pilar 2 es un cliente real de iapro y se cuenta con el antes y
  > el después («Antes, … Hoy, …»); uno del pilar 1 es una demostración de lo que se puede hacer, no algo que le haya
  > pasado a nadie, y se cuenta como posibilidad («Un ejemplo de lo que se puede hacer: en vez de …»). Nunca al revés:
  > una demostración contada en pasado afirma un cliente que no existe.
  >
  > Te voy a seguir escribiendo de vez en cuando una idea o un caso de automatización, que es lo que pediste. Si ya no
  > te sirven, te das de baja abajo en un clic.
  >
  > **[Elegir una hora]({enlace_agenda})**
  >
  > Equipo iapro

- **utm_content:** `s2-e3`

- **Los casos por proceso.** Decidido por Sergio el 31-dic-2026: este correo lleva un **caso**, no un error. La S1 ya
  reparte una idea del pilar 3 en cinco de sus siete correos, así que cualquier error que se eligiera acá rozaría un
  correo que esa persona ya leyó. Un caso además cumple lo que el propio correo promete dos párrafos más abajo («una
  idea o un caso»), y es el último correo de la secuencia: cierra mostrando algo que funcionó y no señalando otro error.

  - **atención** (v08, pilar 1) — «Un ejemplo de lo que se puede hacer: en vez de que alguien lea todo el correo de contacto para repartirlo, cada mensaje se ordena solo y le llega a la persona que corresponde.»
  - **documentos** (v16, pilar 2, **Confirmar**) — «Antes, en una notaría revisaban a ojo que cada RUT y cada monto calzara en todo el documento. Hoy lo que no coincide va marcado y el abogado parte por ahí.»
  - **datos** (v03, pilar 1) — «Un ejemplo de lo que se puede hacer: en vez de copiar a mano a una planilla el nombre, el monto y la fecha de cada correo, la planilla se llena sola y tú revisas solo lo que no calza.»
  - **ventas** (v10, pilar 1) — «Un ejemplo de lo que se puede hacer: en vez de pedir un informe para saber cuánto vendiste, el lunes temprano te llega solo un resumen con las ventas, las cotizaciones y los clientes nuevos.»
  - **contenido** y **otro** — el bloque genérico: no tienen caso propio en el banco (`contenido` no tiene ninguno en
    los pilares 1 y 2, y el único de `otro` ya se lo lleva el correo 2 de la S1). Un caso de otro rubro se nota de
    inmediato que no es sobre esa persona, así que va una verdad general bien dicha.

- **El bloque genérico** de `s2-e3`, para `contenido`, `otro` y para un lead sin proceso:

  > Un ejemplo de lo que se puede hacer: en vez de que alguien repita la misma tarea cada semana, esa parte queda hecha sola y la persona solo revisa el resultado.

- **Confirmar** (igual que el correo 2 de la S1): los casos del pilar 2 describen clientes reales, así que no se mandan
  hasta que Sergio los confirme; mientras tanto sale el genérico. Hoy eso alcanza solo a `documentos` (v16): falta
  confirmar que ese caso incluye la verificación automática de datos. Si no la incluye, el guion pasa al pilar 1 como
  posibilidad y el texto se reescribe. Los otros tres son del pilar 1 y salen desde el primer envío.

### 6.4 S3 · cada 15 días · `s3-e<n>`

No son correos distintos: es **una plantilla** que la app arma con el caso o la idea que toca, según el proceso
principal. Se recorren las entradas del banco de más abajo que estén confirmadas, sin repetir, y cuando se acaban
vuelve a empezar por la primera. El tamaño de la empresa no entra en la elección: el código no lo mira.

- **Asunto:** [Variante por proceso] — siempre el contenido, nunca la venta. Ejemplo para `atencion`, de los que sí
  están en el banco de §6.4: «Lo que tus clientes preguntan fuera de horario»
- **Vista previa:** Un caso y una idea, en dos minutos de lectura.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > **[El caso]** — la entrada del banco de §6.4 que toca, con la forma de su pilar: una demostración del pilar 1 va
  > como posibilidad («Un ejemplo de lo que se puede hacer: en vez de…») y un caso del pilar 2 va en pasado («Antes,
  > … Hoy, …») y solo una vez confirmado. `[DATO REAL: …]` si lo hay; si no, va sin cifra.
  >
  > **[La idea]** — una cosa concreta que puede hacer esta semana sin contratar nada.
  >
  > Equipo iapro
  >
  > *Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.*

- **utm_content:** `s3-e<n>`, correlativo. La invitación bimestral (§6.5) usa el mismo formato, porque ocupa un turno
  de la misma cuenta (Spec RF-97): para separarlas en la métrica de §7 hay que mirar si el turno es 5, 9, 13…
- **Sin botón de agenda.** El cierre de venta va solo en el correo bimestral.

#### El banco de contenidos del quincenal

Cada entrada lleva sus tres textos escritos aquí, en una línea por entrada:
`- <proceso> · <id> · pilar <n> — «asunto» — «el caso» — «la idea»`.

**Hay dos series de id.** `vNN` es una entrada que sale de un guion de `docs/contenido/guiones.md`, los 30 Reels.
`bNN` es una entrada escrita directamente para este banco, que todavía no tiene Reel: `guiones.md` es un banco de
guiones de Reel con plantilla, conteo de palabras y CTA, así que numerar ahí un texto que no es un Reel diría que
existe un Reel que no existe. Cada `bNN` es, eso sí, un Reel posible, porque el texto ya está escrito. La app no inventa ninguno: una entrada que no esté
escrita en esta lista no existe para el código (prueba «tal cual»).

Qué forma lleva cada una, según su pilar (§6.3 y `docs/contenido/pilares.md`):

- Un guion del **pilar 1** es una demostración y va siempre como posibilidad, nunca en pasado: contado en pasado afirma
  un cliente que no existe. No necesita confirmación, porque no hay cliente que proteger.
- Un guion del **pilar 2** describe a un cliente real: entra con `confirmado: false` y no sale hasta que Sergio lo
  confirma. Las cifras van como `[DATO REAL: …]` si las hay; si no, el caso va sin cifra.
- **El boletín mensual (§6.6) usa el mismo banco**, demostraciones incluidas. Hasta el 31-dic-2026 su asunto y el pie
  del sitio prometían «Un caso real de IA aplicada a PyMEs»: anunciada así, una demostración afirma un cliente que no
  existe. Sergio decidió ese día **cambiar la promesa** en vez de dejar el boletín esperando casos reales, así que
  ahora promete «Una idea de automatización para tu pyme» en el asunto, en la vista previa, en el pie del sitio
  (`docs/contenido/sitio-iapro-v3.md` §2.10) y en el cierre del correo.

**Supuesto S7 (31-dic-2026).** El banco de guiones quedó casi agotado entre la S1 y la S2: del pilar 2 queda libre un
solo caso de cliente, v11 (v20 también es del pilar 2, pero habla de la oferta, no de un cliente), y del pilar 1 quedan
siete. Por eso el quincenal de S3 arma su caso con demostraciones del pilar 1, escritas como
posibilidad, en vez de los casos reales que pide el cuerpo de arriba. Es el mismo criterio que ya se aplicó en `s2-e3`.
Para volver a casos reales hay que escribir guiones nuevos del pilar 2, y eso necesita clientes que lo autoricen.

- atención · v01 · pilar 1 — «Lo que tus clientes preguntan fuera de horario» — «Un ejemplo de lo que se puede hacer: en vez de que un mensaje de las once de la noche espere hasta la mañana, un asistente responde al tiro el precio, las horas libres y dónde estás. Lo que no sabe, lo deja anotado para que alguien de tu equipo conteste al otro día.» — «Esta semana anota las cinco preguntas que más te llegan fuera de horario. Esa lista es un buen punto de partida.»
- atención · v07 · pilar 1 — «Las horas que quedan vacías porque nadie alcanzó a confirmar» — «Un ejemplo de lo que se puede hacer: en vez de que alguien pase la mañana llamando para confirmar, el día antes cada cliente recibe su hora con dos opciones, confirmar o cambiar. Tu equipo llama solo a los que no contestaron.» — «Esta semana cuenta cuántas horas se perdieron porque alguien no llegó ni avisó. Con ese número sabes si vale la pena automatizar la confirmación.»
- documentos · v02 · pilar 1 — «¿Cuánto tarda en salir una cotización tuya?» — «Un ejemplo de lo que se puede hacer: en vez de abrir la planilla de precios y copiar los datos a un documento en cada pedido, el pedido entra por un formulario y la cotización se arma sola con tus precios y tus condiciones. Alguien de tu equipo la revisa y la aprueba con un clic.» — «Esta semana mide cuánto pasa entre que llega un pedido y sale la cotización. Ese es el número que vas a querer comparar después.»
- documentos · v06 · pilar 1 — «El dato del cliente anterior que se puede quedar sin cambiar» — «Un ejemplo de lo que se puede hacer: en vez de abrir el contrato anterior y cambiar a mano el nombre, el RUT, la dirección y los montos, los datos se ingresan una sola vez en un formulario. El contrato se arma solo desde tu plantilla aprobada y queda listo para que una persona lo revise y lo firme.» — «Esta semana elige la plantilla que más usas y deja escrito qué datos cambian siempre. Con eso basta para partir.»
- documentos · v11 · pilar 2 — «Tasaciones: el informe que se armaba copiando a mano» — «Antes, en una empresa de tasaciones el tasador volvía de la propiedad y pasaba los datos, las fotos y los antecedentes a un documento, uno por uno. Hoy ingresa los datos una sola vez, el informe se arma solo con el formato de la empresa, y él revisa, ajusta su opinión profesional y firma.» — «Esta semana junta tres informes ya entregados y marca qué partes son siempre iguales. Eso es lo que se puede armar solo.»
- datos · v05 · pilar 1 — «Cuando nadie anota lo que se acordó en la reunión» — «Un ejemplo de lo que se puede hacer: en vez de salir de una reunión sin que nadie anote lo acordado, la videollamada se transcribe y al terminar llega un resumen corto con qué se habló, qué se acordó y quién hace cada tarea, con fecha.» — «Esta semana, al terminar cada reunión, anota en tres líneas qué se acordó, quién hace qué y para cuándo, y mándaselo a quienes estuvieron. Si después quieres grabar para que el resumen salga solo, avisa antes para qué es y pide permiso a todos.»
- datos · v09 · pilar 1 — «Los pedidos que alguien vuelve a escribir en otra parte» — «Un ejemplo de lo que se puede hacer: en vez de copiar a la planilla cada pedido de WhatsApp, el pedido se ordena solo por producto y cantidad, y el cliente recibe un resumen para confirmar antes del despacho. Lo que no se entiende, lo ve una persona.» — «Esta semana junta diez pedidos tal como llegaron, sin corregir lo que escribió el cliente. Borra nombres, teléfonos y direcciones antes de mostrárselos a alguien de afuera.»
- ventas · v04 · pilar 1 — «Cuando nadie vuelve a seguir una cotización» — «Un ejemplo de lo que se puede hacer: en vez de que el seguimiento quede para después y no llegue nunca, al mandar una cotización queda anotada la fecha. Si a los tres días no hay respuesta sale un mensaje corto con tu firma, y si el cliente responde la conversación llega a tu vendedor con todo el historial.» — «Esta semana cuenta las cotizaciones del último mes que quedaron sin respuesta y nadie volvió a tocar. Ese es tu punto de partida.»
- ventas · b01 · pilar 1 — «Cuando no sabes a cuántos clientes les debes una respuesta» — «Un ejemplo de lo que se puede hacer: en vez de revisar Instagram, el correo y WhatsApp para saber quién quedó esperando, cada consulta se anota sola en una misma lista, con la fecha, por dónde llegó y en qué quedó. Tu vendedor la abre en la mañana y sabe a quién responder.» — «Esta semana revisa tus chats de WhatsApp de los últimos quince días y busca los que terminan con una pregunta del cliente sin respuesta. Contéstalos y cuenta cuántos eran.»
- ventas · b02 · pilar 1 — «Clientes que hace meses no te compran» — «Un ejemplo de lo que se puede hacer: en vez de acordarte de un cliente antiguo cuando aparece por casualidad, cada mes llega una lista con los que llevan meses sin comprar y nadie ha vuelto a contactar. Tu vendedor elige a cuáles llamar y queda anotado qué respondió cada uno.» — «Esta semana revisa tus ventas del último año y anota quiénes no compran hace más de seis meses. Parte llamando a los tres que más te habían comprado.»
- contenido · b03 · pilar 1 — «Tus clientes ya te dieron los temas» — «Un ejemplo de lo que se puede hacer: en vez de que las preguntas de tus clientes se respondan una y otra vez y se pierdan en el chat, cada semana te llega la lista de las que más se repitieron. Eliges una y ya tienes de qué hablar en tus redes.» — «Esta semana anota las diez preguntas que más te hicieron los clientes, con sus palabras y sin nombres ni datos de nadie. Cada una es un tema para publicar.»
- contenido · b04 · pilar 1 — «Publicar tres días seguidos y después desaparecer un mes» — «Un ejemplo de lo que se puede hacer: en vez de buscar un rato libre cada día para publicar, una vez al mes revisas y apruebas las publicaciones del mes completo, y cada una sale sola el día y la hora que le toca. Lo que no apruebas, no se publica.» — «Esta semana elige un día fijo y deja listas cuatro publicaciones de una vez. Si tienes cuenta de empresa en Instagram o página en Facebook, puedes dejarlas programadas ahí mismo, sin pagar nada.»
- contenido · b05 · pilar 1 — «El trabajo que quedó bien y nadie vio» — «Un ejemplo de lo que se puede hacer: en vez de que las fotos de un trabajo terminado queden guardadas donde nadie más las ve, al cerrar el trabajo se arma un borrador de publicación con esas fotos y un texto corto de lo que se hizo. Tú lo revisas y decides si se publica.» — «Esta semana elige un trabajo que te haya quedado bien y escribe en tres líneas qué pedía el cliente, qué hiciste y cómo quedó. Antes de publicarlo, pídele permiso y tapa en las fotos nombres, direcciones, patentes y caras de personas.»
- otro · b06 · pilar 1 — «Los clientes que llaman para preguntar en qué va lo suyo» — «Un ejemplo de lo que se puede hacer: en vez de que el cliente tenga que llamar para saber cómo va su pedido o su trámite, cada vez que avanza de etapa le llega un mensaje corto que dice en cuál está y qué sigue. Si igual quiere hablar con una persona, puede.» — «Esta semana escribe las etapas de un trabajo tuyo, de principio a fin, con las palabras que usarías con un cliente. La próxima vez que uno avance, avísale por WhatsApp.»
- otro · b07 · pilar 1 — «Los papeles que el cliente siempre queda debiendo» — «Un ejemplo de lo que se puede hacer: en vez de pedir por WhatsApp un papel a la vez y perder días esperando, al cliente le llega la lista completa de lo que tiene que mandar y, si falta algo, recibe recordatorios automáticos hasta que esté todo. Tu equipo empieza cuando ya no falta nada.» — «Esta semana escribe todo lo que necesitas de un cliente para empezar y mándaselo al próximo en un solo mensaje. Después cuenta cuántas veces tuviste que volver a pedirle algo.»

**`contenido` y `otro` tienen entradas escritas para el correo.** El banco de guiones no trae ninguna para esos dos
procesos —`pilares.md` lista cinco tareas y «crear contenido para redes» no está entre ellas—, así que sus quincenales
salían con el bloque genérico (§2.7.1) en todos los envíos. Las cinco entradas `b03` a `b07` se escribieron
directamente para este banco.

### 6.5 S3 · cada 2 meses · `s3-e<n>` (la invitación)

- **Asunto:** {nombre}, ¿lo vemos juntos en 30 minutos? · Sin nombre: ¿Lo vemos juntos en 30 minutos?
- **Vista previa:** Gratis, por videollamada, sin preparar nada.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > Te he mandado ideas y casos estos meses. Si quieres verlo aplicado a {empresa}, hacemos un diagnóstico de 30
  > minutos por videollamada: revisamos cómo trabajan hoy y te vas con las 3 tareas que más conviene automatizar y por
  > cuál partir.
  >
  > Es gratis, no tienes que preparar nada y no hay nada que firmar después.
  >
  > **[Elegir mi hora]({enlace_agenda})**
  >
  > Equipo iapro

- **utm_content:** `s3-e<n>`, el mismo correlativo del quincenal: la invitación ocupa los turnos 5, 9, 13… de esa
  cuenta, no una serie propia.

### 6.6 S4 y el pie del sitio · boletín mensual · `boletin-<aaaa-mm>`

El mismo correo para los dos: quien quedó «no es para ti» y quien se suscribió desde el pie del sitio.

- **Asunto:** Una idea de automatización para tu pyme · <mes>
- **Vista previa:** Qué se puede automatizar y qué puedes probar esta semana.
- **Cuerpo:**

  > Hola {nombre}:
  >
  > **[La idea del mes]** — el caso o la demostración que toca del banco de §6.4, con la forma de su pilar: un caso de
  > cliente va en pasado y solo confirmado; una demostración va como posibilidad. Sin nombre del cliente y sin cifra
  > que no esté validada.
  >
  > **[Para copiar]** — una cosa que cualquiera puede probar esta semana, con herramientas que ya tiene.
  >
  > Equipo iapro
  >
  > *Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.*

- **utm_content:** `boletin-<aaaa-mm>`
- **Nunca lleva botón de agenda ni oferta.** Es lo que se prometió al marcar la casilla.

### 6.7 Aviso de asistencia al dueño · `aviso-asistencia`

No es marketing: va a `EMAIL_AVISOS_DUENO` y no lleva baja.

- **Asunto:** ¿Asistió {nombre} de {empresa}?
- **Cuerpo:** nombre, empresa, email, proceso principal, tamaño, hora de la cita en hora de Chile, y los dos botones
  **[Sí, asistió]** y **[No llegó]**. Abajo, una línea: «Si no aprietas nada, no se le manda ningún correo.»

### 6.8 Pantallas de `/cita/asistencia` (literal)

Viven en `src/content/email-campana.ts`.

| Caso | Elemento | Texto |
|---|---|---|
| Antes de marcar | Título | ¿Asistió a la reunión? |
| | Texto | Marca lo que pasó y le mandamos el correo que corresponde. Si no marcas nada, no se le escribe. |
| | Botones | Sí, asistió · No llegó |
| Marcado «asistió» | Título | Listo, quedó como asistió |
| | Texto | En un par de horas le llega el resumen con los próximos pasos. |
| Marcado «no llegó» | Título | Listo, quedó como no llegó |
| | Texto | Le vamos a escribir dos veces para que elija otra hora, y después lo dejamos tranquilo. |
| Ya estaba marcada | Título | Ya estaba marcada |
| | Texto | Esta reunión ya tenía respuesta. No se manda nada dos veces. |
| Enlace que no sirve | Título | Este enlace ya no sirve |
| | Texto | Puede que esté incompleto o que sea de otra reunión. Escríbenos a contacto@iapro.cl. |

### 6.9 Aviso al dueño cuando la copia del estado de S1 se rinde · `aviso_importacion_s1`

No es marketing: va a `EMAIL_AVISOS_DUENO` y no lleva baja. Sale una sola vez por salida, cuando la copia del estado de
S1 queda `fallida` tras sus 5 intentos (RF-96). Vive en `src/content/email-campana.ts`.

| Elemento | Texto |
|---|---|
| Asunto | Los correos de seguimiento del Diagnóstico están detenidos |
| Introducción | La copia del estado de la S1 desde el CRM falló 5 veces seguidas y la cola dejó de intentarla. Mientras no se haga, no sale ningún correo de seguimiento del Diagnóstico, ni el boletín. |
| Rótulo del motivo | Motivo del último intento |
| Sin motivo guardado | sin detalle |
| Título de los pasos | Para reintentarla: |
| Paso 1 | 1. Corrige primero el motivo de arriba. |
| Paso 2 | 2. En Supabase, abre SQL Editor y New query, pega esta línea y aprieta Run: |
| Línea para pegar | update public.salidas set estado = 'pendiente', intentos = 0 where clave = 'crm:importar_estado_s1'; |
| Paso 3 | 3. La cola vuelve a intentarla en su próxima pasada, dentro de 10 minutos. |
| Cierre | Este aviso llega una sola vez. Si después de reintentarla vuelve a fallar, no llega otro: el motivo queda en los logs de Railway. |

El rótulo va como «Motivo del último intento: {motivo}», con el motivo escapado en el HTML. El aviso nunca lleva el
token ni ningún secreto.

---

## 7. Medición

Se suma a la tabla semanal de `docs/email/secuencia-s1.md` §5, ahora separada por segmento.

| Indicador | Cómo se lee | Alerta |
|---|---|---|
| Citas desde el correo, por segmento | Leads con `correo_agendo_desde`, agrupados por `correo_secuencia` | Es el indicador que importa |
| Reagendadas desde S2 | Citas nuevas de quien recibió `s2-e2` o `s2-e3` | Bajo 10 %: revisar el asunto de `s2-e2` |
| Respuesta de asistencia | Citas con `asistio` no nulo ÷ citas terminadas | Bajo 80 %: el aviso no se está leyendo |
| Pausados de S3 | Leads con `correo_estado = pausado` ÷ leads de S3 | Sobre 40 %: el contenido de S3 no sirve |
| Bajas por segmento | Bajas ÷ entregados, por segmento | Sobre 1 % en un segmento: revisar su frecuencia |
| Quejas de spam | Quejas ÷ entregados | Sobre 0,1 % hay que revisar; sobre 0,3 % se pausa el segmento |

---

## 8. Privacidad (ley 21.719)

- Entra solo quien marcó la casilla de marketing, con su fecha y hora guardadas (RF-22). Quien no la marcó queda en
  `correo_secuencia = ninguna` y nunca recibe nada.
- **El celular nunca sale del CRM y de Supabase:** no se manda a Brevo ni entra a ninguna campaña, en ningún paso
  (RN-09). La promesa de la landing es literal.
- Cada correo de marketing lleva la baja en un clic (RF-37) y la baja vuelve al CRM.
- La baja manda: quien se dio de baja no vuelve a entrar a ningún segmento aunque llene el formulario otra vez sin
  marcar la casilla (RN-27).
- Brevo (Francia, Unión Europea) ya está en la tabla de proveedores de `content/legal/privacidad.md` con su finalidad
  y el registro de aperturas y clics (TBD-12, cerrado el 28-nov-2026): **no hay proveedor nuevo que agregar.**
- El aviso de asistencia va al dueño, no al lead, y no lleva datos de más: nombre, empresa, email y respuestas del
  formulario, que ya son suyos.
- Las pruebas nunca llaman a Brevo, HubSpot ni Supabase de verdad: `fetch` simulado (RNF-04).

---

## 9. Lo que hace Sergio

Durante las tres tandas de construcción: **nada**, salvo crear cada issue y mezclar su PR. Todo lo que pide el pedido
original (cuenta de Brevo, clave de API, registros DNS) ya estaba hecho en diciembre.

En la última tanda, en su PC ([04-sesiones-y-ultima-tanda.md](04-sesiones-y-ultima-tanda.md)):

1. Aplicar la migración `20261230120000_campana_segmentos.sql` en Supabase (la sesión le marca dónde pegar).
2. Despublicar `embudo-email-envios` en el n8n de iapro · **PRODUCCIÓN**, cuando la pasada nueva responda bien.
3. Confirmar los casos de S3 y del boletín, uno por uno: «real» o «no». Un caso sin confirmar no sale: el proceso
   recibe las demás entradas que sí lo están, y el bloque genérico solo si no le queda ninguna. El boletín usa el mismo banco (§6.6), así que con
   el banco de hoy no sale con el genérico: manda demostraciones, que es lo que su promesa anuncia desde el 31-dic-2026. Lo mismo vale para **v16 en `s2-e3`** (§6.3), el único caso del pilar 2 que esa
   secuencia usa: falta confirmar que incluye la verificación automática de datos. Mientras tanto, `documentos` recibe
   el genérico.
4. Después de cada reunión: un clic en el correo. Eso reemplaza a marcar `iapro_asistio` a mano.

---

## 10. Trampas conocidas

- **El correo 7 de S1 y el primero de S3 pueden caer el mismo día.** Por eso RN-25 cuenta los correos de todos los
  segmentos juntos, no de cada secuencia por separado.
- **Un recordatorio de la cita no es un correo de marketing** y nunca se pospone por la regla de los 2 días (RN-08).
- **Los antivirus de correo abren los enlaces.** Por eso el clic de asistencia y la baja son `POST`, y un clic que
  llega antes de 2 minutos del envío no cuenta como interés (RN-12).
- **Importar un archivo en n8n agrega nodos en vez de reemplazarlos**, y «Execute step» guarda los cambios del nodo
  (comprobado el 22-dic-2026): no hace falta importar nada en esta campaña, pero si se toca `embudo-salidas`, se
  importa siempre sobre un flujo nuevo y vacío.
- **El plan gratis de Brevo manda 300 correos al día** y pone su logo en el pie. La cola pide 50 por pasada: alcanza.
- **El plan gratis de Supabase se pausa a los 7 días sin uso.** Ya lo cubre `supabase-despierto` (TBD-15).
