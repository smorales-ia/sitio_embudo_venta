# Réplica autónoma del embudo

Probar y reparar el embudo completo sin que nadie apriete nada: un programa lo recorre como lo haría una persona, lo
compara contra la ficha del caso y entrega cada diferencia como un hallazgo; un verificador revisa todos los días lo que
una persona configuró. Cubre las dos ofertas (`diagnostico` y `escritura`) y corre solo en el ambiente `dev`.

| Archivo | Qué trae |
|---|---|
| [01-diseno-construccion.md](01-diseno-construccion.md) | El diseño: las 16 decisiones, la arquitectura, las etapas, el kit, el decisor, las barreras, los diez controles, el ciclo de hallazgos, el inventario de lo humano, los riesgos y las métricas |
| [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md) | Las 6 tandas para la fábrica, con los issues listos para pegar, y la última tanda |
| [03-requisitos-para-la-spec.md](03-requisitos-para-la-spec.md) | Registro de lo que se insertó en la Spec §7, el mapa `RA → RF` del pedido y lo que el pedido daba por cierto y había cambiado |
| [04-sesiones-y-ultima-tanda.md](04-sesiones-y-ultima-tanda.md) | Las 4 sesiones del navegador que hay que dejar abiertas, las 5 cosas que pega Sergio y el paso a paso de la última tanda |

**Requisitos:** Spec §7 (RF-67 a RF-95, RN-28 a RN-38) y §4 (RNF-09 a RNF-12). **Pendientes que abre:** TBD-22 a TBD-25.
**Lo que ya existe y no se toca:** el comportamiento del embudo. Los cuatro cambios en la app (RF-92 a RF-95) solo suman
campos a `GET /api/salud`, agregan un adaptador más y mueven un paso humano al arranque.
**Pedido de origen:** `docs/_pedidos/Pedidos_Nuevos_20261230/RF_ReplicaAutonoma_EmbudoVta_V1.docx`.

**Orden de uso:** leer 03 §«Lo que el pedido daba por cierto y había cambiado» → mezclar el PR del paso 0 → crear el
issue de la tanda A → A, B, C, D, E, F → última tanda con las sesiones de 04.

**Manda la Spec:** si algo de estos archivos choca con `docs/_md/Embudo_iapro_Especificacion_v*.md`, gana la Spec.
