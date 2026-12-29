-- Embudo iapro · carga de las publicaciones del primer mes y purga de interacciones (Spec RF-57, RF-58 y RN-23).
-- 1) Carga en `publicaciones` una fila por publicacion y por red de la tabla de docs/embudo-escritura/publicaciones.md
--    (las filas 6 y 8 del documento, de Instagram y Facebook, son dos filas aqui). Nacen en estado borrador y sin
--    fecha: las programa la ultima tanda, cuando lleguen los videos. Las de Instagram y Facebook guardan el enlace
--    que manda el mensaje directo (ig_dm, fb_dm); las de LinkedIn, el del primer comentario. Todos en
--    https://iapro.cl con sus cuatro utm_* (decision de Sergio del 29-dic-2026). Volver a correrla no duplica: se
--    salta toda fila con la misma red y el mismo utm_content.
-- 2) interacciones_purgar(): borra lo recibido hace mas de 90 dias (RN-23) y devuelve cuantas filas borro. Corre con
--    los permisos de quien la llama (como lead_correo_por_email), por eso service_role recibe el permiso de borrar
--    sobre `interacciones`; solo service_role, la clave del servidor, puede ejecutarla. La llama embudo-salidas una
--    vez al dia; no se llama aqui.

insert into public.publicaciones (red, video, texto, utm_content, enlace)
select v.red, v.video, v.texto, v.utm_content, v.enlace
from (
  values
    ('linkedin', 'v1-publicidad-e01.mp4', 'Veinte minutos tipeando una escritura que ya está escrita en la ODE. Esto la lee y deja la escritura en Word con la matriz del estudio, en menos de 5 minutos. El abogado revisa campo a campo y nada sale sin su firma. El enlace está en el primer comentario.', 'e01', 'https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e01'),
    ('instagram', 'v1-publicidad-e01.mp4', 'Veinte minutos tipeando una escritura que ya está en la ODE. Comenta ESCRITURA y te mando el enlace.', 'e01', 'https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e01'),
    ('facebook', 'v1-publicidad-e01.mp4', 'Veinte minutos tipeando una escritura que ya está en la ODE. Comenta ESCRITURA y te mando el enlace.', 'e01', 'https://iapro.cl/escritura?utm_source=fb_dm&utm_medium=social&utm_campaign=escritura&utm_content=e01'),
    ('linkedin', 'v2-como-funciona.mp4', 'Así funciona Escritura en un clic, en 3 minutos y con la pantalla real: crear la operación, revisar campo a campo, descargar en Word. Prueba gratis 14 días, sin tarjeta. Enlace en el primer comentario.', 'v2', 'https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=v2'),
    ('linkedin', 'v1-publicidad-e02.mp4', 'Antes: 20 minutos y tres idas y vueltas con la notaría. Después: menos de 5 minutos y el cotejo del borrador en pantalla. Enlace en el primer comentario.', 'e02', 'https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e02'),
    ('instagram', 'v1-publicidad-e02.mp4', 'Antes y después de una escritura con mutuo. Comenta ESCRITURA y te mando el enlace.', 'e02', 'https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e02'),
    ('facebook', 'v1-publicidad-e02.mp4', 'Antes y después de una escritura con mutuo. Comenta ESCRITURA y te mando el enlace.', 'e02', 'https://iapro.cl/escritura?utm_source=fb_dm&utm_medium=social&utm_campaign=escritura&utm_content=e02'),
    ('linkedin', 'v1-publicidad-e03.mp4', 'Los tres errores de tipeo que más devuelve la notaría, y cómo dejan de pasar cuando los datos se leen de la ODE y se confirman con el documento al lado. Enlace en el primer comentario.', 'e03', 'https://iapro.cl/escritura?utm_source=linkedin&utm_medium=social&utm_campaign=escritura&utm_content=e03'),
    ('instagram', 'v1-publicidad-e03.mp4', 'Los tres errores que más devuelve la notaría. Comenta ESCRITURA y te mando el enlace.', 'e03', 'https://iapro.cl/escritura?utm_source=ig_dm&utm_medium=social&utm_campaign=escritura&utm_content=e03'),
    ('facebook', 'v1-publicidad-e03.mp4', 'Los tres errores que más devuelve la notaría. Comenta ESCRITURA y te mando el enlace.', 'e03', 'https://iapro.cl/escritura?utm_source=fb_dm&utm_medium=social&utm_campaign=escritura&utm_content=e03')
) as v (red, video, texto, utm_content, enlace)
where not exists (select 1 from public.publicaciones p where p.red = v.red and p.utm_content = v.utm_content);

create or replace function public.interacciones_purgar()
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  borradas integer;
begin
  delete from public.interacciones
  where creado_en < now() - interval '90 days';
  get diagnostics borradas = row_count;
  return borradas;
end;
$$;

comment on function public.interacciones_purgar() is
  'Embudo iapro: borra de interacciones lo recibido hace mas de 90 dias (RN-23) y devuelve cuantas filas borro. Solo service_role.';

revoke execute on function public.interacciones_purgar() from public, anon, authenticated;
grant execute on function public.interacciones_purgar() to service_role;
grant delete on public.interacciones to service_role;
