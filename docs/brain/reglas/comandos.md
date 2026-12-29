# Reglas de comandos del proyecto

- Dependencias con el lockfile congelado: `pnpm install --frozen-lockfile` (Node 22 de `.nvmrc`, pnpm de `packageManager`).
- Verificar como el gate, en este orden: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:hooks`,
  `pnpm brain:check`, `pnpm spec:check` y `pnpm build`.
- Si cambia la Spec, regenerar el mapa en el mismo commit: `pnpm spec:mapa`.
- **En Windows, generar ese mapa con la Spec en LF.** El sha que guarda `spec-mapa.md` se calcula sobre los bytes
  crudos del archivo de la Spec, y `core.autocrlf` es true: en el disco queda en CRLF y en el repositorio en LF, así
  que los dos shas no son el mismo. El síntoma engaña y va en las dos direcciones: `pnpm spec:check` da verde en el
  PC y el gate dice «spec-mapa.md quedó viejo», o al revés. Antes de `pnpm spec:mapa`, dejar la Spec en LF en el
  disco (leerla en binario, cambiar `\r\n` por `\n`, escribirla); el repositorio no cambia, porque git ya la guarda
  en LF. Después, `pnpm spec:check` tiene que dar verde y `spec-mapa.md` tiene que quedar sin ningún `\r\n`.
  Nos costó una vuelta de gate al menos dos veces: el commit `85dcaff` (28-nov-2026) y el PR #139 (29-dic-2026).
- Nunca leer `.env*` ni imprimir una variable de entorno; nunca llamar a HubSpot, Calendly, Meta, Brevo o n8n reales.
- Para ver una ruta servida de verdad (el gate y el auditor ciego lo hacen), `pnpm build` y después `pnpm start` en
  segundo plano. **Apagarlo por PID, nunca con `pkill -f "next start"`:** Next 16 renombra el proceso a `next-server`,
  así que ese patrón no calza y el servidor queda vivo ocupando el puerto. Se guarda el PID al lanzarlo y se le manda
  `kill` a él y a su padre; después, `pgrep -f next-server` debe salir vacío. Lo descubrieron el `probador-gate` y el
  `auditor-ciego` de la reparación de #74 (19-dic-2026), los dos por separado.
- Elegir el puerto antes de servir, no suponer que el 3000 está libre: `node -e "const s=require('net').createServer();
  s.listen(0,()=>{console.log(s.address().port);s.close()})"` y pasar ese número con `-p`. Así dos agentes de la misma
  sesión no chocan.
