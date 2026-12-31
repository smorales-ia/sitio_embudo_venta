# Bibliotecario · tarea #151 (borrador para el barrido, no es decisión)

Capturas en `aprendizajes/` (se cita `captura:línea`, sin `.json`). Repo copia: alcance `factory`/`plataforma` va al buzón, sin propuesta. «nueva» = no está en el registro ni como alias.

| ítem | firma → ¿existe? / alias propuesto | destino propuesto (escalera) | evidencia |
|---|---|---|---|
| Columna o trigger compartido sin revisar a sus lectores (S1/SE, `lead_eventos`, vista): costó vueltas en bloques 1 y 2 | `spec/columna-compartida-entre-motores` nueva; alias: `spec/columna-compartida-sin-discriminar`, `spec/historial-con-lectores-no-revisados`, `tests/columna-compartida-sin-caso-cruzado`, `api/historial-con-filas-repetidas-por-etapa`, `datos/trigger-de-historial-cambia-sus-lectores` (ver `spec/historial-oferta-en-lead-eventos`) | bitácora + regla RO (costo alto) + buzón lo general | 06-aprobador-bloque1-vuelta2:30; 05-revisor-codigo-bloque2-vuelta1:40; 08-auditor-ciego:40 |
| Filtro que excluye de más por el paso compartido; lead reelegible | `tests/filtro-con-estado-anterior-a-la-pasada` nueva; alias: `tests/transicion-sin-segunda-pasada`, `tests/filtro-de-lectura-barre-origenes`, `tests/columna-compartida-entre-secuencias` | bitácora; issue a código si se puede probar | 05-revisor-codigo-bloque2-vuelta2:26; 05-revisor-codigo-bloque2-vuelta1:24 |
| Motor nuevo copió el tope de 50 en lecturas, no en envíos | `spec/tope-de-lectura-al-reemplazar-motor` nueva; alias `tests/tope-de-pagina-deja-filas-sin-atender` | bitácora + buzón | 06-aprobador-bloque1-vuelta2:53 |
| Columna nueva en un select antes de aplicar la migración (tolerar 42703) | `datos/select-columna-antes-de-migracion` nueva; alias `metodo/columna-nueva-antes-de-migracion` (ver `migraciones/ro-02`) | ampliar RO-02 + buzón (Supabase) | 02-probador-rojo-bloque4:23; 05-revisor-codigo-bloque4-vuelta1:28 |
| Aserciones de listas exactas fuera de la §4: gate rojo | `spec/test-existente-fuera-de-la-tabla` nueva; alias `tests/aserciones-exactas-*` (3) | bitácora + buzón (2 vueltas) | 06-aprobador-bloque1-vuelta1:38; 03-constructor-bloque1-vuelta1:29 |
| `test:hooks` pasa de 10 min | alias de `tests/test-hooks-duracion` (enviada): `gate/test-hooks-largo-en-background` | sumar ocurrencia | 04-probador-gate-vuelta2:43 |
| Skill `plataforma-datos` dice que solo `rutas.ts` escribe `iapro_email_*` (confirmado, `SKILL.md:79`) | alias de `spec/skills-atrasadas` (RO-01): `brain/skill-*` (4 firmas) | FUGA de RO-01; corregir la skill (carril reglas) | 05-revisor-seguridad-bloque1-vuelta2:71; 08-auditor-ciego:87 |
| El mapa de la Spec marca RF-61 «retirada» | `spec/mapa-estado-distinto` nueva; alias `brain/mapa-estado-rf-61` | comprobar en `dev` (PR #158); si sigue, corregir el mapa | 00-recepcion:54; 01-redactor-spec-RN-25:101 |
| Email en la URL del GET a HubSpot | alias de `api/email-en-url-hubspot` (captura): `secretos/email-en-url-hubspot` | issue pedido a código (ya es la 2.ª vez) | 05-revisor-seguridad-bloque4-vuelta1:45 |
| `security definer` y vista rehecha: mismos permisos | `plataforma-supabase/security-definer-revoke`, `…/vista-rehecha-mismos-permisos` nuevas | buzón; test posible | 05-revisor-seguridad-bloque2-vuelta1:50 |
| Riesgo: ruta borrada que usa n8n; migración pendiente con código | `factory/riesgo-ruta-borrada-con-workflow`, `…-migracion-pendiente-con-codigo` nuevas (ver `factory/riesgo-migracion-supabase`) | buzón | 07-revisor-riesgo:38; 07-revisor-riesgo:59 |
| Criterio grep de la spec choca con el test de integración | `spec/criterio-grep-vs-test-integracion` nueva; alias posible de `tanda/choque-entre-specs-hermanas` (enviada) | sumar ocurrencia o buzón | 08-auditor-ciego:63 |
| Candado niega copia temporal o `grep` sobre `src/` | alias de `comandos/candado-grep-carpeta` (enviada): `factory/candado-*` (3) | sumar ocurrencia | 05-revisor-seguridad-bloque2-vuelta2:73 |
| RO aplicadas: RO-06 (encolar antes de marcar), RO-02 (registro de migración) | `api/encolar-antes-de-marcar` → alias `api/reintento-efecto-tras-escritura-condicionante`; `spec/migracion-en-registro` → RO-02 | contar cita | 03-constructor-bloque1-vuelta1:46,62; 08-auditor-ciego:124 |
| Decisiones de producto abiertas (ventana SE desde s3/s4; boletín en RN-25) | `producto/*`, `spec/rn24-d9-d10-sin-texto`, `spec/se-ventana-desde-oferta`, `spec/boletin-cuenta-para-frecuencia` nuevas | un issue `decision-de-producto` agrupado | 01-redactor-spec-RN-25:85; (inválidas) 01-redactor-spec-RN-24:31,49 |
| Resto de ítems de capturas válidas (método, comentarios, stubs, logs, webhooks, entorno del gate) | nuevas salvo `secretos/logs-sin-datos-personales` | una entrada de bitácora agrupada o nada | 02-probador-rojo-*; 05-revisor-* |

## Capturas inválidas (25 de 56; según la regla se saltan)
- `resumen` > 200, `id` fuera de patrón o `reglas_relacionadas` con FA/DF: 01-redactor-spec (INT-1, INT-1-vuelta2, RF-61, RF-62, RN-24); 03-constructor (b1-v2, b1-v3, b2-v1, b2-v3, b3-v1, b4-v1); 05-revisor-seguridad (b1-v3, b2-v1, b2-v2, b2-v3, b4-v1); 06-aprobador (b2-v1, v2, v3, b3, b4); 09-director.
- Otras: 04-probador-gate-bloque2-vuelta1 (`lecturas` es una lista), …-bloque2-vuelta3 (falta `issue`), …-vuelta1 (`comando` suelto en un ítem).
- Ojo en el barrido: parte del contenido vale (bloque 2: 06-aprobador-bloque2-vuelta1:39 y vuelta2:33; 09-director:20 sobre INT-1, ligado a `tanda/pedido-en-integracion`). El fallo se repite: candidato a buzón (`factory`, validar la captura al escribirla).

## `lecturas.no_encontrado`
- ADR de la campaña de correo y números de issue de las tandas B/C (00-recepcion). D9 y D10 no están en el diseño de la copia (RF-62). Desde cuándo corre la ventana de 7 días de SE (RF-62, RN-24).
- Arreglo del PR #158 ausente en la copia (RF-61). Quién hace contar el boletín en RN-25. Efecto de `lead_eventos` en `embudo_metrica` (auditor). Si el email en la URL a HubSpot está aceptado (seguridad b4).
- Test ajeno a las §4 que se rompe: ¿probador-rojo puede tocarlo? (aprobador b1-v1). Prefijo de un pendiente cuando falta un caso (aprobador b2-v1).
