/**
 * Datos legales de la empresa que reemplazan los {{tokens}} de content/legal/*.md.
 * Pendientes: los entrega el dueño (ley 21.719 exige identificar al responsable).
 */
export const empresa = {
  razonSocial: "[POR COMPLETAR]",
  rut: "[POR COMPLETAR]",
  domicilio: "[POR COMPLETAR]",
  emailPrivacidad: "[POR COMPLETAR]",
  fechaActualizacion: "25 de noviembre de 2026",
} as const;

export type DatosEmpresa = Record<keyof typeof empresa, string>;
