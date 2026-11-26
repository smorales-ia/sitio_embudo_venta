/**
 * Datos legales de la empresa que reemplazan los {{tokens}} de content/legal/*.md.
 * El RUT no se publica por decisión del dueño (25/11/2026); la política identifica al responsable
 * por razón social, domicilio y correo.
 */
export const empresa = {
  razonSocial: "iapro SpA",
  rut: "",
  domicilio: "San Martín 70, oficina 4, Concepción, Chile",
  emailPrivacidad: "contacto@iapro.cl",
  fechaActualizacion: "25 de noviembre de 2026",
} as const;

export type DatosEmpresa = Record<keyof typeof empresa, string>;
