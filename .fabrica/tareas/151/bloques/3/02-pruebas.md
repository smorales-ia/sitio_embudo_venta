# Pruebas · tarea 151 · bloque 3/4 · RN-25 · vuelta 0

## Casos

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/correos/frecuencia.test.ts` | `RN-25 · C1 · 2 días corridos desde el último correo de marketing` | `Cannot find package '@/lib/correos/frecuencia'` (módulo que la spec crea) |
| C2 | `src/lib/correos/secuencia-diagnostico.test.ts` | `RN-25 · C2 · nunca dos correos de marketing con menos de 2 días` | `expected [ …, … ] to have a length of 1 but got 2` (Ana recibe `s1-e1`) |
| C3 | `src/lib/correos/secuencia-diagnostico.test.ts` | `RN-25 · C3 · un recordatorio no desplaza un correo` | ya pasa: guarda de lo que no debe cambiar |
| C4 | `src/lib/correos/secuencia-escritura.test.ts` | `RN-25 · C4 · la entrada a SE también espera 2 días desde el último correo` | sobra `secuencia:…-000000000001:se-e1` (la entrada no mira el último envío) |
| C5 | `src/lib/correos/secuencia-diagnostico.test.ts` | `RN-25 · C5 · los mínimos de RN-10 siguen valiendo` | ya pasa: guarda |
| C6 | `src/lib/correos/secuencia-diagnostico.test.ts` | `RN-25 · C6 · el horario hábil de RN-11 sigue valiendo` | ya pasa: guarda (con gemelo en día hábil) |

- C2 se barre con `correo_secuencia` nulo y `s1`; C4, con nulo, `s3`, `s4` y `ninguna`.
- C1 no fija el nombre de la constante (la spec no lo da): pide que el módulo exporte algún valor `172_800_000`.
- Firma que usan las pruebas: `puedeRecibirMarketing(envios: Array<string | null>, ahora: Date): boolean`.

## Comando y resumen

`pnpm exec vitest run src/lib/correos/frecuencia.test.ts src/lib/correos/secuencia-diagnostico.test.ts src/lib/correos/secuencia-escritura.test.ts`

- Archivos: 3 fallidos (uno por el módulo que falta). Casos: 44 pasados, 2 fallidos (C2 y C4). C1 no llega a correr.
- `pnpm typecheck`: un solo error, `frecuencia.test.ts(2,29): TS2307` (el módulo que falta).
- `pnpm exec eslint src/lib/correos`: 0 errores; 2 avisos que no vienen de estos casos.

## Sin caso de vitest

- **C7:** se verifica con los tres `grep` de la spec y con `pnpm vitest run src/lib/recordatorios.test.ts src/lib/avisos.test.ts src/lib/correos/secuencia-escritura.test.ts`. Es una búsqueda sobre el código fuente, no un comportamiento. El constructor tiene que cumplir (b): `MINIMO_ENTRE_CORREOS_MS` no puede quedar en `secuencia-escritura.ts`.

## Candado

- `src/lib/correos/frecuencia.test.ts` (nuevo)
- `src/lib/correos/secuencia-diagnostico.test.ts`
- `src/lib/correos/secuencia-escritura.test.ts`
