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

export interface NegocioModificado {
  idExterno: string;
  etapa: EtapaVenta;
  email: string;
}

export interface ProveedorCrm {
  upsertContacto(lead: LeadRow): Promise<{ idExterno: string }>;
  crearNegocio(lead: LeadRow, etapa: EtapaVenta): Promise<{ idExterno: string }>;
  moverNegocio(idExterno: string, etapa: EtapaVenta): Promise<void>;
  negociosModificadosDesde(desde: Date): Promise<NegocioModificado[]>;
}
