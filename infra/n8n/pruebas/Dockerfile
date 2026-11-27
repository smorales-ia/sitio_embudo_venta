# n8n de iapro · instancia «pruebas» · ambiente dev (pruebas) de Railway, proyecto «embudo-iapro», rama dev.
# Versión fija, nunca «latest»: la misma que ya probó VProperty. Subir de versión = cambiar esta línea en un PR, primero
# en pruebas y después en prd (producción nunca estrena una versión). Variables: infra/n8n/README.md.
FROM n8nio/n8n:2.46.6

# Railway monta el volumen en /home/node/.n8n con dueño root y la imagen corre como «node»: sin esto n8n no puede
# escribir su configuración (EACCES, visto en VProperty el 7-nov-2026). Se corre como root y n8n sigue usando el volumen.
USER root
ENV N8N_USER_FOLDER=/home/node
