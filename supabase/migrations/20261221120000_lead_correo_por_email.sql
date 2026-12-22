-- Embudo iapro · lectura del estado de correo de un lead por su email, para medir la secuencia SE (Spec RN-20 y RF-53).
-- PostgREST solo filtra por la URL y el email nunca va en una URL (skill plataforma-datos): el servidor llama a
-- POST /rest/v1/rpc/lead_correo_por_email con el email en el cuerpo. Es una función aparte de lead_por_email (RF-47):
-- esa devuelve el contacto y las respuestas de la oferta, y cambiarle el tipo de retorno rompería el webhook de la
-- cita. Solo lee `leads`, corre con los permisos de quien la llama (sin privilegios propios) y solo la ejecuta
-- service_role, la clave del servidor; las claves públicas no pueden llamarla.

create or replace function public.lead_correo_por_email(p_email text)
returns table (
  id uuid,
  email text,
  correo_secuencia text,
  correo_estado text,
  correo_ultimo_envio timestamptz,
  correo_ultimo_clic timestamptz,
  correo_clics int,
  interes text
)
language sql
stable
set search_path = ''
as $$
  select l.id, l.email, l.correo_secuencia, l.correo_estado, l.correo_ultimo_envio, l.correo_ultimo_clic,
    l.correo_clics, l.interes
  from public.leads l
  where l.email = lower(trim(p_email))
  limit 1;
$$;

comment on function public.lead_correo_por_email(text) is
  'Embudo iapro: estado de correo e interes del lead con ese email (minusculas), para medir los eventos de Brevo de la secuencia SE. Solo lectura; solo service_role.';

revoke execute on function public.lead_correo_por_email(text) from public, anon, authenticated;
grant execute on function public.lead_correo_por_email(text) to service_role;
