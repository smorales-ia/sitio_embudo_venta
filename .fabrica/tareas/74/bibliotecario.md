# Bibliotecario · tarea 74 (borrador para el barrido, no decisión)
67 capturas, todas válidas. Libro mayor leído en solo lectura (103 firmas). Ocurrencia = captura:ítem.

| ítem (captura) | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| constructor b1–b7 `regla_aplicada` (7) | metodo/reutilizar-antes-de-crear | sí | solo sumar 7 citas | 03-constructor-bloque{1..7}-vuelta1:0/1 |
| probador-rojo b1 | tests/rojo-por-modulo-inexistente | sí | sumar ocurrencia (b2, b3 y b4 del mismo patrón: alias) | 02-probador-rojo-bloque1:0 |
| redactor RF-46 | spec/oferta-mas-reciente-sin-oferta-en-empezar | alias de spec/respuestas-fuera-de-la-spec | sumar; sigue pregunta abierta de #66 | 01-redactor-spec-RF-46:0 |
| riesgo 0 | factory/riesgo-migraciones-supabase | casi: factory/riesgo-migracion-supabase (alias) | sumar; para la fábrica (buzón si es copia) | 07-revisor-riesgo:0 |
| riesgo 1 | factory/riesgo-salidas-irreversibles | cercana a factory/riesgo-escritura-supabase | alias o nueva; check de riesgo.mjs (issue pedido) | 07-revisor-riesgo:1 |
| aprobador b4, b7 | tanda/captura-revisor-sin-sufijo-bloque, revisor/captura-sin-bloque-en-tanda | alias de factory/nombre-captura-tanda | sumar (3.ª y 4.ª ocurrencia: candidata RO/check) | 06-aprobador-bloque4:1, bloque7:1 |
| director 0 | director/pedido-de-tanda-a-mano | cercana a tanda/pedido-en-integracion | alias o sumar | 09-director:0 |
| aprobador b3 + auditor 0 + director 1 + redactor INT-1 3 | tanda/choque-entre-specs-hermanas (+ spec/choque-entre-specs-de-tanda, tanda/alcance-sin-dueno-entre-bloques, tanda/media-fuera-del-bloque-va-a-int1) | nueva (unificar) | RO (≥2 tareas/costo: 4 capturas, 1 tarea; auditor falló C1 y C13), alcance factory | 08-auditor-ciego:0-1; 09-director:1 |
| auditor 3, seguridad b4/b5 | comandos/candado-grep-carpeta-src, comandos/guardia-palabra-en-regex-de-grep, comandos/candado-y-codigo-de-salida | nueva (unificar) | RO comandos.md vía carril reglas; factory | 05-revisor-seguridad-bloque4:2, bloque5:3; 08-auditor-ciego:3 |
| redactor RF-45 3 y 4 | factory/redactor-sin-consola, factory/fa137-grep-recursivo-sin-exclude | nuevas | buzón/FB (factory); sin RO local | 01-redactor-spec-RF-45:3-4 |
| redactor RF-45 2, RF-49 2, probador b6, constructor b6 2, aprobador b6 1 | tests/textos-tal-cual-dos-fuentes (+ tests/tal-cual-contra-documento-entero, tests/conteo-de-textos-distinto-a-la-spec, probador/conteo-exacto-en-prueba-de-literales) | nueva (unificar) | RO tests o stack-app (≥2 vueltas de tropiezo, 5 capturas); proyecto | 01-redactor-spec-RF-49:2; 02-probador-rojo-bloque6:0; 03-constructor-bloque6:2 |
| constructor b1 2, b7 2 | entorno/next-public-literal, next/variable-publica-resuelta-en-modulo | nueva (unificar) | skill stack-app (1 línea); nextjs | 03-constructor-bloque1:2; bloque7:2 |
| revisor-ui b1/b6, aprobador b1 | ui/captura-375-pendiente, ui/sin-capturas-revision-codigo | nueva | bitácora; pregunta si el robot debe sacar capturas | 05-revisor-ui-bloque1:0; 06-aprobador-bloque1:1 |
| seguridad b3/b7, b6 1 | spec/base-por-ambiente-un-solo-origen, ui/href-desde-variable-publica-sin-validar-esquema, ui/url-de-iframe-valida-en-la-funcion | nuevas | issue pedido aprendizaje-a-codigo (validar esquema del href) | 05-revisor-seguridad-bloque7:1 |
| decisiones de producto (INT-1 0-2, RF-45 0, RF-46 1, RF-47 0-1, RF-48 0-1, RF-49 0, RN-17 0, seguridad b6 2) | spec/* (texto-boton-video, destino-prueba-gratis, encabezado-oferta-escritura, reserva-sin-lead, etapa-venta-calificado, legal-sin-proveedor-de-embed, etc.) | nuevas | Dudas para Sergio / issue decision-de-producto, una línea cada una | 01-redactor-spec-*:0 |
| 00-recepcion, riesgo 2, resto de lecciones/hallazgos (b4 RPC, upsert reabre cita, html correo, etc.) | spec/publico-escritura (dato falso), demás | nuevas | bitácora (1 entrada agrupada); skill stack-app arreglar fila publico.ts | 00-recepcion:0; 05-revisor-seguridad-bloque4:1 |

## Sin ítems / sin firma
05-revisor-ux-bloque3, bloque5: `observacion` sin firma ni texto (se salta). Resto sin ítems.

## lecturas.no_encontrado (→ corrección de índice o tema + pregunta de batería)
- publico.ts sin claves de escritura aunque stack-app las nombra (00-recepcion).
- Ningún ADR de la tanda B; no hay reglas de servidor en docs/brain/reglas (seguridad b4).
- riesgo.mjs no cubre supabase/migrations (07-revisor-riesgo); sin capturas 375 px (ui b1, b6, aprobador b1).
- Texto literal de recordatorios y cuerpo de «Demo cancelada» sin fuente (RF-48).
