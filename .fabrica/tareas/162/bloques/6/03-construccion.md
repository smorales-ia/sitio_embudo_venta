# Construcción · tarea 162 · bloque 6/6 (INT-1) · vuelta 2
Estado: LISTA

## Archivos
Vuelta 2 (sobre lo de la vuelta 1, que no cambia de comportamiento):

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| replica/runner.mjs | M | Pendiente 1: en `cargadorConCota`, `antesDeEscribir` mira `sigueViva()` antes **y después** de esperar el permiso de la guardia; si la cota venció mientras la guardia leía salud y centinela, la etapa recibe un error y no sigue a su POST (Spec RF-67: NO CORRIÓ = no escribió nada). Pendiente 3: nueva función local `revisarAntesDeAbrir(args, etapas)` → `{ ok: true, kit }` o `{ ok: false, paso: "kit" \| "cotas", lineas }`, con la regla y los dos textos de kit y cotas en un solo lugar; `correr` hace `salidaDe(NO_CORRIO, lineas)` y `correrReplica` hace `antesDelNavegador(paso, lineas)` y toma el nombre del lead de `previa.kit`. Las salidas de ambas quedan iguales |
| replica/navegador.mjs | M | Pendiente 2: `pestana.enviar` solo admite las órdenes de `ORDENES_DE_LA_PESTANA` (hoy `Runtime.evaluate`, la de `ocultarPorCdp`); cualquier otra rechaza con «la pestaña no admite esa orden» sin mandar nada (falla cerrada, RNF-09). Las órdenes internas de la pestaña (Fetch.enable, Target.*, Emulation.*, Page.captureScreenshot) siguen por el `enviar` local y no cambian |

Vuelta 1 (vigente): `replica/runner.mjs` (`correrReplica`, `crearAbridor`, email en hora de Chile, `principal` con `correrReplica`), `replica/etapas.mjs` (enganches `lead`, `autorizar`, `tomarFoto`; `esEscrituraDelLead` de `barreras.mjs`), `replica/evidencia.mjs` (`guardarFoto` con `autorizar`), `replica/navegador.mjs` (`enviar` en la pestaña). El detalle está en el commit 8c8305e.

## Criterios → test que lo cubre
Todos en `replica/integracion.test.mjs` (sin cambios en esta vuelta).
- C1 → «INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta»
- C2 → «INT-1 · C2 · kit y guardia cortan antes del navegador»
- C3 → «INT-1 · C3 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador»
- C4 → «INT-1 · C4 · con el ambiente production, la corrida termina en NO CORRIÓ sin navegador ni red»
- C5 → «INT-1 · C5 · después de escribir el lead, DETENIDO y ninguna escritura más»
- C6 → «INT-1 · C6 · una barrera que falla antes del primer POST deja NO CORRIÓ»
- C7 → «INT-1 · C7 · una escritura que el filtro deja pasar enciende la marca»
- C8 → «INT-1 · C8 · la cota de cada etapa sale del registro de etapas»
- C9 → «INT-1 · C9 · una imagen limpia por paso, en orden y tras la guardia»
- C10 → «INT-1 · C10 · sin ocultar los secretos no se sube la imagen y la cadena sigue»
- C11 → «INT-1 · C11 · ningún secreto sale en el resumen, las notas ni las URL»
- C12 → «INT-1 · C12 · el navegador por omisión une Chromium, CDP y la pestaña filtrada» (usa `enviar("Runtime.evaluate", …)`: sigue en verde con la lista blanca)
- C13 → «INT-1 · C13 · ninguna prueba sale a la red real» y el `grep -cE` de la spec → `0`
- C14 → `pnpm replica:check`: `# tests 119`, `# pass 119`, `# fail 0`
- C15 → los tres comandos de la spec (sin cambios desde la vuelta 1)
- C16 → «INT-1 · C16 · la línea de comandos corre la réplica completa»

Además (vuelta 2): `pnpm typecheck` → 0; `pnpm exec eslint replica/runner.mjs replica/navegador.mjs` → 0; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/162/01-spec.md` → 0 («SIN PLANTILLAS»); `node scripts/fabrica/alcance.mjs verificar 162` → CE1, CE2, CE3 OK, carril `sin-ui`, «CUMPLE».

## Pendientes del aprobador (vuelta 2 o 3)
- [rev-codigo] runner.mjs `cargadorConCota` · `sigueViva()` tras la guardia → hecho. `grep -n -A4 'antesDeEscribir: async' replica/runner.mjs` muestra `sigueViva()` antes y después del `await contexto.antesDeEscribir(escritura)`. Comprobado además con un script aparte en el directorio temporal (no en el repo): una etapa con cota de 6 ms cuya guardia tarda 50 ms queda cortada y no llega a su escritura (`escribió tras el corte: false`). `pnpm replica:check` → `# fail 0` (119).
- [rev-seguridad] navegador.mjs `pestana.enviar` con lista blanca → hecho. `sed -n '/enviar: (metodo/,/},/p' replica/navegador.mjs` muestra la comprobación de `ORDENES_DE_LA_PESTANA` antes de `enviar(metodo, params, sesion)`. Comprobado aparte con un CDP simulado: `enviar("Fetch.disable")` rechaza con «la pestaña no admite esa orden» y manda 0 órdenes; `enviar("Runtime.evaluate")` sí pasa. C12 sigue en verde.
- [rev-codigo] runner.mjs validación duplicada de kit y cotas → hecho con `revisarAntesDeAbrir`. `grep -c 'no caben en la cota de la corrida' replica/runner.mjs` → `1`; `grep -c 'no está completo' replica/runner.mjs` → `1`; `pnpm replica:check` → `# fail 0`.

## Desvíos
- `revisarAntesDeAbrir` devuelve `{ ok: true, kit }` en vez de `null` (el pendiente lo daba como ejemplo, «p. ej.»): `correrReplica` necesita el kit para el nombre del lead, y así no se carga dos veces.

## Notas fuera de alcance (FA-128, no aplicadas)
- Los dos arreglos de esta vuelta no tienen caso propio en `replica/integracion.test.mjs` (bajo candado): va en la deuda[1] del aprobador para el probador de la tanda C.
- Si la cota vence mientras la guardia espera y la guardia responde `ok: true`, `etapas.mjs` ya encendió la marca antes de que `sigueViva()` corte (la marca se enciende al recibir el permiso). La corrida ya devolvió su resumen, así que no cambia el resultado; solo lo vería `principal` si el tope de 20 minutos vence después, y diría DETENIDO en vez de NO CORRIÓ. Propuesta para la tanda C: encender la marca después de que la etapa vuelva del permiso, no dentro de él.
- El resto de la deuda del aprobador (foto que manda valores a la página, limpiador de etapas, `fetchImpl` crudo a la guardia, `protegerFetch`, `limpiarValor`, código del manejador) no se tocó: queda como la dejó el aprobador.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
