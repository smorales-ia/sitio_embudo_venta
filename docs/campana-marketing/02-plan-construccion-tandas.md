# Campaña de email marketing · Plan de construcción por tandas

> **Qué es:** el orden exacto para que la fábrica construya, sola y en la nube, lo que diseña
> [01-diseno-construccion.md](01-diseno-construccion.md), con el mínimo de tandas y lo mínimo de Sergio.
> **Requisitos:** Spec §2.7 (RF-61 a RF-66, RN-24 a RN-27); registro de lo insertado en
> [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md).
> **Sesiones y última tanda:** [04-sesiones-y-ultima-tanda.md](04-sesiones-y-ultima-tanda.md).

---

## 1. El plan en una mirada

```
 Paso 0  (este PR: Spec §2.7 + mapa + esta carpeta; 1 merge de Sergio)
    │
    ▼
 Tanda A · Un solo motor: S1 a Supabase y el segmento              ── la fábrica, sola · BASE
    ▼
 Tanda B · S2: la asistencia en un clic y los correos de la cita   ── la fábrica, sola
    ▼
 Tanda C · S3, S4 y el boletín mensual                             ── la fábrica, sola
    ▼
 Última tanda (en el PC de Sergio): migración, despublicar el motor viejo,
                                    confirmar los casos y prueba de punta a punta
```

**Son 3 tandas, y no menos, por tres razones:**

1. **A es la base de todo.** Mientras S1 viva en las 9 propiedades de HubSpot y los segmentos nuevos en Supabase, la
   regla de frecuencia (RN-25) no se puede calcular. B y C escriben sobre las columnas y el motor que deja A.
2. **A, B y C tocan los mismos archivos** (`src/lib/correos/`, `salidas.ts`, `src/content/`): la fábrica reserva los
   archivos de la tanda en curso, así que no pueden correr a la vez. Juntarlas daría unos 14 bloques, y si se bloquea
   el primero se detiene todo.
3. **A toca una secuencia que está en producción.** Conviene que cierre sola, con su PR revisable y su prueba de que
   nadie perdió su lugar en la secuencia, antes de agregarle segmentos nuevos.

Cada tanda sigue la skill `fabrica` §Tanda: fase «solo specs» → **pausa** (`revision-responsable`) → bloques (3 a 4
por sesión, con relevo del Reanudador) → integración → riesgo y auditor ciego → un PR borrador a `dev`. **Riesgo alto
siempre** (correo saliente, privacidad y una secuencia viva no los verifica el gate): ninguna entra sola, las mezcla
Sergio.

---

## 2. Lo que hace Sergio, y nada más

| Cuándo | Qué | Cuánto |
|---|---|---|
| Hoy | Mezclar el PR del paso 0 (este) | 1 clic |
| Al empezar cada tanda | Crear el issue (copiar y pegar de §5) y ponerle la etiqueta `fabrica` | 2 minutos |
| Apenas pone la etiqueta | Contestar en el issue, en el bloque `## Respuestas`, las preguntas que traiga la tanda | 10 minutos, **con plazo** (ver abajo) |
| Cuando la fábrica deje el PR borrador con `revision-responsable` | Leer las specs y quitar la etiqueta | 10 minutos |
| Al cerrar cada tanda | Mezclar el PR (riesgo alto) | 1 clic |
| Última tanda | Pegar lo que la sesión le marque en rojo y confirmar los casos | 20 minutos |
| Después, para siempre | Un clic en el correo después de cada reunión | 5 segundos |

**Nada de cuentas, claves ni DNS.** Brevo, el dominio `correo.iapro.cl`, `BREVO_API_KEY`, `BREVO_WEBHOOK_TOKEN` y el
workflow `embudo-salidas` ya están en producción desde diciembre (01 §0, D8).

**Las respuestas tienen plazo.** La fábrica lee el bloque `## Respuestas` solo al escribir la spec de cada bloque, y
una tanda cierra todos sus bloques en menos de una hora. Una respuesta publicada después no se aplica: hay que
arreglarlo en un PR aparte. Por eso el diseño ya responde todas las decisiones de producto y lo esperable es **cero
preguntas**.

---

## 3. Paso 0 · Dejar lista la entrada (este PR)

- Spec: §2.7 nueva con RF-61 a RF-66 y RN-24 a RN-27; fila «Agregado a 0.4.0» en la portada; `/cita/asistencia` en
  §1.1; nota de §2.1.1 (la propiedad libre sigue libre); aviso en §2.6 de que S1 se muda; TBD-11, TBD-16 y TBD-20
  cerrados en §5. Mapa regenerado (`pnpm spec:mapa`) en el mismo commit.
- Esta carpeta `docs/campana-marketing/` completa, con el pedido de origen en `docs/_pedidos/`.
- Fila nueva en `docs/brain/INDICE.md`.
- Verificación local: `pnpm spec:check` y `pnpm brain:check` (el gate completo corre en la nube).

---

## 4. Las tres tandas

### Tanda A · Un solo motor: S1 a Supabase y el segmento

- **Requisitos:** RF-61, RF-62, RN-24, RN-25.
- **Qué deja:** la migración `20261230120000_campana_segmentos.sql` (`asistio`, `asistio_en`, `asistio_aviso_en`,
  `correo_pausado_en`, `boletin_ultimo_envio` y la copia del estado de las 9 propiedades a `leads.correo_*`);
  `src/lib/correos/secuencia-diagnostico.ts` con S1 sobre el modelo de RF-53; `src/lib/correos/segmentos.ts` con las
  transiciones de RN-24; la regla de frecuencia de RN-25 sumando las dos ofertas; la salida `crm` que mantiene las 9
  propiedades como copia; `POST /api/email/pendientes` y `POST /api/email/enviado` retiradas con sus pruebas.
- **Bloques estimados:** 5 (migración y copia del estado · motor de S1 en Supabase · segmentos y transiciones ·
  frecuencia y copia al CRM · integración). Dos sesiones con relevo.
- **Lo que no se rompe:** nadie pierde su paso en S1 y los recordatorios de la cita (§2.4) siguen saliendo igual. El
  workflow `embudo-email-envios` se despublica en la última tanda, no aquí: hasta entonces convive sin mandar nada,
  porque las rutas que llamaba ya no existen y responde 404 sin enviar.
- **Lo que hace Sergio:** nada.

### Tanda B · S2: la asistencia en un clic y los correos de la cita

- **Requisitos:** RF-63, RF-64, RN-26.
- **Qué deja:** el aviso al dueño con los dos botones firmados; `POST /api/cita/asistencia` idempotente y su pantalla
  `/cita/asistencia` con los textos de 01 §6.8; la rama de S2 con `s2-e1`, `s2-e2` y `s2-e3`; el silencio de S2 entre
  la reserva y el fin de la cita; el paso a S3 a los 15 días sin respuesta de asistencia.
- **Bloques estimados:** 5 (textos de `email-campana.ts` · aviso y token de asistencia · ruta y pantalla · rama de S2 y
  sus tres correos · integración). Dos sesiones.
- **Lo que hace Sergio:** nada.

### Tanda C · S3, S4 y el boletín mensual

- **Requisitos:** RF-65, RF-66, RN-27 y **RF-97** (la medición de S2, S3 y S4 en el webhook de Brevo: Sergio lo
  decidió el 31-dic-2026, cuando el bloque 3 de la tanda B lo detectó y su alcance no lo dejaba arreglar).
- **Qué deja:** S3 cada 15 días con su rotación de casos por proceso, la invitación bimestral y la pausa a los 90 días
  sin clic; S4 y el boletín mensual del pie del sitio con su alta por `POST /api/lead` sin preguntas ni teléfono; la
  baja definitiva de RN-27.
- **Bloques estimados:** 6 (textos y rotación de casos · S3 y la pausa · S4 y el boletín · alta desde el pie del sitio ·
  la medición de S2, S3 y S4 en el webhook · integración). Dos sesiones.
- **Lo que hace Sergio:** nada hasta la última tanda, donde confirma los casos.

### Tanda D · el aviso cuando la copia de S1 se rinde (decidida el 30-dic-2026)

- **Requisitos:** RF-96.
- **Por qué existe:** la decidió Sergio al cerrar la tanda A, cuando el auditor dejó por escrito que si la salida
  `importar_estado_s1` queda `fallida` tras sus 5 intentos, S1 se calla para todo el mundo y lo único que queda es una
  línea en los logs. Se pensó para la tanda B, pero la B ya estaba etiquetada y corriendo cuando el requisito se
  escribió, así que va en su propia tanda corta.
- **Qué deja:** un correo a `EMAIL_AVISOS_DUENO`, una sola vez por salida, con el motivo y cómo reintentar.
- **Bloques estimados:** 1. Es el trabajo más chico de la campaña: la cañería de avisos ya existe (`src/lib/avisos.ts`,
  RF-63) y la salida ya tiene su estado `fallida`.
- **Cuándo se etiqueta:** cuando cierre la B o la C; nunca dos tandas a la vez.
- **Lo que hace Sergio:** nada. `EMAIL_AVISOS_DUENO` ya está puesta en Railway.

**Duración estimada de cada tanda:** de medio día a dos días, según bloqueos, relevos (el Reanudador pasa cada hora) y
el cupo de la cuenta.

---

## 5. Issues listos para pegar

Crear cada issue en `smorales-ia/sitio_embudo_venta` → «New issue», pegar título y cuerpo tal cual y, **al final**,
poner la etiqueta `fabrica` (ponerla dispara la rutina). Un solo issue de tanda a la vez.

> **Antes de pegar, revisa el código, no este documento.** Si algo de la tanda ya se construyó por otra vía, sácalo del
> cuerpo y di dentro del issue qué **no** se vuelve a construir: si no, la fábrica lo rehace desde cero. Pasó con la
> tanda D de `escritura` el 22-dic-2026.

### Issue de la tanda A

> **Ya creado (30-dic-2026):** issue #151, con este mismo cuerpo y **sin** la etiqueta `fabrica`. La pone Sergio
> después de mezclar el PR del paso 0: ponerla dispara la rutina de la fábrica.

**Título:**
```
Tanda: campaña de correo A · un solo motor (S1 a Supabase y el segmento)
```
**Cuerpo:**
```markdown
Requisitos: RF-61, RF-62, RN-24, RN-25
Orden sugerido (opcional): 1 migración y copia del estado de las 9 propiedades a leads.correo_* (base) · 2 motor de S1 sobre el modelo de RF-53 · 3 segmentos y transiciones de RN-24 · 4 frecuencia de RN-25 y la salida crm que mantiene la copia · integración
Notas (opcional): Diseño completo en docs/campana-marketing/01-diseno-construccion.md (§1 a §4 y §10): resuelve todas las decisiones de producto, úsalo como supuesto antes de preguntar. S1 (Spec §2.6) está EN PRODUCCIÓN con 7 correos aprobados: no se cambia ni un texto ni un tiempo, solo se muda dónde vive su estado. Nadie puede perder su paso en la secuencia: la migración copia iapro_email_paso, iapro_email_estado, iapro_email_ultimo_envio, iapro_email_ultimo_clic, iapro_email_clics, iapro_email_agendo_desde e iapro_interes a leads.correo_* por email antes de que el motor nuevo decida. Se reutiliza el motor de RF-53 (src/lib/correos/secuencia-escritura.ts): si hace falta, se extrae lo común a src/lib/correos/motor.ts y las dos secuencias lo usan; no se duplica la lógica. No se crea ninguna ruta nueva ni ningún workflow de n8n: los envíos salen por la cola de RF-44 y el destino «correo» ya existe. No se crea ninguna propiedad en HubSpot (el plan gratis va en 9 de 10): las 9 iapro_email_* quedan como copia que escribe la cola y que ninguna decisión lee. RF-34 y RF-35 (POST /api/email/pendientes y /enviado) se retiran con sus pruebas; RF-36, RF-37 y RF-38 siguen valiendo igual. Los recordatorios de la cita (§2.4) no se tocan y no cuentan para RN-25. Todo con fetch y reloj simulados; la migración se aplica en producción recién en la última tanda.

## Respuestas
```

### Issue de la tanda B

> **Ya creado (30-dic-2026):** issue #152, **sin** la etiqueta `fabrica`. Se la pone Sergio cuando la tanda A esté
> mezclada en `dev`: nunca dos issues de tanda con la etiqueta a la vez.

**Título:**
```
Tanda: campaña de correo B · S2, asistencia en un clic y correos de la cita
```
**Cuerpo:**
```markdown
Requisitos: RF-63, RF-64, RN-26
Orden sugerido (opcional): 1 textos de src/content/email-campana.ts con su prueba «tal cual» (base) · 2 aviso al dueño y token de asistencia · 3 POST /api/cita/asistencia y la pantalla /cita/asistencia · 4 rama de S2 con s2-e1, s2-e2 y s2-e3 · integración
Notas (opcional): Diseño en docs/campana-marketing/01-diseno-construccion.md (§3, §5, §6.1 a §6.3, §6.7 y §6.8); los textos van literales desde ahí, como escritura.ts. Empieza cuando la tanda A esté mezclada en dev. El token de asistencia usa RN-13 con un propósito propio: un token de baja o de agenda no sirve para marcar asistencia, y al revés tampoco. La marca es idempotente y solo escribe con POST: un GET nunca marca nada, porque los antivirus de correo abren los enlaces. El aviso al dueño va a EMAIL_AVISOS_DUENO por la cola (destino correo), sale una sola vez por cita (asistio_aviso_en) y no lleva enlace de baja: no es marketing. S2 no manda NADA entre la reserva y el fin de la cita (RN-26): esa ventana es de los recordatorios de §2.4. Sin respuesta de asistencia no sale ningún correo, y a los 15 días el lead pasa a S3 igual. Todo con fetch y reloj simulados.

## Respuestas
```

### Issue de la tanda C

> **Ya creado (30-dic-2026):** issue #153, **sin** la etiqueta `fabrica`. Se la pone Sergio cuando la tanda B esté
> mezclada en `dev`.

**Título:**
```
Tanda: campaña de correo C · S3, S4 y el boletín mensual
```
**Cuerpo:**
```markdown
Requisitos: RF-65, RF-66, RN-27
Orden sugerido (opcional): 1 textos y rotación de casos por proceso (base) · 2 S3 cada 15 días, invitación bimestral y pausa a los 90 días · 3 S4 y el boletín mensual · 4 alta del boletín desde el pie del sitio · integración
Notas (opcional): Diseño en docs/campana-marketing/01-diseno-construccion.md (§3, §6.4 a §6.6, §7 y §8). Empieza cuando la tanda B esté mezclada en dev. S3 no es una lista de correos distintos: es una plantilla que rota los casos e ideas de docs/contenido/guiones.md según iapro_proceso_principal, sin repetir, y vuelve a empezar al terminar. Un caso solo se envía con confirmado: true; mientras tanto va el bloque genérico, igual que en el correo 2 de S1. Los correos quincenales de S3 NO llevan botón de agenda: el cierre va solo en s3-invita, cada 2 meses. El boletín de S4 es el mismo del pie del sitio y cierra TBD-16: nunca lleva oferta ni botón de agenda. El alta desde el pie usa POST /api/lead con calificacion = no_es_para_ti y correo_secuencia = s4, pide solo el email y la casilla de marketing, y no pide teléfono ni preguntas; sin la casilla no se guarda nada (RN-05 y RN-27). La baja manda: con correo_estado = baja nadie vuelve a entrar a ningún segmento aunque llene el formulario de nuevo. No se agrega ningún proveedor a content/legal/privacidad.md: Brevo ya está (TBD-12). Todo con fetch y reloj simulados.

## Respuestas
```

---

## 6. Al cerrar cada tanda: qué revisa Sergio

| Tanda | Antes de mezclar, comprueba en el PR | Después de mezclar |
|---|---|---|
| **A** | Que la prueba de la migración muestre que el estado de S1 se copia por email y que nadie queda en el paso 0; que `grep` de `iapro_email_` solo aparezca en el adaptador del CRM; que las pruebas de los recordatorios (§2.4) sigan en verde | Nada todavía: la migración se aplica en la última tanda |
| **B** | Que la asistencia no se pueda marcar con un `GET`; que dos clics dejen una sola marca; que no salga ningún correo de S2 antes del fin de la cita | Nada |
| **C** | Que los correos quincenales no lleven botón de agenda; que el boletín no lleve oferta; que un caso sin confirmar salga con el bloque genérico | Pasar a la última tanda |

---

## 7. Cierre: qué queda andando

Con las tres tandas mezcladas y la última tanda hecha, el embudo del Diagnóstico queda con:

- Un solo cerebro (Supabase) para los cinco caminos de correo: S1, S2, S3, S4 y la secuencia SE de `escritura`.
- Un solo workflow de n8n que transporta todo (`embudo-salidas`) y un solo webhook de eventos.
- Nueve propiedades de HubSpot que Sergio puede mirar, y ninguna que el embudo necesite para decidir.
- Una propiedad personalizada libre en el plan gratis, por si algún día hace falta.
- Un clic de Sergio por reunión, y nada más.
