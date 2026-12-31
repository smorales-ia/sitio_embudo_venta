# Embudo «Escritura en un clic» · Prompts para v0

> **Para qué:** que v0 dibuje las pantallas nuevas de la oferta de forma que la fábrica las adapte y conecte sin
> rehacerlas. **Cómo se usan:** un proyecto de v0 por pantalla (5). En cada proyecto se pega **primero el prompt
> base** (§1) y **después el de la pantalla** (§2 a §6). Lo visual se ajusta a gusto; lo que dice «obligatorio» no se
> cambia. **Después:** se copia el código a `docs/embudo-escritura/v0/<pantalla>/` (plan, 02 §7).
> Pantallas: `landing` · `flujo` · `gracias` · `videos` · `correos`.
> Los textos son los literales de [01-diseno-construccion.md](01-diseno-construccion.md) §12: v0 no inventa ninguno.

---

## 1. Prompt base (pegarlo primero en cada proyecto)

```text
Vas a diseñar pantallas de un sitio de venta chileno de un software para estudios de abogados que escrituran mutuos
hipotecarios. El producto se llama «Escritura en un clic». Son pantallas públicas, sin sesión, pensadas primero para el
teléfono.

STACK OBLIGATORIO (no lo cambies):
- Next.js 16 con App Router y React 19. TypeScript estricto.
- Tailwind CSS v4 con variables CSS en app/globals.css. NO uses shadcn/ui, radix, ni ninguna librería de componentes:
  solo componentes propios pequeños en components/ui.tsx (Boton, Tarjeta, Seccion, Titulo, Texto, Enlace).
- Iconos: solo SVG inline simples o ninguno. Sin lucide ni otras librerías de iconos.
- Fuentes del sistema (sin Google Fonts): --font-sans: ui-sans-serif, system-ui, sans-serif.
- Sin librerías de animación. Sin fetch, sin localStorage, sin estado de servidor.

TEMA (obligatorio usar solo estas variables, nunca colores fijos en los componentes):
:root {
  --color-fondo: #ffffff; --color-texto: #0B2447; --color-texto-suave: #4B5A6E;
  --color-primario: #0B2447; --color-primario-texto: #ffffff;
  --color-acento: #E88C30; --color-acento-texto: #ffffff;
  --color-superficie: #F4F6F9; --color-borde: #D9DEE6;
  --color-ok: #1B7F4B; --color-error: #B42318;
  --radio: 0.75rem;
}
Tema claro único. Botón primario: fondo --color-primario; botón de acento (prueba gratis): fondo --color-acento;
botón secundario: borde --color-borde sobre fondo --color-fondo.

ESTRUCTURA OBLIGATORIA DE ARCHIVOS:
- content/escritura.ts: TODOS los textos de la pantalla como constantes exportadas (objetos `as const`), con los
  nombres de clave que te doy en el prompt de la pantalla. Ningún texto escrito dentro de un componente.
- components/escritura/*.tsx: componentes de presentación que reciben los textos y las acciones por props.
  Cada acción es una prop (por ejemplo onAgendar) o un href. Nunca un texto propio.
- app/page.tsx (y las rutas que diga el prompt) usan content/escritura.ts y muestran la pantalla con datos de
  ejemplo ficticios.
- components/ui.tsx: las piezas básicas (Boton con variantes primario/acento/secundario, Tarjeta, Seccion con
  título, Titulo, Texto). Nada más.

TEXTOS OBLIGATORIOS:
- Usa EXACTAMENTE los textos que te doy, sin cambiar una palabra, sin agregar signos de exclamación ni emojis.
- Español de Chile, tuteo. Nunca nombres de modelos ni de proveedores de inteligencia artificial. Nunca «IA que
  redacta». Nunca testimonios, logos, cifras ni enlaces inventados: si falta un dato, deja el componente oculto con un
  comentario «// se muestra cuando exista el dato».

CALIDAD OBLIGATORIA:
- Móvil a 375 px sin desborde horizontal; el primer botón de acción visible sin desplazarse.
- Foco visible en todo lo interactivo; contraste AA; un solo <h1> por página; etiquetas en todos los campos.
- Carga rápida: sin imágenes pesadas (usa bloques de color como marcador donde iría una captura del producto).
- Nada fijo en pantalla (sin barras flotantes ni banners pegajosos).
```

---

## 2. Pantalla `landing` · `/escritura`

```text
Dibuja la landing de venta /escritura (app/page.tsx). Secciones en este orden, cada una un componente en
components/escritura/:

1. Encabezado simple del sitio (marca «iapro», menú con «Inicio», «Documentos», «Escritura en un clic») y
   HeroEscritura: h1 = titulo, p = subtitulo, dos botones lado a lado (en móvil apilados): BotonDemo (primario,
   href="/escritura/empezar") y BotonPrueba (acento, href="https://juridico.iapro.cl/crear-cuenta") con notaPrueba
   debajo en texto pequeño. A la derecha (en escritorio) un bloque de color como marcador de la captura del producto.
2. Entregables: entregablesTitulo y tres tarjetas (titulo, texto, tiempo). El «tiempo» destacado con --color-ok.
3. ComoFunciona: comoFuncionaTitulo y tres pasos numerados (titulo, texto).
4. ParaQuien: dos columnas (paraQuienTitulo con su lista; paraQuienNoTitulo con su lista), en móvil apiladas.
5. Resguardos: resguardosTitulo y lista de 4 ítems con un tic simple.
6. Precios: preciosTitulo (grande), preciosTexto y preciosBoton (secundario, href="https://juridico.iapro.cl/precios").
7. PruebaSocial: componente presente pero OCULTO (comentario «se muestra cuando exista el dato validado»).
8. Faq: faqTitulo y 5 preguntas plegables (details/summary nativo, sin librería), pregunta y respuesta.
9. Cierre: cierreTitulo, cierreTexto y los dos botones otra vez.
10. Pie: enlaces «Política de privacidad» (/legal/privacidad), «Cookies» (/legal/cookies), «contacto@iapro.cl».

Claves y textos EXACTOS para content/escritura.ts (objeto landing):
metaTitulo: «Escritura en un clic · el software del estudio escriturador»
metaDescripcion: «De 15 a 20 minutos a menos de 5 por escritura, con tu propia matriz y tu firma. Demo de 30 minutos o prueba gratis 14 días sin tarjeta.»
titulo: «Tu escritura, con tu matriz, en menos de 5 minutos»
subtitulo: «El sistema lee la ODE, la hoja resumen y la resolución; tú revisas campo a campo y apruebas. La escritura sale en Word con la plantilla de tu estudio. Nada sale sin tu firma.»
botonDemo: «Agendar una demo de 30 minutos» · botonPrueba: «Probar gratis 14 días» · notaPrueba: «Sin tarjeta. Sin instalar nada.»
entregablesTitulo: «Tres entregables, el mismo día»
entregables[0]: titulo «Escritura» · texto «Crea la operación, sube la ODE, la hoja resumen y la resolución del subsidio. El sistema lee los datos y tú los confirmas uno a uno con el documento al lado.» · tiempo «Hoy: 15 a 20 minutos. Con el sistema: menos de 5.»
entregables[1]: titulo «Visto bueno de notaría» · texto «Coteja el borrador que manda la notaría contra los datos que aprobaste y marca cada diferencia.» · tiempo «Hoy: 10 minutos. Con el sistema: menos de 5.»
entregables[2]: titulo «Informe final» · texto «Al aprobar la escritura queda armado el informe; con el certificado del Conservador se leen fojas, número y año, y tú los confirmas.» · tiempo «Hoy: 10 a 15 minutos. Con el sistema: el mismo día en que llega el certificado.»
comoFuncionaTitulo: «Cómo funciona»
pasos[0]: «Crea la operación y sube los documentos» · «Mutuaria, proyecto y los archivos que ya tienes en la carpeta del comprador.»
pasos[1]: «Revisa campo a campo» · «Cada dato muestra de dónde salió. Lo que no está en los documentos queda en blanco, nunca inventado.»
pasos[2]: «Descarga tu escritura en Word» · «Con tu matriz, tus párrafos y tu formato. Queda guardada por comprador.»
paraQuienTitulo: «Para quién es» · paraQuien: [«Estudios que escrituran mutuos hipotecarios para mutuarias y bancos», «Abogados titulares que quieren recuperar horas sin soltar el control de una cláusula», «Procuradores que hoy tipean lo que ya está en la ODE»]
paraQuienNoTitulo: «Para quién no es» · paraQuienNo: [«Estudios que no hacen escrituras con mutuo hipotecario», «Quien busca una IA que redacte por él: aquí la plantilla es tuya y la firma también»]
resguardosTitulo: «Tu matriz, tu firma, tus datos» · resguardos: [«La plantilla es la de tu estudio: se sube en Word y se valida», «Ningún documento sale sin tu aprobación; cada aprobación queda en la bitácora», «Tus datos son tuyos: se exportan completos cuando quieras y nada se usa para entrenar modelos», «Preparado para la Ley 21.719»]
preciosTitulo: «Planes desde $49.900 + IVA al mes» · preciosTexto: «Se elige por operaciones al mes y se puede cambiar. Prueba gratis 14 días, sin tarjeta.» · preciosBoton: «Ver planes y precios»
faqTitulo: «Preguntas frecuentes»
faq[0]: «¿La IA se puede equivocar?» → «La IA no redacta: lee los documentos y propone cada dato con su cita. Tú confirmas uno a uno, y los campos de criterio (estado civil, deslindes, superficies, resolución del subsidio) siempre exigen tu confirmación. Lo que no está en los documentos queda en blanco.»
faq[1]: «Mis escrituras cambian cada tres meses» → «Los párrafos, las mutuarias y los proyectos los edita tu propio estudio. Un cambio de ley o de criterio de un Conservador se aplica en minutos y rige para las operaciones siguientes.»
faq[2]: «¿Qué pasa con los datos de mis clientes?» → «Son del estudio. Se exportan completos cuando quieras, con retención configurable, baja y bitácora. Nada se usa para entrenar modelos.»
faq[3]: «Ya tengo mis formatos en Word» → «Exactamente. Tu matriz se sube en Word, el sistema la valida y la escritura sale en Word, en tu carpeta por comprador, como siempre.»
faq[4]: «¿Cuánto cuesta por escritura?» → «Según el plan, entre $3.500 y $4.300 por operación: menos del 5 % del honorario mínimo y menos que media hora de abogado. La prueba es gratis y sin tarjeta.»
cierreTitulo: «Mira tu propia operación en la demo» · cierreTexto: «Trae una operación tuya y tu matriz: en 30 minutos ves la escritura salir con tu formato.»
```

---

## 3. Pantalla `flujo` · `/escritura/empezar`

```text
Dibuja el flujo por pasos /escritura/empezar como una sola página cliente (app/page.tsx con "use client") que muestra
un paso a la vez con una barra de progreso «Paso n de 7» y un botón «Atrás» desde el paso 2. Pasos:
1 Contacto · 2 Rol · 3 Operaciones · 4 Mutuarias · 5 Plazo · 6 Celular · 7 Agenda. Además dos pantallas de descarte
(no forman parte de la barra). El estado vive en useState; al cambiar de paso, la vista sube al inicio y el foco va al
título del paso. No hay fetch: al terminar cada paso solo se avanza.

Componentes en components/escritura/: Encabezado (titulo, texto), BarraProgreso, PasoContacto, PasoPregunta
(genérico: titulo + opciones como botones grandes de ancho completo, una columna), PasoCelular, PasoAgenda,
Descarte. Cada uno recibe sus textos por props desde content/escritura.ts.

Textos EXACTOS (objeto flujo):
encabezado.titulo: «Agenda tu demo de Escritura en un clic»
encabezado.texto: «Son 30 minutos por videollamada, con tu propia matriz si quieres. Antes, tres datos y cuatro preguntas para preparar la demo a tu medida.»
contacto: campos «Tu nombre», «Tu email de trabajo», «Estudio o empresa»; casilla obligatoria «Acepto la política de privacidad» (con enlace /legal/privacidad); casilla opcional sin marcar «Quiero recibir ideas y casos por correo»; botón «Continuar».
preguntas.rol.titulo: «¿Cuál es tu rol en el estudio?» · opciones: «Abogado/a titular o socio/a» (titular), «Abogado/a del estudio» (abogado), «Procurador/a o asistente» (procurador), «Estudiante u otro» (otro)
preguntas.operaciones.titulo: «¿Cuántas escrituras hacen al mes?» · opciones: «1 a 5» (1-5), «6 a 15» (6-15), «16 a 40» (16-40), «Más de 40» (41+), «Ninguna todavía» (ninguna)
preguntas.mutuarias.titulo: «¿Trabajan con mutuarias o bancos?» · opciones: «Sí, escrituramos para mutuarias o bancos» (si), «A veces» (a_veces), «No hago escrituras con mutuo hipotecario» (no)
preguntas.plazo.titulo: «¿Cuándo te gustaría empezar?» · opciones: «Este mes» (este_mes), «En 1 a 3 meses» (1-3_meses), «Solo estoy mirando» (explorando)
navegacion.atras: «Atrás»
celular.titulo: «Último paso antes de elegir tu hora» · etiqueta: «Tu celular (WhatsApp)» · ayuda: «Solo lo usamos para avisarte si hay que mover la reunión o si no logras entrar a la videollamada. Nada de publicidad.» · boton: «Ver horarios disponibles» · placeholder: «+56 9 1234 5678»
agenda.titulo: «Elige la hora de tu demo» · agenda.texto: «Son 30 minutos por videollamada. Te llega la invitación a tu correo apenas reserves.» · en lugar del calendario, un bloque de color de 600 px de alto con el texto «Aquí va el calendario».
descarte.noEsParaTi: titulo «Esto es para estudios que escrituran mutuos hipotecarios» · texto «Escritura en un clic lee la ODE, la hoja resumen y la resolución de una operación con mutuo. Si tu trabajo es otro, igual puedes ver cómo funciona.» · boton «Ver cómo funciona» (href /escritura/videos)
descarte.noEsMomento: titulo «Cuando tengas la primera operación, aquí estamos» · texto «La demo rinde más con una operación tuya sobre la mesa. Mientras tanto puedes probar el sistema gratis 14 días con la operación de ejemplo.» · boton «Probar gratis 14 días» (href https://juridico.iapro.cl/crear-cuenta)

Regla de descarte para la demo (solo para que la demostración navegue): rol «otro» → noEsParaTi; mutuarias «no» →
noEsParaTi; operaciones «ninguna» o plazo «explorando» → noEsMomento; lo demás sigue al celular.
```

---

## 4. Pantalla `gracias` · `/escritura/gracias`

```text
Dibuja /escritura/gracias (app/page.tsx): h1 = titulo; tres pasos numerados (texto); una tarjeta de video con un
bloque de color 16:9 y un botón redondo de «reproducir» (sin cargar nada: es un marcador de la fachada de YouTube);
al final el botón de acento con el texto boton (href https://juridico.iapro.cl/crear-cuenta). Pie igual al de la landing.

Textos EXACTOS (objeto gracias):
titulo: «Listo, tu demo está agendada»
pasos: [«Revisa tu correo: ahí está la invitación con el enlace de la videollamada.», «Ten a mano una operación tuya: la ODE, la hoja resumen y la resolución. Si quieres, también tu matriz en Word.», «Mientras tanto, mira cómo funciona en 3 minutos.»]
videoTitulo: «Cómo funciona Escritura en un clic» · videoDuracion: «3 minutos»
boton: «Probar gratis 14 días mientras esperas»
```

---

## 5. Pantalla `videos` · `/escritura/videos`

```text
Dibuja /escritura/videos (app/page.tsx), pensada como página de llegada de anuncios: encabezado mínimo (solo la marca
«iapro»), h1 = titulo, p = texto, dos tarjetas de video apiladas (en escritorio, lado a lado): cada una con un bloque
16:9 de color y botón de reproducir (marcador de la fachada de YouTube; al apretar, cambia a un bloque gris con el
texto «Aquí se carga el video»), debajo titulo, queVes y duracion. Al final los dos botones (primario «Agendar una demo
de 30 minutos» href /escritura/empezar; acento «Probar gratis 14 días» href https://juridico.iapro.cl/crear-cuenta) y
el pie de la landing.

Textos EXACTOS (objeto videos):
titulo: «Mira Escritura en un clic funcionando»
texto: «Dos videos con la pantalla real del sistema. Sin registro.»
videos[0]: titulo «Cómo funciona Escritura en un clic» · queVes «Crear la operación, subir los documentos, revisar campo a campo y descargar la escritura en Word con tu matriz. Al final, el visto bueno de notaría y el informe final.» · duracion «3 minutos»
videos[1]: titulo «Cómo hacer una escritura, de principio a fin» · queVes «Una operación completa con la ODE, la hoja resumen y la resolución del subsidio, incluida la carga de tu matriz en Word y el cambio de un párrafo del mantenedor.» · duracion «7 minutos»
```

---

## 6. Pantalla `correos` · plantillas HTML

```text
Dibuja plantillas de correo HTML (tablas, estilos inline, 600 px de ancho, texto plano al lado) en
components/correos/*.tsx, con una página de demostración app/page.tsx que las muestre todas. Sin imágenes externas
salvo un bloque de color como marcador del video. Remitente «iapro». Cada plantilla recibe nombre y enlaces por props.

1. AvisoDemoProspecto: asunto «Tu demo de Escritura en un clic quedó agendada» · cuerpo: «Hola {nombre}. Nos vemos el {fecha} a las {hora} (hora de Chile). Para que la demo sea con tu caso, ten a mano una operación: la ODE, la hoja resumen y la resolución del subsidio. Si quieres ver tu propia matriz funcionando, tenla en Word.» · botón «Entrar a la videollamada» ({enlace}) · línea «Si necesitas mover la hora: {reprogramar}».
2. AvisoDemoDueno: asunto «Demo agendada · {estudio} · {fecha} {hora}» · tabla con: Nombre, Estudio, Email, Celular, Rol, Operaciones al mes, Mutuarias, Plazo, Origen, Videollamada, Contacto en el CRM.
3. SecuenciaE1: asunto «Así sale una escritura en menos de 5 minutos» · saludo «Hola {nombre}.» · párrafo: «Según lo que nos contaste, hacen {operaciones} escrituras al mes. Hoy cada una toma de 15 a 20 minutos de tipeo. Con el sistema, menos de 5: la ODE, la hoja resumen y la resolución se leen solas y tú confirmas cada dato con el documento al lado.» · marcador del video · botón «Agendar una demo».
4. SecuenciaE3: asunto «Pruébalo con tu propia operación, gratis» · párrafo: «Puedes crear tu cuenta y hacer una escritura real con tu matriz, gratis por 14 días y sin tarjeta. Si prefieres que te acompañemos, la demo sigue disponible.» · botón de acento «Crear mi cuenta gratis» · enlace secundario «Agendar una demo».
Pie legal en todas: «Recibes este correo porque dejaste tus datos en iapro.cl y aceptaste recibir ideas y casos. Dejar de recibirlos · Política de privacidad · iapro · Santiago, Chile».
```

---

## 7. Lo que NO se le pide a v0

Nada que tenga lógica real: validación con zod, llamadas a `/api/lead`, Calendly, Pixel, cookies, tokens. Todo eso ya
existe en el repo y lo conecta la fábrica en la tanda B. v0 entrega solo presentación con los textos literales.

## 8. Cómo saber que v0 lo hizo bien (revisar antes de traer el código)

- [ ] Ningún texto distinto de los de este archivo; ningún signo de exclamación; ningún emoji.
- [ ] `content/escritura.ts` existe y los componentes no tienen texto propio.
- [ ] Sin shadcn, radix, lucide ni otra librería de UI; sin Google Fonts.
- [ ] Solo las variables CSS del tema; ningún color fijo en los componentes.
- [ ] A 375 px no hay desborde horizontal y el primer botón se ve sin desplazarse.
- [ ] Un solo `<h1>` por página; foco visible; `details/summary` nativo en las FAQ.
- [ ] Ningún testimonio, logo, cifra ni enlace inventado; `PruebaSocial` oculta.
