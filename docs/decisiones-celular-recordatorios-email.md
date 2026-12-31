# Celular, recordatorios y email marketing · decisiones del equipo

26-nov-2026. Equipo: estrategia de conversión, CRM y automatización, email marketing, cumplimiento (ley 21.719) y arquitectura de la fábrica. Pedido de Sergio: obtener el celular del lead en el momento justo, recordatorios de la cita por email con el n8n de la fábrica (sin pagar herramientas) y email marketing por lead con una herramienta gratis. El email marketing se pide en una **tanda independiente**.

Resumen:

| Tema | Decisión | Se pide en |
|---|---|---|
| Celular | Sale del paso 1 y se pide en una pantalla propia, después de calificar y antes del calendario | Issue de la app (ahora) |
| Recordatorios | 24 h antes y 1 h antes, por email. La app decide, n8n transporta, Brevo envía (desde el 29-nov-2026; antes, Gmail de Workspace) | Dos issues: app y n8n (ahora) |
| Email marketing | Brevo gratis + n8n. Cuatro secuencias por segmento, personalizadas por proceso. S1 son 7 correos ([email/secuencia-s1.md](email/secuencia-s1.md)) | Tanda independiente (issue aparte) |

---

## 1. El celular del lead

### Cómo está hoy

El paso 1 pide nombre, email, **WhatsApp obligatorio** y empresa, antes de que la persona vea ningún valor. Es el peor momento para pedir el teléfono: un campo más y además sensible, justo en el primer contacto.

### Decisión

1. **Paso 1 sin teléfono:** quedan nombre, email de trabajo y empresa, más las dos casillas. El lead queda guardado en HubSpot con su email aunque abandone después.
2. **Pantalla propia para el celular**, solo para quien **califica**, entre la última pregunta y el calendario. Quien queda descartado nunca lo entrega: es la minimización de datos que pide la ley 21.719.
3. **Obligatorio para ver los horarios.** A esa altura la persona ya respondió cinco pantallas y la razón es concreta (su reunión), así que la tasa de entrega es la más alta del embudo. Si en la medición semanal la llegada al calendario cae más de 10 puntos respecto de la semana anterior, se vuelve opcional (variante B).
4. **HubSpot:** el número viaja en la llamada del paso `agenda` a `phone`, con el mismo formato y la misma validación de hoy (+56 por defecto).

### Texto (literal, va a `src/content/landing.ts`)

| Elemento | Texto |
|---|---|
| Título | Último paso antes de elegir tu hora |
| Etiqueta | Tu celular (WhatsApp) |
| Ayuda | Solo lo usamos para avisarte si hay que mover la reunión o si no logras entrar a la videollamada. Nada de publicidad. |
| Botón | Ver horarios disponibles |
| Error | El de hoy: «Escribe un WhatsApp válido con código de país, por ejemplo +56 9 1234 5678.» |

La promesa «nada de publicidad» es literal: el celular **no** entra al email marketing ni a ninguna campaña.

---

## 2. Recordatorios de la cita

### Frecuencia

| Mensaje | Cuándo | Quién lo manda | Contenido |
|---|---|---|---|
| Confirmación | Al reservar | Calendly (gratis) + invitación de Google Calendar | Ya existe. No se duplica |
| **R1 · 24 h antes** | Entre 24 h y 3 h antes de la cita, solo si se reservó con 26 h o más de anticipación | n8n | Día y hora (Chile), enlace de Meet, «piensa en 1 o 2 tareas que te quitan tiempo», enlace para reprogramar |
| **R2 · 1 h antes** | Dentro de la última hora antes de la cita | n8n | Enlace de Meet en grande y enlace para reprogramar |

Por qué dos y no más: el recordatorio del día anterior permite reprogramar sin perder el cupo, y el de la hora previa es el que más baja las ausencias. Un tercero agrega poco y empieza a molestar. Quien reserva para el mismo día solo recibe el R2: la confirmación es reciente. Si la cita se cancela o se reprograma, los recordatorios siguen a la cita vigente.

### Cómo funciona (regla de la fábrica: «n8n nunca decide, solo transporta»)

1. **Calendly → app.** Calendly avisa cada reserva y cada cancelación con un webhook firmado a `POST /api/calendly`. La app verifica la firma y guarda en HubSpot el inicio, el estado, el enlace de Meet y el enlace para reprogramar. Según la FAQ de desarrolladores de Calendly, los webhooks están en todos los planes, incluido el gratis. Si al implementarlo no lo estuvieran, el plan B es que la landing mande las URI de la reserva (RF-08) y la app consulte la API de Calendly, que sí es gratis. En ese caso las reprogramaciones se detectan al momento de enviar.
2. **n8n pregunta, la app decide.** Un workflow de n8n corre cada 10 minutos y llama a `GET /api/recordatorios/pendientes`, firmado con HMAC. La app busca en HubSpot qué recordatorios tocan, según las ventanas de la tabla, y devuelve la lista.
3. **n8n envía.** Usa la API transaccional de Brevo, la misma del email marketing (§3): remitente «iapro», respuesta a contacto@iapro.cl. Decisión del 29-nov-2026: así hay una sola cuenta y una sola clave para todos los correos, en vez de sumar una contraseña de aplicación de Gmail. Después confirma a `POST /api/recordatorios/enviado`, también firmado. La app marca el recordatorio en HubSpot y así nunca se repite.
4. **Base legal:** son mensajes de servicio sobre una reunión que la persona pidió (interés legítimo, §3 de la política de privacidad). No requieren el consentimiento de marketing.

### Por qué así

- **Costo cero:** Calendly cobra los recordatorios (plan Standard) y HubSpot cobra los workflows. El plan gratis de Brevo permite 300 envíos al día, de sobra para recordatorios y la secuencia S1.
- **Robusto:** el estado vive en HubSpot. Si n8n se cae, la siguiente pasada recupera lo pendiente, y lo que ya pasó de ventana no se envía tarde.
- **Instancia de n8n:** n8n **propio de iapro** (decisión de Sergio, 26-nov-2026). Las instancias `n8n-pruebas` y `n8n-prd` que existen en Railway son de VProperty, un cliente con dominio propio, y no se mezclan. Va como un servicio «n8n» en el mismo proyecto «embudo-iapro» de Railway, uno por ambiente (dev = pruebas, production = prd), liviano: SQLite y un disco, sin base de datos aparte. Detalle: `infra/n8n/README.md`.

### Pasos que solo puede hacer Sergio (una vez)

- Crear la cuenta de dueño en cada n8n (production: hecha el 29-nov-2026) y la cuenta gratis de Brevo con su clave de API (la misma del email marketing).
- Crear el token de Calendly (Integraciones → API y webhooks) y pegarlo en Railway como `CALENDLY_TOKEN`.
- Pegar los secretos que la fábrica genere (`CALENDLY_WEBHOOK_SECRET` y `N8N_HMAC_SECRET`) donde diga el issue. Claude nunca los ve.

---

## 3. Email marketing (tanda independiente)

### Herramienta: Brevo, plan gratis

| Opción | Por qué sí o por qué no |
|---|---|
| **Brevo gratis** ✅ | 300 envíos al día, hasta 100.000 contactos, automatizaciones para hasta 2.000 contactos. Gestiona bajas, rebotes y cumplimiento. Servidores en la UE |
| MailerLite gratis | Desde junio de 2026 bajó a 250 suscriptores y 2.500 envíos al mes: queda chico |
| HubSpot gratis | Envía campañas, pero sin secuencias automáticas, que son pagadas |
| Solo n8n + Gmail | Sin gestión de bajas ni métricas, y arriesga la reputación del correo de iapro.cl. Sirve para recordatorios 1 a 1, no para campañas |

**Fábrica + Brevo:** la app decide quién entra y a qué segmento. n8n transporta el contacto y sus atributos a Brevo. Brevo envía las secuencias y gestiona las bajas.

> **Ajuste del 28-nov-2026 (al construir S1, Spec §2.6):** la app arma cada correo y n8n lo envía con la API transaccional de Brevo, con el mismo patrón de los recordatorios. Brevo avisa los eventos directo a la app y la baja la gestiona la app (`/email/baja`). Así los textos viven en el repo con sus pruebas y no hay automatizaciones armadas a mano en Brevo. Detalle en [email/secuencia-s1.md](email/secuencia-s1.md) §4.

**Requisito previo:** autenticar el dominio de envío (SPF y DKIM) en el DNS de iapro.cl. Conviene después de mover el DNS a Cloudflare (TBD-03).

### Quién entra

Solo quien marcó la casilla de marketing (`iapro_consentimiento_marketing = true`). Nunca entra el celular. Cada correo trae la baja en un clic.

### Segmentos y secuencias

| Segmento | Condición (la decide la app) | Secuencia | Sale cuando |
|---|---|---|---|
| S1 · Calificó y no agendó | `califica` y sin cita 2 h después | **7 correos en unas 3 semanas** (d0, d2, d4, d7, d10, d14, d21, en días hábiles). Textos, reglas y medición en [email/secuencia-s1.md](email/secuencia-s1.md) (28-nov-2026, reemplaza los 4 correos en 10 días) | Agenda, se da de baja o rebota; si termina, pasa a S3 |
| S2 · Agendó | Tiene cita | Sin correos antes de la cita (eso es de los recordatorios). Después: si asistió, resumen y próximos pasos; si no asistió, 2 correos para reagendar | Responde, o termina la secuencia |
| S3 · Todavía no es el momento | `no_es_momento`, o S1 terminado | Cada 15 días, un caso y una idea según su proceso. Cada 2 meses, invitación al diagnóstico | Agenda o se da de baja |
| S4 · No es para ti | `no_es_para_ti` | Solo el boletín general, sin venta directa | Se da de baja |

**Personalización:**
- Saludo con el nombre.
- Un bloque dinámico por proceso principal (6 variantes: atención, documentos, datos, ventas, contenido, otro), reutilizando los guiones de `docs/contenido/`.
- Tamaño de la empresa para elegir el caso más parecido.

**Frecuencia máxima:** un correo cada 2 días. Cada enlace lleva `utm_source=email&utm_medium=<segmento>&utm_content=<correo>`.

**Seguimiento:** se mide por el clic; la apertura se guarda solo como referencia. Los eventos de Brevo vuelven a HubSpot en 7 propiedades `iapro_email_*` más `iapro_interes`, con una vista de «Leads calientes». Detalle en [email/secuencia-s1.md](email/secuencia-s1.md) §4 y §5.

**Asistencia:** para separar S2, Sergio marca en HubSpot si la persona asistió (`iapro_asistio`). Es un clic por reunión. Automatizarlo queda para después.

### Pasos que solo puede hacer Sergio

- Crear la cuenta gratis de Brevo con contacto@iapro.cl.
- Pegar su clave de API donde diga el issue.
- Agregar los registros DNS de autenticación que entregue Brevo.

### Privacidad

Hay que agregar Brevo (Francia, UE) a la tabla de proveedores de la política de privacidad, con la finalidad «Envío de correos de marketing, solo con tu consentimiento».

---

## Fuentes de los datos de herramientas (consultadas el 26-nov-2026)

- Calendly, FAQ de desarrolladores: API y webhooks en todos los planes. https://developer.calendly.com/frequently-asked-questions
- Brevo, límites del plan gratis. https://help.brevo.com/hc/en-us/articles/208580669
- MailerLite, plan gratis. https://www.mailerlite.com/free-plan
