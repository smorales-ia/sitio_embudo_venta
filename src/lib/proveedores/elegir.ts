/**
 * Elección de la herramienta de cada tipo por variable del servidor (Spec RF-43 y RNF-07; no son secretas).
 * Fuera de esta carpeta nadie lee estas variables ni importa un adaptador concreto (Spec RNF-08).
 */
import type { ProveedorCrm } from "@/lib/proveedores/crm";
import { crearProveedorCrmHubspot } from "@/lib/proveedores/hubspot-crm";

export type TipoProveedor = "crm" | "correo" | "social" | "agenda";

/** Valor que apaga un tipo: la app no le manda nada a ninguna herramienta de ese tipo. */
export const NINGUNO = "ninguno";

const VARIABLE: Record<TipoProveedor, string> = {
  crm: "CRM_PROVEEDOR",
  correo: "CORREO_PROVEEDOR",
  social: "SOCIAL_PROVEEDOR",
  agenda: "AGENDA_PROVEEDOR",
};

const POR_DEFECTO: Record<TipoProveedor, string> = {
  crm: "hubspot",
  correo: "brevo",
  social: "meta",
  agenda: "calendly",
};

type Entorno = Record<string, string | undefined>;

/** Nombre de la herramienta elegida: el de la variable (sin espacios, en minúsculas) o el de por defecto si falta o está vacía. */
export function elegirProveedor(tipo: TipoProveedor, env: Entorno): string {
  const valor = env[VARIABLE[tipo]]?.trim().toLowerCase();
  return valor ? valor : POR_DEFECTO[tipo];
}

export interface DependenciasCrm {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  /** Para dejar rastro de una configuración rota (herramienta con adaptador y sin su token). Sin logger no se registra nada. */
  logger?: Pick<Console, "error">;
}

/**
 * Adaptador del CRM elegido, o `null` si no hay que mandarle nada: con `ninguno`, con un nombre que todavía no tiene
 * adaptador y también con `hubspot` sin su token configurado (la salida queda en la cola sin perderse, en vez de
 * gastar sus intentos por una configuración ausente; Supabase sigue siendo la fuente principal).
 *
 * Con `ninguno` el silencio es una decisión y no se registra nada; con la herramienta elegida sin su token sí queda el
 * log `crm_sin_token`, que nombra solo la herramienta: nunca el token ni un dato de la persona.
 */
export function crearProveedorCrm(env: Entorno, deps: DependenciasCrm = {}): ProveedorCrm | null {
  const nombre = elegirProveedor("crm", env);
  if (nombre === "hubspot") {
    const token = env.HUBSPOT_TOKEN?.trim() ?? "";
    if (!token) {
      // Mismo criterio que un nombre sin adaptador: sin token no se le manda nada al CRM, pero queda constancia.
      deps.logger?.error(JSON.stringify({ evento: "crm_sin_token", proveedor: nombre }));
      return null;
    }
    return crearProveedorCrmHubspot({
      token,
      fetchImpl: deps.fetchImpl,
      sleep: deps.sleep,
    });
  }
  return null;
}
