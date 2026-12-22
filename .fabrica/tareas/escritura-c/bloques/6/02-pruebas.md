# Pruebas · bloque 6/6 · integración (INT-1)

Todo el bloque cae en un solo archivo nuevo. La tanda ya está construida (bloques 1 a 5), así que las pruebas no
nacen en rojo: son de integración sobre código existente y corren **en verde** (ver «Observaciones»).

## Cn → test → caso

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/integracion-seguimiento.test.ts` | `INT-1 · C1 · el lead recorre las etapas y los correos de la tanda` | pasa (nada que falte) |
| C2 | idem | `INT-1 · C2 · lo que vuelve del CRM avanza pero nunca retrocede ni rebota al CRM` | pasa |
| C3 | idem | `INT-1 · C3 · los cinco correos salen armados y etiquetados para Brevo` | pasa |
| C4 | idem | `INT-1 · C4 · el negocio del CRM se crea una sola vez` | pasa |
| C5 | idem | `INT-1 · C5 · del correo a la agenda y del pie a la baja` | pasa |
| C6 | idem | `INT-1 · C6 · cada puerta exige su credencial y cada token su uso` | pasa |
| C7 | idem | `INT-1 · C7 · el clic se mide, la baja saca al lead y nada se escribe dos veces` | pasa |
| C8 | idem | `INT-1 · C8 · con el CRM o Supabase caídos nadie se queda sin avanzar` | pasa |

## Comandos y resumen

- `pnpm exec vitest run src/lib/integracion-seguimiento.test.ts` → 8 pasados / 0 fallidos.
- Red de seguridad de C9: `pnpm exec vitest run src/lib/integracion-seguimiento.test.ts src/lib/integracion-cerebro.test.ts src/lib/integracion-escritura.test.ts src/lib/n8n-sin-negocio.test.ts src/lib/email src/lib/correos src/lib/etapas.test.ts src/lib/crm-etapas.test.ts src/lib/salidas.test.ts src/lib/calendly-webhook.test.ts` → 13 archivos, 214 pasados / 0 fallidos.
- `pnpm typecheck` → sin errores. `pnpm exec eslint` del archivo → sin avisos.
- `git diff origin/dev...HEAD -- src/lib/email/secuencia.ts src/content/email-s1.ts`: 7 líneas agregadas en `email-s1.ts`, ninguna eliminada.

## Cn sin test en vitest

- **C9**: es la corrida conjunta y el diff, no un caso. Se verifica con los dos comandos de arriba (ya corridos).

## Observaciones (para el director y el revisor)

1. **C1 «exactamente tres claves» vs. los avisos de la demo.** La reserva de Calendly de la oferta también encola
   `aviso_cita:prospecto:<INV>` (RF-48, tanda B). El test afirma las tres claves de la tanda
   (`secuencia:<id>:se-e1`, `negocio:<id>`, `secuencia:<id>:se-e4`) excluyendo los avisos y la copia `crm:` del
   trigger, y afirma aparte que el aviso existe. Es una imprecisión del texto de la spec, no del código.
2. **C7 evento `unsubscribed` sin `email`.** El esquema de `manejarEventoBrevo` exige `email`, y sin él el evento se
   descarta. El test manda el evento con `email` (como Brevo realmente lo manda).
3. **Modelo en memoria:** simula los triggers `leads_evento_cambio` y `leads_crm_cambio` (S6) y los filtros anidados
   `or=(and(...),...)` de la secuencia. Si la base real se separara del modelo, manda la migración.
4. **C6** exige 401 también en las dos llamadas de Brevo y 400 (≥ 400) en la baja con token de otro uso.
5. Gemelos de presencia: C1 (aviso encolado), C6 (cada puerta con su credencial sí trabaja), C7 (sin la baja, el 25
   saldría `se-e5`: se mira sobre una foto del estado y se deshace).

## Candado (el constructor no puede editarlos)

- `src/lib/integracion-seguimiento.test.ts`
