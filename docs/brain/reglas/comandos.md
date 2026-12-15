# Reglas de comandos del proyecto

- Dependencias con el lockfile congelado: `pnpm install --frozen-lockfile` (Node 22 de `.nvmrc`, pnpm de `packageManager`).
- Verificar como el gate, en este orden: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:hooks`,
  `pnpm brain:check`, `pnpm spec:check` y `pnpm build`.
- Si cambia la Spec, regenerar el mapa en el mismo commit: `pnpm spec:mapa`.
- Nunca leer `.env*` ni imprimir una variable de entorno; nunca llamar a HubSpot, Calendly, Meta, Brevo o n8n reales.
