# Publicaciones de la oferta «Escritura en un clic» · guiones y tabla

> Fuente de la tabla `publicaciones` de Supabase (RF-57, RF-58). Los guiones completos están en
> [01-diseno-construccion.md](01-diseno-construccion.md) §12.9. Cada publicación lleva **un enlace con su propio
> `utm_content`**: si dos comparten uno se pierde el dato de cuál trajo la demo. Dominio: `https://iapro.cl`, el de
> producción del embudo (decisión de Sergio del 29-dic-2026: los enlaces se publican y después no se cambian).

## 1. Tabla de publicaciones (primer mes)

| # | Red | Video | Texto de la publicación | utm_source | utm_content | Enlace | Cuándo |
|---|---|---|---|---|---|---|---|
| 1 | linkedin | V1 e01 | «Veinte minutos tipeando una escritura que ya está escrita en la ODE. Esto la lee y deja la escritura en Word con la matriz del estudio, en menos de 5 minutos. El abogado revisa campo a campo y nada sale sin su firma. El enlace está en el primer comentario.» · primer comentario: el enlace | linkedin | e01 | `https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e01` | Semana 1, martes 8:30 |
| 2 | instagram | V1 e01 | «Veinte minutos tipeando una escritura que ya está en la ODE. Comenta ESCRITURA y te mando el enlace.» | instagram | e01 | `https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e01` (lo manda el DM) | Semana 1, miércoles 19:00 |
| 3 | facebook | V1 e01 | igual al 2 | facebook | e01 | `https://iapro.cl/escritura?utm_source=fb_dm&utm_medium=social&utm_campaign=escritura&utm_content=e01` (lo manda el DM) | Semana 1, miércoles 19:00 |
| 4 | linkedin | V2 | «Así funciona Escritura en un clic, en 3 minutos y con la pantalla real: crear la operación, revisar campo a campo, descargar en Word. Prueba gratis 14 días, sin tarjeta. Enlace en el primer comentario.» | linkedin | v2 | `https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=v2` | Semana 2, martes 8:30 |
| 5 | linkedin | V1 e02 | «Antes: 20 minutos y tres idas y vueltas con la notaría. Después: menos de 5 minutos y el cotejo del borrador en pantalla. Enlace en el primer comentario.» | linkedin | e02 | `https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e02` | Semana 3, martes 8:30 |
| 6 | instagram, facebook | V1 e02 | «Antes y después de una escritura con mutuo. Comenta ESCRITURA y te mando el enlace.» | ig_dm / fb_dm | e02 | `https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e02` · `https://iapro.cl/escritura?utm_source=fb_dm&utm_medium=social&utm_campaign=escritura&utm_content=e02` (los manda el DM) | Semana 3, miércoles 19:00 |
| 7 | linkedin | V1 e03 | «Los tres errores de tipeo que más devuelve la notaría, y cómo dejan de pasar cuando los datos se leen de la ODE y se confirman con el documento al lado. Enlace en el primer comentario.» | linkedin | e03 | `https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e03` | Semana 4, martes 8:30 |
| 8 | instagram, facebook | V1 e03 | «Los tres errores que más devuelve la notaría. Comenta ESCRITURA y te mando el enlace.» | ig_dm / fb_dm | e03 | `https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e03` · `https://iapro.cl/escritura?utm_source=fb_dm&utm_medium=social&utm_campaign=escritura&utm_content=e03` (los manda el DM) | Semana 4, miércoles 19:00 |

Regla de corte (decisión D7): si a las 4 semanas Instagram y Facebook no trajeron ninguna demo (`utm_source` `ig_dm`
o `fb_dm` con `etapa_venta = demo_agendada`), se dejan de publicar ahí y LinkedIn sigue solo.

## 2. Palabra clave y respuesta

Palabra clave de los comentarios: **ESCRITURA** (decisión de Sergio del 29-dic-2026). Se responde solo al comentario
cuyo texto contiene la palabra clave, sin distinguir mayúsculas, tildes ni signos alrededor: ese comentario recibe la
respuesta pública corta y el mensaje directo con el enlace. Cualquier otro comentario en una publicación de esta tabla
no recibe nada (ni respuesta pública ni mensaje directo), pero se registra igual en `interacciones` con la decisión
tomada, para revisar después qué se dejó pasar. Los mensajes directos no llevan palabra clave: quien escribe por
privado ya está pidiendo, así que recibe el enlace y las respuestas rápidas igual. La app decide (01 §11); textos de
las respuestas: 01 §12.8.

## 3. Horarios

LinkedIn: martes 8:30 (hora de Chile), cuando el abogado titular revisa el teléfono antes de la primera reunión.
Instagram y Facebook: miércoles 19:00. Son los horarios de la tabla de `docs/contenido/perfil-instagram.md` ajustados
al nicho; se revisan con la métrica mensual.
