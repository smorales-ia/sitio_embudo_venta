# Pruebas · tarea 125 · bloque 2/3 «webhook de conversión» (RF-55 · RN-21) · vuelta 0

## Contrato que las pruebas fijan
`manejarConversion({ cuerpo, firma, secreto, secretoToken, supabase, ahora, fetchImpl, sleep, logger })` devuelve
`{ status, body }`. Se exportan además desde `src/lib/conversion.ts` las constantes de spec §4 (`TOLERANCIA_CONVERSION_S`).
`verificarFirma` recibe el opcional `toleranciaS`. Los logs son una línea JSON con `evento`; `conversion_sin_config` y
`conversion_supabase_fallido` van por `logger.error`. El `POST` a `conversiones` es la última llamada.

## Cn → test
«módulo» = `Cannot find module '@/lib/conversion'` (lo crea la spec): hoy no carga ningún caso de ese archivo.

| Cn | Archivo de test | Caso | Falla con (hoy) |
|---|---|---|---|
| RF-55 · C1 a C3 | `src/lib/conversion.test.ts` | `RF-55 · C1 · …` a `RF-55 · C3 · …` | módulo |
| RF-55 · C4 | `src/lib/firma.test.ts` | `RF-55 · C4 · la tolerancia compartida no cambia` | `expected false to be true` (299 s con `toleranciaS: 300`) |
| RF-55 · C5 a C22 | `src/lib/conversion.test.ts` | `RF-55 · C5 · …` a `RF-55 · C22 · …` (un caso por Cn) | módulo |
| RF-55 · C23 | `src/lib/correos/secuencia-escritura.test.ts` | `RF-55 · C23 · convertido saca de SE solo a un activo` | `expected null to deeply equal { cuerpo: …, soloActivo: true }` |
| RN-21 · C1 | `src/lib/enlaces-saas.test.ts` | `RN-21 · C1 · nunca el email` | pasa hoy: es guardia de lo que dejó el bloque 1 |
| RN-21 · C2 a C6 | `src/lib/conversion.test.ts` | `RN-21 · C2 · …` a `RN-21 · C6 · …` | módulo |

RF-55 · C21 además barre en un `afterEach` los logs de todos los casos del archivo (email, tokens, secretos, clave).

## Corrida
```
pnpm exec vitest run src/lib/conversion.test.ts src/lib/firma.test.ts src/lib/correos/secuencia-escritura.test.ts src/lib/enlaces-saas.test.ts
```
Resumen: 36 casos corridos, **34 pasados y 2 fallidos**; 3 archivos en rojo (`conversion.test.ts` no carga: sus 26 casos
no corren) y 1 en verde (`enlaces-saas.test.ts`).

`pnpm typecheck`: falla solo por lo que falta construir (`TS2307` en `conversion.test.ts` sin el módulo; `TS2353` en
`firma.test.ts` sin `toleranciaS`).

**Comprobación de los mocks:** con un borrador desechable en `/tmp` (fuera del repo, no es parte de la entrega),
`conversion.test.ts` dio 24 pasados y 2 fallidos (C22 y RN-21 · C2, que leen los archivos reales que aún no existen) y
`tsc` sobre ese test no dio errores. `eslint` de los 4 archivos: 0 errores (1 aviso previo, `ENLACE_AGENDA`).

## Cn sin test
- **RN-21 · C7:** mide el diff de la rama, no el código. Comando:
  `git diff --name-only origin/dev...HEAD -- 'docs/_md' 'docs/brain/spec-mapa.md' ':(exclude).fabrica'` (hoy: vacío).
- Comandos complementarios, para cuando exista el código: `grep -rn "NEXT_PUBLIC_CONVERSION" src` (RF-55 · C22, sin
  salida) y `grep -r "mercadopago\|tarjeta\|password" src/lib/enlaces-saas.ts src/lib/conversion.ts` (RN-21 · C2, sin
  salida y código 1).

## Candado (el constructor no puede editarlos)
- `src/lib/conversion.test.ts` (nuevo)
- `src/lib/firma.test.ts` (nuevo)
- `src/lib/correos/secuencia-escritura.test.ts` (solo se agregó el caso C23 y su import)
- `src/lib/enlaces-saas.test.ts` (del bloque 1; solo se agregó RN-21 · C1, como manda la spec §4)
