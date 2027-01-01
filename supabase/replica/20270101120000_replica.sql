-- Embudo iapro · tablas de la replica autonoma (Spec RF-93 y TBD-22; diseno docs/replica-autonoma/01-diseno-construccion.md).
-- Solo para el Supabase de pruebas (embudo-iapro-pruebas): NO es una migracion de produccion y por eso vive fuera de
-- supabase/migrations/ (Respuesta de Sergio RF-93 · P1). Se aplica a mano en la ultima tanda, despues de las
-- migraciones de supabase/migrations/ en orden (04-sesiones-y-ultima-tanda.md §2, paso 3).
-- Agrega:
-- 1) hubspot_espejo: cada escritura que la app le manda al CRM en dev, tal cual llego a la funcion hubspot-espejo
--    (RF-93). La funcion guarda, el runner relee y la limpieza borra a los 30 dias (RF-70, RF-85);
-- 2) replica_corridas: una fila por corrida de la replica (RF-72, RF-84, diseno §8.1); se borra a los 90 dias (RF-85);
-- 3) replica_configuracion: el resultado de cada paso de la verificacion de la configuracion (RF-90); 90 dias (RF-85);
-- 4) el bucket privado replica para las capturas y los informes (RF-68).
-- RLS activo y sin politicas: ninguna clave publica lee ni escribe; solo service_role tiene permisos.

create table if not exists public.hubspot_espejo (
  id bigint generated always as identity primary key,
  recibido_en timestamptz not null default now(),
  metodo text not null,
  ruta text not null,
  cuerpo jsonb
);

create table if not exists public.replica_corridas (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),
  commit text,
  caso text,
  estado text,
  etapas jsonb,
  hallazgos jsonb,
  excepciones jsonb
);

create table if not exists public.replica_configuracion (
  id bigint generated always as identity primary key,
  verificado_en timestamptz not null default now(),
  paso text not null,
  resultado text not null check (resultado in ('en_orden', 'falla', 'no_verificable')),
  causa text
);

alter table public.hubspot_espejo enable row level security;
alter table public.replica_corridas enable row level security;
alter table public.replica_configuracion enable row level security;

revoke all on public.hubspot_espejo, public.replica_corridas, public.replica_configuracion from anon, authenticated;
grant select, insert, delete on public.hubspot_espejo to service_role;
grant select, insert, update, delete on public.replica_corridas, public.replica_configuracion to service_role;

-- Bucket privado: sin politicas en storage.objects, solo service_role sube y lee.
insert into storage.buckets (id, name, public) values ('replica', 'replica', false) on conflict (id) do nothing;
