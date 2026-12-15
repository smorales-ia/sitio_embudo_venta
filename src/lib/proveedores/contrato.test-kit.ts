/**
 * Batería de contrato del CRM (Spec RF-43): todo adaptador de ProveedorCrm la pasa con `fetch` simulado.
 * No es un archivo de prueba por sí solo (vitest no lo corre): la llama el test de cada adaptador con
 * `probarContratoCrm("<nombre>", fabricar)`, donde `fabricar("arriba")` da un adaptador con la herramienta respondiendo
 * bien y `fabricar("caido")` uno con la herramienta caída. Datos inventados; no nombra ninguna herramienta.
 */
import { describe, expect, it } from "vitest";
import type { LeadRow } from "@/lib/supabase";
import { ETAPAS_VENTA, type ProveedorCrm } from "@/lib/proveedores/crm";

export type EscenarioContrato = "arriba" | "caido";

const FILA_CONTRATO: LeadRow = {
  email: "contrato@estudio.cl",
  nombre: "Persona Contrato",
  empresa: "Estudio Contrato",
  paso_embudo: "contacto",
  oferta: "escritura",
  etapa_venta: "demo_agendada",
};

const idNoVacio = (r: { idExterno: string }) => {
  expect(typeof r.idExterno).toBe("string");
  expect(r.idExterno.length).toBeGreaterThan(0);
};

export function probarContratoCrm(nombre: string, fabricar: (escenario: EscenarioContrato) => ProveedorCrm): void {
  describe(`contrato CRM · ${nombre}`, () => {
    it("upsertContacto devuelve un idExterno no vacío", async () => {
      idNoVacio(await fabricar("arriba").upsertContacto(FILA_CONTRATO));
    });

    it("crearNegocio devuelve un idExterno no vacío", async () => {
      idNoVacio(await fabricar("arriba").crearNegocio(FILA_CONTRATO, "demo_agendada"));
    });

    it("moverNegocio resuelve", async () => {
      const crm = fabricar("arriba");
      const { idExterno } = await crm.crearNegocio(FILA_CONTRATO, "demo_agendada");
      await expect(crm.moverNegocio(idExterno, "prueba")).resolves.toBeUndefined();
    });

    it("negociosModificadosDesde devuelve al menos un negocio con etapa de ETAPAS_VENTA y email", async () => {
      const negocios = await fabricar("arriba").negociosModificadosDesde(new Date("2026-01-01T00:00:00.000Z"));
      expect(negocios.length).toBeGreaterThan(0);
      for (const negocio of negocios) {
        expect(negocio.idExterno.length).toBeGreaterThan(0);
        expect(ETAPAS_VENTA).toContain(negocio.etapa);
        expect(negocio.email).toContain("@");
      }
    });

    it("con el servicio caído los cuatro métodos rechazan", async () => {
      const crm = fabricar("caido");
      await expect(crm.upsertContacto(FILA_CONTRATO)).rejects.toBeInstanceOf(Error);
      await expect(crm.crearNegocio(FILA_CONTRATO, "demo_agendada")).rejects.toBeInstanceOf(Error);
      await expect(crm.moverNegocio("1", "prueba")).rejects.toBeInstanceOf(Error);
      await expect(crm.negociosModificadosDesde(new Date("2026-01-01T00:00:00.000Z"))).rejects.toBeInstanceOf(Error);
    });
  });
}
