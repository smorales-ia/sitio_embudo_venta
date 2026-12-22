# Embudo de venta · «Escritura en un clic» (segunda oferta del embudo iapro)

Lo que el embudo iapro necesita para vender el SaaS jurídico **Escritura en un clic** (`juridico.iapro.cl`) casi
solo: video → red social → landing `/escritura` → demo agendada o prueba gratis → Supabase como cerebro → CRM →
correos → contratación en línea en el SaaS. Diseñado el 14-dic-2026 por el equipo de expertos a partir de la orden
`ORDENES MATRICES/CONSTRUIR/V1_ComoEmbudoVta_Sass.txt` (RF1 a RF11 de Sergio).

| Archivo | Qué es | Para quién |
|---|---|---|
| [01-diseno-construccion.md](01-diseno-construccion.md) | Decisiones, orden óptimo del embudo (neurociencia y marketing), arquitectura con Supabase como cerebro, datos, rutas, adaptadores, textos literales de la oferta | La fábrica y Sergio |
| [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md) | Paso 0 + 5 tandas de la fábrica + la última tanda en el PC: issues listos para pegar, qué hace Sergio y cuándo | Sergio |
| [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md) | Cómo quedaron los requisitos en la Spec 0.4.0 §6 (RF-42 a RF-60, RN-15 a RN-23, RNF-07, RNF-08, TBD-18 a TBD-21) y el mapa RF1–RF11 → IDs | La fábrica |
| [04-prompts-v0.md](04-prompts-v0.md) | Prompt base + 5 prompts de v0 para las pantallas de la oferta | La sesión que corre v0 |
| [05-fabrica-lista.md](05-fabrica-lista.md) | Si la fábrica de este repo puede construir las tandas y qué falta | Sergio |
| [06-videos-y-sesiones.md](06-videos-y-sesiones.md) | Lista de videos (regla 0), sesiones del navegador de Claude que se necesitan y la última tanda local | Sergio |
| [07-pegar-en-github.md](07-pegar-en-github.md) | Las dos escrituras de GitHub que el guardia no deja hacer a ninguna sesión: la respuesta del issue #119 y el issue de la tanda D, listos para copiar y pegar desde el celular | Sergio |
| `v0/` (se crea después) | El código que entregue v0, tal cual, una carpeta por pantalla. Fuera del build: fuente visual para la tanda B | La fábrica |

**Orden de uso:** mezclar el PR de la Spec 0.4.0 → leer 05 → crear el issue de la tanda A (02 §5) → mientras corre,
una sesión local pega los prompts de 04 en v0 y trae el código a `v0/` → tandas B, C, D y E, una a la vez → grabar los
videos de 06 §1 → última tanda en el PC (06 §3).

**Manda la Spec:** si algo de estos archivos choca con `docs/_md/Embudo_iapro_Especificacion_v*.md`, gana la Spec.
