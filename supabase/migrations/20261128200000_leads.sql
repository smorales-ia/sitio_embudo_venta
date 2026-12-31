-- Embudo iapro · registro principal de leads (decisión de Sergio, 28-nov-2026).
-- POST /api/lead escribe aquí primero (upsert por email) y después en HubSpot.
-- Solo el servidor escribe, con la clave secreta (SUPABASE_SECRET_KEY): RLS activo y sin políticas,
-- así que las claves públicas (anon, publishable) no pueden leer ni escribir nada.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  nombre text,
  telefono text,
  empresa text,
  paso_embudo text,
  calificacion text,
  rol text,
  tamano_empresa text,
  proceso_principal text,
  plazo text,
  consentimiento_marketing boolean,
  fecha_consentimiento timestamptz,
  -- Hora del servidor en que la persona aceptó la política de privacidad (ley 21.719).
  privacidad_aceptada_en timestamptz,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  -- Resultado del último envío a HubSpot: false = quedó solo aquí y en los logs; se puede reenviar.
  hubspot_sincronizado boolean not null default false,
  hubspot_intento_en timestamptz,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

comment on table public.leads is 'Embudo iapro: un lead por email. Fuente principal; HubSpot es la copia de trabajo.';

-- Historial del embudo: una fila cada vez que cambia el paso o la calificación.
create table if not exists public.lead_eventos (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.leads (id) on delete cascade,
  paso_embudo text,
  calificacion text,
  creado_en timestamptz not null default now()
);

create index if not exists lead_eventos_lead_id_idx on public.lead_eventos (lead_id, creado_en);
create index if not exists leads_hubspot_pendiente_idx on public.leads (hubspot_sincronizado) where not hubspot_sincronizado;

create or replace function public.leads_tocar_actualizado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

create or replace function public.leads_registrar_evento()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.lead_eventos (lead_id, paso_embudo, calificacion)
  values (new.id, new.paso_embudo, new.calificacion);
  return null;
end;
$$;

drop trigger if exists leads_actualizado on public.leads;
create trigger leads_actualizado
  before update on public.leads
  for each row execute function public.leads_tocar_actualizado();

drop trigger if exists leads_evento_alta on public.leads;
create trigger leads_evento_alta
  after insert on public.leads
  for each row execute function public.leads_registrar_evento();

drop trigger if exists leads_evento_cambio on public.leads;
create trigger leads_evento_cambio
  after update on public.leads
  for each row
  when (old.paso_embudo is distinct from new.paso_embudo or old.calificacion is distinct from new.calificacion)
  execute function public.leads_registrar_evento();

alter table public.leads enable row level security;
alter table public.lead_eventos enable row level security;

revoke all on public.leads, public.lead_eventos from anon, authenticated;
revoke execute on function public.leads_registrar_evento() from public, anon, authenticated;
revoke execute on function public.leads_tocar_actualizado() from public, anon, authenticated;
-- El proyecto se creó sin dar acceso automático a las tablas nuevas (opción de Supabase): solo el servidor
-- (service_role, con SUPABASE_SECRET_KEY) las usa. Aplicado así en producción el 28-nov-2026.
grant usage on schema public to service_role;
grant select, insert, update on public.leads to service_role;
grant select on public.lead_eventos to service_role;
