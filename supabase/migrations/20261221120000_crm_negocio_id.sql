-- Embudo iapro · el negocio del CRM que le corresponde a cada lead (Spec RF-51, §6.5).
-- Solo agrega una columna en leads: el id del negocio que la cola de salida (`salidas`, destino `crm`, tipo `negocio`)
-- creó en el pipeline «Escritura en un clic». Con la columna puesta, la salida de tipo `negocio` de ese lead no vuelve
-- a crear otro negocio y las de tipo `mover_negocio` saben a qué negocio mover (`src/lib/salidas.ts`).
-- No toca datos, no cambia ninguna columna anterior y no entra a la condición de `leads_crm_cambio`: guardar este id
-- no encola otra salida al CRM. RLS sigue activo y sin políticas; el `grant` de leads a service_role ya existe.

alter table public.leads
  add column if not exists crm_negocio_id text;

comment on column public.leads.crm_negocio_id is
  'Embudo iapro: id del negocio de este lead en el CRM (pipeline «Escritura en un clic»), escrito por la cola de salida.';
