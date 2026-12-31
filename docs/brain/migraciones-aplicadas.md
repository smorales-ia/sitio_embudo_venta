# Migraciones de Supabase aplicadas en producción

Registro de qué archivos de `supabase/migrations/` ya están aplicados en el Supabase **iapro** de **PRODUCCIÓN**: el
proyecto `embudo-iapro` ([infra-y-cuentas.md](infra-y-cuentas.md) §3). Las migraciones se aplican a mano y el gate no
puede comprobarlo, así que este registro es la única fuente. La regla que lo mantiene es [RO-02](reglas/migraciones.md).

Estados posibles de la columna «Estado en producción»:
- `aplicada`: el archivo ya se corrió en producción; «Desde» trae la fecha (`D-mmm-AAAA`).
- `pendiente`: el archivo está en el repo pero aún no se corre en producción; «Desde» va con `—`.

| Migración | Estado en producción | Desde |
|---|---|---|
| `supabase/migrations/20261128200000_leads.sql` | aplicada | 16-dic-2026 |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | aplicada | 16-dic-2026 |
| `supabase/migrations/20261216120000_lead_por_email.sql` | aplicada | 16-dic-2026 |
| `supabase/migrations/20261221120000_crm_negocio_id.sql` | aplicada | 22-dic-2026 |
| `supabase/migrations/20261221120000_lead_correo_por_email.sql` | aplicada | 22-dic-2026 |
| `supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql` | aplicada | 29-dic-2026 |
| `supabase/migrations/20261230120000_campana_segmentos.sql` | aplicada | 30-dic-2026 |
