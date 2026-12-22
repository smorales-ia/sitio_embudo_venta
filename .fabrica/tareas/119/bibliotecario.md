# Bibliotecario · modo tarea · issue #119 (borrador para el barrido, no es una decisión)

| Ítem | Firma | ¿Existe? (o alias de) | Destino propuesto (escalera) | Evidencia (captura:línea) |
|---|---|---|---|---|
| `director-01` | `n8n/if-chequeo-salud-vs-n8n-no-decide` | Nueva: no está en `firmas` ni en `alias` | Bitácora (una sola entrada para los dos ítems). No sube a RO: 1 tarea, sin vueltas del aprobador, secreto ni producción | `aprendizajes/09-director.json:20` |
| `recepcion-01` | `brain/n8n-if-monitoreo` | Alias de `n8n/if-chequeo-salud-vs-n8n-no-decide` (mismo hecho) | Sin destino propio; suma a la entrada de arriba. La pregunta ya está en el bloqueo de #119: no hace falta un issue pedido aparte | `aprendizajes/00-recepcion.json:25` |

## Lo que ya lo dice (Grep)
- `CLAUDE.md` raíz, innegociable 5: «n8n nunca decide».
- Spec, RN-15 (línea 287): prohíbe una «condición de negocio», pero su columna de verificación no admite ningún `IF` ni `Switch` salvo el de «hay filas o no».
- Skill `plataforma-automatizacion` §La regla de oro: romper la guardia deja la tarea BLOQUEADA. La regla se aplicó: no hay fuga.
- `src/lib/n8n-sin-negocio.test.ts:42-43` (C2 y C4): ya lo comprueba con código.

## Para el barrido
- Si Sergio permite el `IF` de monitoreo, no basta con tocar la guardia: la verificación de RN-15 en la Spec, el innegociable 5 y la skill también tienen que decir la excepción (carril reglas). La Spec no la escribe el bibliotecario.
- El cuerpo del issue (`issue.md`, «Notas») ya trae una «Excepción justificada al innegociable 5» y aun así la recepción preguntó. Falta confirmar si ese texto es una decisión de Sergio; si lo es, hubo una pregunta evitable (metodología, regla 7) y puede merecer una firma propia.
- Posible dato viejo, fuera de los ítems: la skill `plataforma-automatizacion` §Los workflows de hoy lista `supabase-despierto` como workflow; `docs/brain/infra-y-cuentas.md` §4.1 dice que hoy es un servicio cron del hosting.
- Alcance `proyecto` según la captura de `director-01` (y la de `recepcion-01`): no va al buzón de salida.

## Capturas inválidas
Ninguna (revisadas a ojo contra `.fabrica/aprendizajes.schema.json`).

## `lecturas.no_encontrado`
Ninguno (vacío en las dos capturas).
