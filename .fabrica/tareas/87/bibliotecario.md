# Bibliotecario · tarea #87 (borrador para el barrido, no decisión · rehecho con las 12 capturas)

Copia (`es_fabrica: false`): lo de alcance `factory` va al buzón de salida, nunca a RO, skill ni manifiesto.
Registro (solo lectura): solo existen `factory/medir-premisa-antes-de-construir` y `spec/skills-atrasadas` (RO-01); el resto es nuevo.

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| recepcion-01 | spec/estado-desfasado | no (vecina `spec/estado-rf-al-construir`) | alcance proyecto: RO en `docs/brain/reglas/spec.md` (carril reglas) si el barrido la une a la firma vecina; issue pedido `aprendizaje-a-codigo` | 00-recepcion.json |
| redactor-spec-01 | spec/estado-construido-dev-main | no | issue pedido `decision-de-producto` (¿estado «construido en dev»?) | 01-redactor-spec.json |
| redactor-spec-02 | brain/skills-aun-no-existe-desfasado | alias de `spec/skills-atrasadas` | fuga de RO-01: solo suma ocurrencia | 01-redactor-spec.json |
| redactor-spec-03 | spec/rf45-tramo-12-ver-el-video | no | issue `decision-de-producto` | 01-redactor-spec.json |
| redactor-spec-04 | spec/rn17-enlace-videos-404 | no | issue `decision-de-producto` | 01-redactor-spec.json |
| redactor-spec-05 | factory/recepcion-premisa-sin-medir | alias de `factory/medir-premisa-antes-de-construir` | suma ocurrencia; sin síntoma, no viaja | 01-redactor-spec.json |
| redactor-spec-06 | spec/medicion-rama-sin-git | no | captura (sin síntoma/causa/prevención) | 01-redactor-spec.json |
| constructor-01, revisor-codigo-01 | factory/medir-premisa-antes-de-construir | sí | `regla_aplicada` FA-48: cuenta como cita | 03-constructor:item 1; 05-revisor-codigo |
| constructor-02 | factory/criterio-por-diff-con-base-ya-cambiada | no | buzón (completa); alias de aprobador-01 y auditor-03 | 03-constructor-vuelta1.json |
| aprobador-01 | factory/criterio-diff-con-trabajo-ya-integrado | no | buzón (completa); misma lección que la anterior | 06-aprobador-vuelta1.json |
| auditor-03 | spec/criterio-mide-diff-no-estado | no | alias de las dos anteriores; sin síntoma, no viaja solo | 08-auditor-ciego.json |
| auditor-01, auditor-02 | factory/premisa-ya-cumplida-en-integracion | no | buzón (auditor-01 completa); auditor-02 sin prevención | 08-auditor-ciego.json |
| auditor-04 | factory/carril-cuenta-informes-fabrica | no | captura: sin causa_raiz, no se envía | 08-auditor-ciego.json |
| revisor-seguridad-01 | secretos/diff-vacio-solo-informes | no | buzón (completa) | 05-revisor-seguridad-vuelta1.json |
| revisor-seguridad-02 | secretos/barrido-lineas-agregadas | no | captura (sin detalle) | 05-revisor-seguridad-vuelta1.json |
| revisor-seguridad-03 | factory/gate-fecha-redondeada | no | buzón (completa) + `check_ci` es de la fábrica | 05-revisor-seguridad-vuelta1.json |
| revisor-riesgo-01 | factory/riesgo-sobre-diff-real | no | buzón (completa) | 07-revisor-riesgo.json |
| director-01 (cierre) | desbloqueo/cambio-ya-en-integracion | no | buzón; sin síntoma/causa/prevención, queda en captura | 09-director-cierre.json |
| director-01 (retoma) | desbloqueo/verificar-todos-los-criterios | no | buzón (completa) | 09-director-retoma.json |
| director-01 (bloqueo) | candado/spec-ruta-fija-sin-camino | no | captura: sin síntoma/causa/prevención | 09-director.json |

Costo alto: dos bloqueos por el candado de la Spec y 7 etapas con diff vacío; varias firmas `factory/*` (diff vacío, premisa ya cumplida) son la misma lección: el barrido puede unirlas en una sola.

## Capturas inválidas (se saltan)
- `09-director.json` y `09-director-retoma.json`: `destino_sugerido` fuera del enum (`issue-fabrica`; `check_ci` también en revisor-seguridad-03 y otros: verificar contra el esquema). Se leyeron igual como borrador.

## lecturas.no_encontrado
- 00-recepcion y 01-redactor-spec: ¿qué estado lleva en la Spec lo construido en dev que no está en main? Solo la línea 18 ⇒ corrección de `docs/brain/INDICE.md` (fila Spec) + pregunta para `bateria-ciega.json` (`ambito: spec`), carril reglas.
- 08-auditor-ciego: veredicto con diff vacío por cambio ya integrado: no escrito en `referencia.md` ni en la plantilla de auditoría (lección de fábrica).

Números (vueltas, relanzados, modelo): `recolectar-senales.mjs tarea 87`.
