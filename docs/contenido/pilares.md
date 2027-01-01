# Pilares de contenido

Roadmap, Fase 0 (entregable 0.5) y Fase 3. Ordenan los 30 guiones de [guiones.md](guiones.md) y evitan improvisar cada día. Cada pilar tiene 10 guiones y el [calendario](calendario-mes-1.md) los alterna: un día cada uno.

**Para quién escribimos:** dueños y gerentes de pymes chilenas de servicios, de 2 a 200 personas, que pierden horas cada semana en tareas repetitivas (WhatsApp, cotizaciones, documentos, planillas, seguimiento de ventas) y quieren resolverlo en los próximos 3 meses. Rubros de la landing: inmobiliarias, estudios jurídicos y notarías, clínicas y consultas, distribuidoras, agencias y servicios.

**Qué vendemos en todos:** el Diagnóstico de automatización con IA. Gratis, 30 minutos, por videollamada. La persona se lleva los 3 procesos que más horas le quitan, qué automatización resuelve cada uno y por cuál conviene empezar. No es una demo de un software ni un curso.

## Resumen

| # | Pilar | Pregunta que responde | Guiones | Formato principal |
|---|---|---|---|---|
| 1 | Esto ya se automatiza | ¿Qué tarea de mi empresa podría hacer una IA? | `v01`–`v10` | Demo en pantalla de una tarea concreta |
| 2 | Antes y después | ¿Esto le ha funcionado a alguien como yo? | `v11`–`v20` | Caso real contado por rubro, lado a lado |
| 3 | Errores comunes | ¿Qué hago mal hoy o qué no debo hacer al automatizar? | `v21`–`v30` | Error, por qué pasa y cómo se corrige |

## Pilar 1. Esto ya se automatiza

**Objetivo:** que el dueño vea una tarea que hace todas las semanas resuelta en pantalla y piense «esto pasa en mi empresa». Es el pilar que más alcance busca: ganchos amplios, demos simples, un solo proceso por video.

**De qué se habla:** las tareas que la landing pregunta en «¿Qué te quita más horas hoy?», con el texto que la landing
usa hoy (`src/content/landing.ts`, pregunta `proceso`):

- Responder clientes por WhatsApp o correo.
- Cotizaciones, contratos o documentos.
- Ingresar datos y mantener planillas.
- Prospectar y hacer seguimiento de ventas.
- Crear contenido para redes.
- Otra cosa (quien no se reconoce en ninguna).

> Hasta el 31-dic-2026 esta lista decía «las cinco tareas» y ponía «Informes y resúmenes que hoy se arman a mano» en
> quinto lugar, que la landing no pregunta: esos casos quedaron dentro de «Ingresar datos y mantener planillas» (los
> guiones v05 y v10). Faltaban «Crear contenido para redes» y «Otra cosa», que la landing sí pregunta y para las que el
> banco del correo sí tiene entradas (diseño de la campaña §6.4).

**Cómo se ve:** la tarea hecha a mano durante 5 segundos y después la misma tarea resuelta, con datos ficticios.

**Qué no se publica:**

- Tutoriales paso a paso de una herramienta (eso atrae a quien quiere aprender IA para sí, que el formulario descarta).
- Nombres de herramientas o marcas como protagonista: el tema es la tarea, no el software.
- Demos de cosas que iapro no ha construido o no podría entregar.
- Promesas de reemplazar personas o de despedir a nadie.

## Pilar 2. Antes y después

**Objetivo:** dar confianza. Mostrar que esto ya se hizo en empresas parecidas y cómo cambió el proceso. Es el pilar que más acerca a agendar, porque responde «¿funciona en la vida real?».

**De qué se habla:** solo los cuatro casos reales de iapro, cada uno desde varios ángulos:

- Tasaciones inmobiliarias.
- Escrituras notariales.
- Recepcionista por WhatsApp.
- Prospección B2B.

Y cómo se pasa del diagnóstico a la primera automatización.

**Cómo se ve:** pantalla dividida o dos escenas seguidas: «Antes» (la tarea a mano) y «Después» (la tarea con la automatización). Rótulo del rubro, nunca del cliente.

**Qué no se publica:**

- Nombres, logos ni capturas de clientes, mientras no haya permiso por escrito.
- Cifras que no estén confirmadas por Sergio. Donde hace falta una, el guion dice `[DATO REAL: …]`; si no hay dato, la frase se borra.
- Testimonios inventados, citas atribuidas a un cliente o reseñas.
- Documentos reales de un cliente, aunque estén borrosos. Todo se recrea con datos ficticios.
- «Resultados garantizados» o comparaciones con la competencia.

## Pilar 3. Errores comunes

**Objetivo:** mostrar criterio. Que el dueño vea que iapro sabe qué no hacer y por qué conviene revisar antes de automatizar. Prepara la llamada: quien llega desde este pilar ya entiende que el diagnóstico ordena prioridades.

**De qué se habla:** errores frecuentes al operar o al intentar automatizar:

- Automatizar un proceso desordenado.
- Comprar una herramienta antes de saber qué problema resuelve.
- Un asistente que no deja hablar con una persona.
- Usar datos de clientes en una IA sin cuidado.
- Querer automatizarlo todo de una vez.
- No medir cuánto toma hoy la tarea.

**Cómo se ve:** texto grande con el error, una escena corta que lo muestra y la corrección en pantalla.

**Qué no se publica:**

- Burlas de clientes, de empleados o de otras empresas. El error es del proceso, no de la persona.
- Asesoría legal. Sobre la ley 21.719 se dice solo que existe y que hay que cuidar los datos, sin interpretar artículos ni hablar de multas.
- Miedo como gancho principal («tu empresa va a desaparecer si no usas IA»).
- Críticas a herramientas o proveedores con nombre.

## Reglas que valen para los tres pilares

- Un video, un mensaje, un proceso.
- Siempre termina con «Comenta DIAGNÓSTICO».
- Nunca se pide un dato personal en los comentarios (ley 21.719).
- Datos ficticios en todas las demos; nada de salud, ni siquiera inventado.
- Sin exclamaciones, sin jerga técnica, sin emojis o con uno como máximo en el caption.
- Si un video funciona, se hace una variante del mismo pilar con otro gancho; no se cambia de pilar para copiarlo.
