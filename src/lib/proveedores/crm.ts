/**
 * Interfaz del CRM (Spec RF-43, diseño docs/embudo-escritura/01-diseno-construccion.md §5).
 * Solo servidor. La herramienta se elige con CRM_PROVEEDOR (ver elegir.ts) y se usa solo por su adaptador.
 */
import type { LeadRow } from "@/lib/supabase";

/** Valores de `leads.etapa_venta` (Spec RF-42), en el orden del embudo. */
export const ETAPAS_VENTA = [
  "lead",
  "calificado",
  "demo_agendada",
  "demo_hecha",
  "prueba",
  "cliente",
  "perdido",
] as const;

export type EtapaVenta = (typeof ETAPAS_VENTA)[number];

/** Etiqueta del único pipeline de la oferta en el CRM (Spec §6.1). */
export const PIPELINE_ESCRITURA = "Escritura en un clic";

/**
 * Etapa de venta ↔ etiqueta de la etapa del pipeline (Spec §6.1). `calificado` no es etapa del pipeline:
 * con ella no se crea ni se mueve un negocio.
 */
export const ETIQUETA_ETAPA: Record<EtapaVenta, string | null> = {
  lead: "Lead",
  calificado: null,
  demo_agendada: "Demo agendada",
  demo_hecha: "Demo hecha",
  prueba: "Prueba",
  cliente: "Cliente",
  perdido: "Perdido",
};

/**
 * El CRM todavía no tiene el pipeline de la oferta o la etapa que se le pide (lo crea el responsable a mano, Spec §6.1):
 * es configuración ausente, no un fallo de entrega. La cola la trata como la falta de token (RN-16): la salida espera
 * `pendiente` sin gastar intentos, para que ninguna demo agendada antes de esa sesión quede `fallida` para siempre.
 */
export class CrmSinPipeline extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "CrmSinPipeline";
  }
}

export interface NegocioModificado {
  idExterno: string;
  etapa: EtapaVenta;
  email: string;
}

/**
 * El estado de la secuencia S1 de un contacto tal como lo guardaba el CRM antes de RF-61, ya validado: solo valores que
 * son opción, fechas en ISO 8601 y el email en minúsculas. Lo copia a `leads` una sola vez la salida
 * `importar_estado_s1` (Respuesta RF-61 · P1).
 */
export interface EstadoCorreoS1 {
  email: string;
  paso: number | null;
  estado: string;
  ultimoEnvio: string | null;
  ultimaApertura: string | null;
  ultimoClic: string | null;
  clics: number | null;
  agendoDesde: string | null;
  interes: string | null;
}

export interface ProveedorCrm {
  upsertContacto(lead: LeadRow): Promise<{ idExterno: string }>;
  crearNegocio(lead: LeadRow, etapa: EtapaVenta): Promise<{ idExterno: string }>;
  moverNegocio(idExterno: string, etapa: EtapaVenta): Promise<void>;
  negociosModificadosDesde(desde: Date): Promise<NegocioModificado[]>;
  /**
   * Opcional: el estado de S1 que el CRM guardaba (RF-61). Un CRM que no lo tiene no lo ofrece, y la salida
   * `importar_estado_s1` espera `pendiente` sin gastar intentos.
   */
  estadoCorreoS1?(): Promise<EstadoCorreoS1[]>;
  /**
   * Opcional: las de `nombres` que no existen como propiedad de contacto en el CRM, en el orden recibido (RF-94). Solo
   * lee. Rechaza si el CRM no responde, con un error que no trae el token. Un CRM que no lo ofrece deja la salud en
   * `no_verificable`.
   */
  propiedadesFaltantes?(nombres: readonly string[]): Promise<string[]>;
}
