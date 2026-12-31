import { describe, expect, it, vi } from "vitest";
import { crearProveedorCrm, elegirProveedor } from "@/lib/proveedores/elegir";

const TIPOS = ["crm", "correo", "social", "agenda"] as const;
const POR_DEFECTO = { crm: "hubspot", correo: "brevo", social: "meta", agenda: "calendly" } as const;

describe("elegirProveedor", () => {
  it("C1 · sin variable elige la herramienta por defecto", () => {
    const vacias = { CRM_PROVEEDOR: "", CORREO_PROVEEDOR: "", SOCIAL_PROVEEDOR: "", AGENDA_PROVEEDOR: "" };
    for (const env of [{}, vacias]) {
      for (const tipo of TIPOS) {
        expect(elegirProveedor(tipo, env)).toBe(POR_DEFECTO[tipo]);
      }
    }
  });

  it("C2 · elegirProveedor devuelve ninguno cuando la variable lo dice", () => {
    const env = { CRM_PROVEEDOR: "ninguno" };
    expect(elegirProveedor("crm", env)).toBe("ninguno");
    expect(elegirProveedor("correo", env)).toBe("brevo");

    const todas = {
      CRM_PROVEEDOR: "ninguno",
      CORREO_PROVEEDOR: "ninguno",
      SOCIAL_PROVEEDOR: "ninguno",
      AGENDA_PROVEEDOR: "ninguno",
    };
    for (const tipo of TIPOS) {
      expect(elegirProveedor(tipo, todas)).toBe("ninguno");
    }
  });
});

describe("crearProveedorCrm", () => {
  it("C3 · con ninguno no hay adaptador de CRM", () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const sleep = vi.fn(async () => {});
    const sin = crearProveedorCrm({ CRM_PROVEEDOR: "ninguno", HUBSPOT_TOKEN: "pat-123" }, { fetchImpl, sleep });
    expect(sin).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();

    const con = crearProveedorCrm({ HUBSPOT_TOKEN: "pat-123" }, { fetchImpl, sleep });
    expect(con).not.toBeNull();
    expect(typeof con?.upsertContacto).toBe("function");
    expect(typeof con?.crearNegocio).toBe("function");
    expect(typeof con?.moverNegocio).toBe("function");
    expect(typeof con?.negociosModificadosDesde).toBe("function");
  });

  it("C1 · con hubspot y sin token (falta, vacío o solo espacios) no hay adaptador y no se llama a fetch", () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const sleep = vi.fn(async () => {});
    const entornos = [{}, { HUBSPOT_TOKEN: "" }, { HUBSPOT_TOKEN: "   " }, { CRM_PROVEEDOR: "hubspot", HUBSPOT_TOKEN: " \t " }];
    for (const env of entornos) {
      expect(crearProveedorCrm(env, { fetchImpl, sleep })).toBeNull();
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("C2 · con token presente sigue devolviendo el adaptador completo", () => {
    const fetchImpl = vi.fn<typeof fetch>();
    const con = crearProveedorCrm({ CRM_PROVEEDOR: "hubspot", HUBSPOT_TOKEN: " pat-123 " }, { fetchImpl });
    expect(con).not.toBeNull();
    expect(typeof con?.upsertContacto).toBe("function");
    expect(typeof con?.crearNegocio).toBe("function");
    expect(typeof con?.moverNegocio).toBe("function");
    expect(typeof con?.negociosModificadosDesde).toBe("function");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("C5 · sin token queda constancia una vez, sin el valor; con ninguno no se registra nada", () => {
    const TOKEN = "pat-de-prueba-123";
    const logger = { error: vi.fn() };
    const fetchImpl = vi.fn<typeof fetch>();

    // La herramienta elegida tiene adaptador pero le falta el token: configuración rota, queda constancia.
    expect(crearProveedorCrm({ CRM_PROVEEDOR: "hubspot" }, { fetchImpl, logger })).toBeNull();
    expect(logger.error).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(logger.error.mock.calls[0]?.[0]))).toEqual({ evento: "crm_sin_token", proveedor: "hubspot" });

    // Con `ninguno` el CRM está apagado a propósito: silencio correcto, con token y sin él.
    logger.error.mockClear();
    expect(crearProveedorCrm({ CRM_PROVEEDOR: "ninguno" }, { fetchImpl, logger })).toBeNull();
    expect(crearProveedorCrm({ CRM_PROVEEDOR: "ninguno", HUBSPOT_TOKEN: TOKEN }, { fetchImpl, logger })).toBeNull();
    expect(logger.error).not.toHaveBeenCalled();

    // Con token no hay nada que registrar, y el valor nunca aparece en un log.
    expect(crearProveedorCrm({ HUBSPOT_TOKEN: TOKEN }, { fetchImpl, logger })).not.toBeNull();
    expect(logger.error).not.toHaveBeenCalled();
    expect(logger.error.mock.calls.flat().join(" ")).not.toContain(TOKEN);

    // Sin logger no se registra nada y tampoco se rompe.
    expect(crearProveedorCrm({ CRM_PROVEEDOR: "hubspot" }, { fetchImpl })).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
