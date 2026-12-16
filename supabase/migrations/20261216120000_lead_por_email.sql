-- Embudo iapro · búsqueda de un lead por email para el webhook de Calendly (Spec RF-47 y RF-48).
-- PostgREST solo filtra por la URL y el email nunca va en una URL (skill plataforma-datos): el servidor llama a
-- POST /rest/v1/rpc/lead_por_email con el email en el cuerpo. La función solo lee `leads` y devuelve el id, la oferta
-- y la etapa de venta (RF-47) más los datos que arman los avisos de la demo al prospecto y al dueño (RF-48): contacto,
-- las 4 respuestas de la oferta y el origen. Corre con los permisos de quien la llama (sin privilegios propios) y solo
-- la ejecuta service_role, la clave del servidor; las claves públicas no pueden llamarla.

create or replace function public.lead_por_email(p_email text)
returns table (
  id uuid,
  oferta text,
  etapa_venta text,
  email text,
  nombre text,
  empresa text,
  telefono text,
  rol text,
  operaciones_mes text,
  mutuarias text,
  plazo text,
  utm_source text,
  utm_content text
)
language sql
stable
set search_path = ''
as $$
  select l.id, l.oferta, l.etapa_venta, l.email, l.nombre, l.empresa, l.telefono, l.rol, l.operaciones_mes,
    l.mutuarias, l.plazo, l.utm_source, l.utm_content
  from public.leads l
  where l.email = lower(trim(p_email))
  limit 1;
$$;

comment on function public.lead_por_email(text) is
  'Embudo iapro: id, oferta, etapa de venta y datos de contacto, respuestas y origen del lead con ese email (minúsculas), para la cita y sus avisos. Solo lectura; solo service_role.';

revoke execute on function public.lead_por_email(text) from public, anon, authenticated;
grant execute on function public.lead_por_email(text) to service_role;
