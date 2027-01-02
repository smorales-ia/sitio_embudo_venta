# Réplica autónoma del embudo (Spec §7) · servicio «replica» del ambiente dev de Railway, proyecto «embudo-iapro».
# Versión fija, nunca «latest» (como infra/n8n/pruebas/Dockerfile): subir de versión = cambiar esta línea en un PR.
# Node 22.18 o posterior ejecuta un .ts sin compilar. Sin instalar paquetes de npm: el runner no tiene dependencias.
FROM node:22.24.0-bookworm-slim

# Chromium para manejar la pantalla por CDP; las fuentes, para que las imágenes de cada paso se lean.
RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium fonts-liberation \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
# Solo la carpeta de la réplica; lo que importe de src/ lo suma el bloque que lo use.
COPY replica/ replica/

USER node
CMD ["node", "replica/runner.mjs"]
