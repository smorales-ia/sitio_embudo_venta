# Métrica mensual del embudo · consulta fija (RF-50)

> Se lee en el panel de Supabase (SQL Editor, proyecto `embudo-iapro`) el primer lunes de cada mes, para el acta de
> la revisión mensual del plan jurídico. Sale de una sola vista: `embudo_metrica`. Ningún número se tipea a mano.

## La vista

`embudo_metrica` agrupa `leads`, `lead_eventos`, `citas` y `conversiones` por **mes** (`America/Santiago`),
**oferta**, `utm_source` y `utm_content`, y cuenta:

| Columna | Qué cuenta |
|---|---|
| `leads` | leads creados en el mes |
| `calificados` | con `calificacion = califica` |
| `demos_agendadas` | con una cita `agendada` o `hecha` reservada en el mes |
| `demos_hechas` | `etapa_venta` llegó a `demo_hecha` en el mes |
| `pruebas` | `conversiones.evento = cuenta_creada` en el mes |
| `clientes` | `conversiones.evento = plan_contratado` en el mes |

## La consulta del acta

```sql
select mes, oferta, utm_source, utm_content,
       leads, calificados, demos_agendadas, demos_hechas, pruebas, clientes
from public.embudo_metrica
where oferta = 'escritura' and mes = date_trunc('month', now() at time zone 'America/Santiago' - interval '1 month')
order by demos_agendadas desc, leads desc;
```

## Cómo se lee

- **Qué toque trae demos:** la fila con más `demos_agendadas` por cada 100 `leads`. Lo que no trae demos en 4 semanas
  se corta (decisión D7 para Instagram y Facebook).
- **Dónde se pierde la gente:** `calificados / leads` (la landing), `demos_agendadas / calificados` (la agenda),
  `pruebas / demos_hechas` (la demo), `clientes / pruebas` (el SaaS).
- Desde abril de 2027 estos números reemplazan los supuestos de la estrategia (25 % acepta demo, 50 % pasa a prueba,
  40 % contrata).
