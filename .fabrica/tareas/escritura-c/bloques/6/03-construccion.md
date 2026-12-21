# Construcción · tarea escritura-c · bloque 6/6 (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | El único archivo de §4 de la spec es `src/lib/integracion-seguimiento.test.ts`, que está en la lista «Candado» de `02-pruebas.md`: lo escribió `probador-rojo` (commit `f734575`). La spec §3 NO prohíbe cualquier comportamiento nuevo y prohíbe tocar `src/lib/salidas.ts`, `src/lib/correos/secuencia-escritura.ts`, `src/lib/crm-etapas.ts`, `src/lib/etapas.ts`, `src/lib/email/rutas.ts`, `src/app/api/**`, `src/content/**`, `supabase/migrations/**`, `n8n/**` y los dos tests de integración de las tandas A y B. Como los ocho casos ya pasan con lo construido en los bloques 1 a 5, el mínimo para poner en verde la etapa 2 y cumplir C1..C9 es **cero cambios de código**: esta vuelta es verificación. |

## Criterios → test que lo cubre
Todos verdes con `pnpm exec vitest run src/lib/integracion-seguimiento.test.ts` (1 archivo, **8 pasados / 0 fallidos**):

- C1 → `src/lib/integracion-seguimiento.test.ts` › «INT-1 · C1 · el lead recorre las etapas y los correos de la tanda»
- C2 → idem › «INT-1 · C2 · lo que vuelve del CRM avanza pero nunca retrocede ni rebota al CRM»
- C3 → idem › «INT-1 · C3 · los cinco correos salen armados y etiquetados para Brevo»
- C4 → idem › «INT-1 · C4 · el negocio del CRM se crea una sola vez»
- C5 → idem › «INT-1 · C5 · del correo a la agenda y del pie a la baja»
- C6 → idem › «INT-1 · C6 · cada puerta exige su credencial y cada token su uso»
- C7 → idem › «INT-1 · C7 · el clic se mide, la baja saca al lead y nada se escribe dos veces»
- C8 → idem › «INT-1 · C8 · con el CRM o Supabase caídos nadie se queda sin avanzar»
- C9 → los dos comandos exactos de la spec, corridos en esta vuelta:
  - `pnpm exec vitest run src/lib/integracion-seguimiento.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/email src/lib/correos src/lib/etapas.test.ts src/lib/crm-etapas.test.ts src/lib/salidas.test.ts src/lib/calendly-webhook.test.ts` → **13 archivos, 214 pasados / 0 fallidos**.
  - `git diff origin/dev...HEAD -- 'src/lib/email/secuencia.ts' 'src/content/email-s1.ts' ':(exclude).fabrica'` → un solo bloque, **7 líneas agregadas y ninguna eliminada** (`src/content/email-s1.ts`: un `export {}` de los ayudantes de armado que reutiliza `email-escritura.ts`; `src/lib/email/secuencia.ts` no aparece en el diff). La secuencia S1 del Diagnóstico no cambió.

Verificaciones adicionales de esta vuelta: `pnpm typecheck` sin errores · `pnpm exec eslint src/lib/integracion-seguimiento.test.ts` sin avisos (salida 0) · `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/escritura-c/01-spec.md` → «SIN PLANTILLAS · la rama no toca copias de valores de producción» (salida 0, CE4 no aplica como dice §5).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: es la vuelta 1 del bloque; `06-aprobacion.json` de este bloque todavía no existe.

## Desvíos
- **Ninguno en el código.** El bloque cierra sin tocar un archivo de producto, que es exactamente lo que pide §3 («No agrega comportamiento: une y verifica») y lo que permite el candado.
- Tres lecturas del texto de la spec que el test resuelve y conviene que el aprobador confirme (las tres ya las anotó `02-pruebas.md` en «Observaciones»; las contrasté contra el archivo en disco y contra el código, y me parecen correctas):
  1. **C1 «las salidas … son exactamente las claves `secuencia:<id>:se-e1`, `negocio:<id>` y `secuencia:<id>:se-e4`».** La reserva de Calendly de la oferta también encola `aviso_cita:prospecto:<INV>` (RF-48, tanda B) y el trigger `leads_crm_cambio` encola su copia `crm:<id>:<µs>` (RF-42). El test afirma las tres claves **de la tanda** con un filtro explícito (`clavesDeLaTanda`, líneas 483-484) y afirma aparte que el aviso existe (línea 574). Es una imprecisión del texto de la spec, no del código: lo que la spec quiere medir —que la app no encola nada de más ni de menos— queda medido.
  2. **C7, el evento `unsubscribed` sin `email`.** La spec escribe el evento como `{"event":"unsubscribed","tags":["se-e4"]}`; el esquema zod de `manejarEventoBrevo` exige `email` (sin él, el evento se descarta y no habría baja que medir). El test lo manda con `email`, que es como Brevo lo manda de verdad (línea 814).
  3. **C6, la baja con el token del uso `agendar`.** La spec pide que «no deje ningún `PATCH`»; el test además fija la forma del rechazo como `status >= 400` (línea 741) en vez de un código exacto, porque la spec no lo nombra. Lo sustantivo (ningún `PATCH` a `leads`, ningún `consentimiento_marketing` cambiado, ninguna llamada a Supabase ni al CRM) sí está afirmado con igualdad estricta (líneas 742-748).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Los ocho casos leen el estado final además de la respuesta HTTP, cuentan las escrituras a Supabase por tabla y método, y traen gemelos de presencia donde la afirmación es negativa (C1 el aviso encolado; C6 cada puerta trabajando con su credencial; C7 el `se-e5` que sí saldría sin la baja, sobre una foto del estado que se deshace). `afterEach` falla el caso si el modelo recibió una ruta, un filtro o un host que no simula (`fallosDelModelo`, líneas 308-311) y `afterAll` revisa que ninguna llamada haya ido a `api.brevo.com`, `api.hubapi.com` ni `graph.facebook.com` (línea 315), así que un verde falso por una llamada no modelada no pasaría inadvertido.

## Notas fuera de alcance (FA-128 · no las apliqué)
- La columna «Estado» de RF-51, RF-52, RN-18, RF-53, RN-19 y RN-20 en `docs/_md/` sigue sin marcar como construido, y el mapa sin regenerar: la propia spec lo deja fuera (§8) y lo manda a la Tanda E.
- Las dos migraciones de la tanda (RF-51 y RN-20) siguen sin aplicar en el proyecto `embudo-iapro` de producción (§6 S7): es paso del responsable (RO-02) antes de que esto corra en `main`, junto con crear el pipeline «Escritura en un clic» y sus seis etapas, e importar y publicar `embudo-crm-etapas` en el n8n **iapro · PRODUCCIÓN**.
- P1, P2 y P3 de §7 quedan como pendientes del PR: ninguna bloquea y ninguna se resuelve con código de este bloque.
