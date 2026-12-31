-- Embudo iapro · un solo motor de correo (Spec RF-61, §2.7; diseño docs/campana-marketing/01-diseno-construccion.md §4).
-- Solo agrega:
-- 1) seis columnas en leads: la ultima apertura de un correo (copia de trabajo hacia el CRM, Respuesta RF-61 · P2) y
--    las cinco del diseño §4 para la asistencia, la pausa de S3 y el boletin (las usan las tandas siguientes);
-- 2) el trigger leads_crm_cambio rehecho: conserva sus 18 condiciones y suma las 9 columnas de correo, para que cada
--    cambio del estado de correo encole su copia al CRM (las 9 propiedades iapro_email_* e iapro_interes);
-- 3) importar_estado_s1(p_filas): copia por email a leads el estado de S1 que la app lee una vez desde el CRM
--    (Respuesta RF-61 · P1). Solo toca filas sin estado de correo, nunca pisa uno y no borra nada;
-- 4) la unica salida crm que pide esa copia (clave fija: volver a correr la migracion no la repite);
-- 5) el segmento de correo en el historial (Spec RF-62): lead_eventos.correo_secuencia, leads_registrar_evento() que
--    la copia y leads_evento_cambio, que tambien dispara cuando cambia correo_secuencia. Sus 4 condiciones siguen;
-- 6) la vista embudo_metrica rehecha con las mismas columnas y permisos: como ahora cada cambio de segmento deja otra
--    fila de lead_eventos con la misma etapa_venta, la demo hecha se cuenta una vez por lead, en su primer momento.
-- RLS sigue activo y sin politicas; la funcion corre con los permisos de quien la llama y solo service_role la
-- ejecuta (como lead_correo_por_email).

alter table public.leads
  add column if not exists correo_ultima_apertura timestamptz,
  add column if not exists asistio boolean,
  add column if not exists asistio_en timestamptz,
  add column if not exists asistio_aviso_en timestamptz,
  add column if not exists correo_pausado_en timestamptz,
  add column if not exists boletin_ultimo_envio timestamptz;

drop trigger if exists leads_crm_cambio on public.leads;
create trigger leads_crm_cambio
  after update on public.leads
  for each row
  when (
    old.nombre is distinct from new.nombre
    or old.telefono is distinct from new.telefono
    or old.empresa is distinct from new.empresa
    or old.paso_embudo is distinct from new.paso_embudo
    or old.calificacion is distinct from new.calificacion
    or old.consentimiento_marketing is distinct from new.consentimiento_marketing
    or old.fecha_consentimiento is distinct from new.fecha_consentimiento
    or old.rol is distinct from new.rol
    or old.tamano_empresa is distinct from new.tamano_empresa
    or old.proceso_principal is distinct from new.proceso_principal
    or old.plazo is distinct from new.plazo
    or old.operaciones_mes is distinct from new.operaciones_mes
    or old.mutuarias is distinct from new.mutuarias
    or old.utm_source is distinct from new.utm_source
    or old.utm_medium is distinct from new.utm_medium
    or old.utm_campaign is distinct from new.utm_campaign
    or old.utm_content is distinct from new.utm_content
    or old.etapa_venta is distinct from new.etapa_venta
    or old.correo_secuencia is distinct from new.correo_secuencia
    or old.correo_paso is distinct from new.correo_paso
    or old.correo_estado is distinct from new.correo_estado
    or old.correo_ultimo_envio is distinct from new.correo_ultimo_envio
    or old.correo_ultima_apertura is distinct from new.correo_ultima_apertura
    or old.correo_ultimo_clic is distinct from new.correo_ultimo_clic
    or old.correo_clics is distinct from new.correo_clics
    or old.correo_agendo_desde is distinct from new.correo_agendo_desde
    or old.interes is distinct from new.interes
  )
  execute function public.leads_encolar_crm();

create or replace function public.importar_estado_s1(p_filas jsonb)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_recibidas integer;
  v_actualizados integer;
  v_sin_lead integer;
begin
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' then
    raise exception 'importar_estado_s1: p_filas debe ser una lista';
  end if;

  select count(*) into v_recibidas from jsonb_array_elements(p_filas);

  update public.leads l
  set correo_secuencia = 's1',
      correo_paso = f.correo_paso,
      correo_estado = f.correo_estado,
      correo_ultimo_envio = f.correo_ultimo_envio,
      correo_ultima_apertura = f.correo_ultima_apertura,
      correo_ultimo_clic = f.correo_ultimo_clic,
      correo_clics = f.correo_clics,
      correo_agendo_desde = f.correo_agendo_desde,
      interes = f.interes,
      consentimiento_marketing = case
        when f.correo_estado in ('baja', 'queja') then false
        else l.consentimiento_marketing
      end
  from jsonb_to_recordset(p_filas) as f (
    email text,
    correo_paso int,
    correo_estado text,
    correo_ultimo_envio timestamptz,
    correo_ultima_apertura timestamptz,
    correo_ultimo_clic timestamptz,
    correo_clics int,
    correo_agendo_desde text,
    interes text
  )
  where lower(l.email) = lower(f.email)
    and l.correo_secuencia is null and l.correo_estado is null;
  get diagnostics v_actualizados = row_count;

  select count(*) into v_sin_lead
  from jsonb_to_recordset(p_filas) as f (email text)
  where not exists (select 1 from public.leads l where lower(l.email) = lower(f.email));

  return jsonb_build_object('recibidas', v_recibidas, 'actualizados', v_actualizados, 'sin_lead', v_sin_lead);
end;
$$;

comment on function public.importar_estado_s1(jsonb) is
  'Embudo iapro: copia por email a leads el estado de la secuencia S1 leido del CRM (RF-61), solo en filas sin estado de correo. Devuelve recibidas, actualizados y sin_lead. Solo service_role.';

revoke execute on function public.importar_estado_s1(jsonb) from public, anon, authenticated;
grant execute on function public.importar_estado_s1(jsonb) to service_role;

insert into public.salidas (destino, tipo, clave)
values ('crm', 'importar_estado_s1', 'crm:importar_estado_s1')
on conflict (clave) do nothing;

-- RF-62: cada cambio de segmento deja su fila en lead_eventos. La app no escribe el historial: lo deja este trigger
-- (lead_eventos solo tiene select para service_role). La copia al CRM la encola leads_crm_cambio (arriba).
alter table public.lead_eventos
  add column if not exists correo_secuencia text;

create or replace function public.leads_registrar_evento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.lead_eventos (lead_id, paso_embudo, calificacion, etapa_venta, oferta, correo_secuencia)
  values (new.id, new.paso_embudo, new.calificacion, new.etapa_venta, new.oferta, new.correo_secuencia);
  return null;
end;
$$;

revoke execute on function public.leads_registrar_evento() from public, anon, authenticated;

drop trigger if exists leads_evento_cambio on public.leads;
create trigger leads_evento_cambio
  after update on public.leads
  for each row
  when (
    old.paso_embudo is distinct from new.paso_embudo
    or old.calificacion is distinct from new.calificacion
    or old.etapa_venta is distinct from new.etapa_venta
    or old.oferta is distinct from new.oferta
    or old.correo_secuencia is distinct from new.correo_secuencia
  )
  execute function public.leads_registrar_evento();

-- Metrica mensual (RF-50), la misma vista de 20261214120000_embudo_escritura.sql con un solo cambio: la demo hecha de
-- cada lead es su primera fila de lead_eventos con esa etapa (las etapas solo avanzan, RN-18). Sin esto, cada cambio de
-- segmento posterior a la demo la contaria otra vez en el mes en que ocurre.
create or replace view public.embudo_metrica
with (security_invoker = true)
as
with hechos as (
  select l.id as lead_id, l.creado_en as momento, 'lead' as hecho
  from public.leads l
  union all
  select l.id, l.creado_en, 'calificado'
  from public.leads l
  where l.calificacion = 'califica'
  union all
  select c.lead_id, c.reservada_en, 'demo_agendada'
  from public.citas c
  where c.estado in ('agendada', 'hecha')
  union all
  select e.lead_id, min(e.creado_en), 'demo_hecha'
  from public.lead_eventos e
  where e.etapa_venta = 'demo_hecha'
  group by e.lead_id
  union all
  select l.id, v.recibido_en, case v.evento when 'cuenta_creada' then 'prueba' else 'cliente' end
  from public.conversiones v
  join public.leads l on l.email = lower(v.email)
  where v.evento in ('cuenta_creada', 'plan_contratado')
)
select
  date_trunc('month', h.momento at time zone 'America/Santiago') as mes,
  l.oferta as oferta,
  l.utm_source as utm_source,
  l.utm_content as utm_content,
  count(distinct h.lead_id) filter (where h.hecho = 'lead') as leads,
  count(distinct h.lead_id) filter (where h.hecho = 'calificado') as calificados,
  count(distinct h.lead_id) filter (where h.hecho = 'demo_agendada') as demos_agendadas,
  count(distinct h.lead_id) filter (where h.hecho = 'demo_hecha') as demos_hechas,
  count(distinct h.lead_id) filter (where h.hecho = 'prueba') as pruebas,
  count(distinct h.lead_id) filter (where h.hecho = 'cliente') as clientes
from hechos h
join public.leads l on l.id = h.lead_id
group by 1, 2, 3, 4;

revoke all on public.embudo_metrica from anon, authenticated;
grant select on public.embudo_metrica to service_role;
