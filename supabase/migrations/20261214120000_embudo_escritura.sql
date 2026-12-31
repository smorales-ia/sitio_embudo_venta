-- Embudo iapro · oferta escritura: Supabase es el cerebro del embudo (Spec RF-42 y RF-50, §6.3 y §6.4).
-- Solo agrega: columnas nuevas en leads y lead_eventos, seis tablas, triggers y la vista embudo_metrica.
-- Solo el servidor las usa, con la clave secreta (SUPABASE_SECRET_KEY): RLS activo y sin politicas.
-- Una persona sigue siendo una fila por email: la oferta mas reciente manda y el historial queda en lead_eventos.

alter table public.leads
  add column if not exists oferta text not null default 'diagnostico',
  add column if not exists etapa_venta text
    check (etapa_venta in ('lead', 'calificado', 'demo_agendada', 'demo_hecha', 'prueba', 'cliente', 'perdido')),
  add column if not exists operaciones_mes text,
  add column if not exists mutuarias text,
  add column if not exists correo_secuencia text,
  add column if not exists correo_paso int,
  add column if not exists correo_estado text,
  add column if not exists correo_ultimo_envio timestamptz,
  add column if not exists correo_ultimo_clic timestamptz,
  add column if not exists correo_clics int,
  add column if not exists interes text,
  add column if not exists correo_agendo_desde text,
  add column if not exists saas_cuenta_id text,
  add column if not exists saas_plan text;

-- La cita vigente de cada lead y su historia.
create table if not exists public.citas (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  oferta text not null default 'diagnostico',
  proveedor text not null default 'calendly',
  id_externo text not null unique,
  inicio timestamptz,
  estado text not null default 'agendada' check (estado in ('agendada', 'cancelada', 'hecha')),
  enlace text,
  reprogramar text,
  reservada_en timestamptz not null default now()
);

-- Cola de salida hacia las herramientas (CRM, correo, redes): n8n la transporta y confirma.
-- La clave hace cada salida idempotente: nunca se envia dos veces lo mismo.
create table if not exists public.salidas (
  id uuid primary key default gen_random_uuid(),
  destino text not null check (destino in ('crm', 'correo', 'social')),
  tipo text not null,
  lead_id uuid references public.leads (id) on delete cascade,
  carga jsonb not null default '{}'::jsonb,
  clave text not null unique,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'hecha', 'fallida')),
  intentos int not null default 0,
  error text,
  id_externo text,
  creado_en timestamptz not null default now(),
  hecha_en timestamptz
);

-- Eventos de cada correo de la secuencia de la oferta (medicion por clic).
create table if not exists public.correo_eventos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  codigo text not null,
  tipo text not null check (tipo in ('enviado', 'apertura', 'clic', 'rebote', 'queja', 'baja')),
  enlace text,
  en timestamptz not null default now()
);

-- Lo que se publica en redes y con que enlace.
create table if not exists public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  red text not null check (red in ('instagram', 'facebook', 'linkedin')),
  video text,
  texto text,
  utm_content text,
  enlace text,
  programada_para timestamptz,
  estado text not null default 'borrador'
    check (estado in ('borrador', 'programada', 'publicada', 'fallida', 'asistida')),
  id_externo text,
  publicada_en timestamptz
);

-- Comentarios y mensajes recibidos en redes y que se respondio.
create table if not exists public.interacciones (
  id uuid primary key default gen_random_uuid(),
  red text not null,
  tipo text not null check (tipo in ('comentario', 'mensaje')),
  id_externo text not null unique,
  publicacion_id uuid references public.publicaciones (id) on delete set null,
  usuario_externo text,
  nombre_mostrado text,
  texto text,
  respuesta text,
  respondida_en timestamptz,
  creado_en timestamptz not null default now()
);

-- Lo que cada SaaS informa por el webhook de conversion.
create table if not exists public.conversiones (
  id uuid primary key default gen_random_uuid(),
  saas text not null,
  evento text not null check (evento in ('cuenta_creada', 'plan_contratado', 'cuenta_cancelada')),
  id_externo text not null,
  email text not null,
  plan text,
  recibido_en timestamptz not null default now(),
  unique (saas, evento, id_externo)
);

alter table public.citas enable row level security;
alter table public.salidas enable row level security;
alter table public.correo_eventos enable row level security;
alter table public.publicaciones enable row level security;
alter table public.interacciones enable row level security;
alter table public.conversiones enable row level security;

revoke all on public.citas, public.salidas, public.correo_eventos, public.publicaciones, public.interacciones,
  public.conversiones from anon, authenticated;
grant select, insert, update on public.citas, public.salidas, public.publicaciones, public.interacciones
  to service_role;
grant select, insert on public.correo_eventos, public.conversiones to service_role;

alter table public.lead_eventos
  add column if not exists etapa_venta text,
  add column if not exists oferta text;

create or replace function public.leads_registrar_evento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.lead_eventos (lead_id, paso_embudo, calificacion, etapa_venta, oferta)
  values (new.id, new.paso_embudo, new.calificacion, new.etapa_venta, new.oferta);
  return null;
end;
$$;

drop trigger if exists leads_evento_cambio on public.leads;
create trigger leads_evento_cambio
  after update on public.leads
  for each row
  when (
    old.paso_embudo is distinct from new.paso_embudo
    or old.calificacion is distinct from new.calificacion
    or old.etapa_venta is distinct from new.etapa_venta
    or old.oferta is distinct from new.oferta
  )
  execute function public.leads_registrar_evento();

create or replace function public.leads_encolar_crm()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.salidas (destino, tipo, lead_id, clave)
  values (
    'crm',
    'upsert_contacto',
    new.id,
    'crm:' || new.id::text || ':' || ((extract(epoch from new.actualizado_en) * 1000000)::bigint)::text
  )
  on conflict (clave) do nothing;
  return null;
end;
$$;

drop trigger if exists leads_crm_alta on public.leads;
create trigger leads_crm_alta
  after insert on public.leads
  for each row execute function public.leads_encolar_crm();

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
  )
  execute function public.leads_encolar_crm();

revoke execute on function public.leads_registrar_evento() from public, anon, authenticated;
revoke execute on function public.leads_encolar_crm() from public, anon, authenticated;

-- Metrica mensual (RF-50): la lee el responsable con la consulta fija de docs/embudo-escritura/metrica.md.
-- La oferta y los UTM de cada conteo son los de la fila del lead en leads (la oferta mas reciente).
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
  select e.lead_id, e.creado_en, 'demo_hecha'
  from public.lead_eventos e
  where e.etapa_venta = 'demo_hecha'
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
