-- Embudo iapro · búsqueda de un lead por email para el webhook de Calendly (Spec RF-47).
-- PostgREST solo filtra por la URL y el email nunca va en una URL (skill plataforma-datos): el servidor llama a
-- POST /rest/v1/rpc/lead_por_email con el email en el cuerpo. La función solo lee `leads` y devuelve lo mínimo
-- (id, oferta y etapa de venta). Corre con los permisos de quien la llama (sin privilegios propios) y solo la
-- ejecuta service_role, la clave del servidor; las claves públicas no pueden llamarla.

create or replace function public.lead_por_email(p_email text)
returns table (id uuid, oferta text, etapa_venta text)
language sql
stable
set search_path = ''
as $$
  select l.id, l.oferta, l.etapa_venta
  from public.leads l
  where l.email = lower(trim(p_email))
  limit 1;
$$;

comment on function public.lead_por_email(text) is
  'Embudo iapro: id, oferta y etapa de venta del lead con ese email (minúsculas). Solo lectura; solo service_role.';

revoke execute on function public.lead_por_email(text) from public, anon, authenticated;
grant execute on function public.lead_por_email(text) to service_role;
