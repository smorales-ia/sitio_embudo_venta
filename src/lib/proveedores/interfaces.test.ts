import { describe, expect, it } from "vitest";
import type { Utm } from "@/lib/lead";
import type { ProveedorAgenda, Cita } from "@/lib/proveedores/agenda";
import type { CorreoArmado, ProveedorCorreo } from "@/lib/proveedores/correo";
import { ETAPAS_VENTA, type EtapaVenta, type ProveedorCrm } from "@/lib/proveedores/crm";
import type { ProveedorSocial, PublicacionVideo, RedSocial } from "@/lib/proveedores/social";

describe("interfaces de proveedores", () => {
  it("C4 · las cuatro interfaces aceptan un doble con las firmas del diseño", async () => {
    expect([...ETAPAS_VENTA]).toEqual([
      "lead",
      "calificado",
      "demo_agendada",
      "demo_hecha",
      "prueba",
      "cliente",
      "perdido",
    ]);

    const crm: ProveedorCrm = {
      upsertContacto: async () => ({ idExterno: "x" }),
      crearNegocio: async () => ({ idExterno: "x" }),
      moverNegocio: async () => {},
      negociosModificadosDesde: async () => [{ idExterno: "x", etapa: "lead", email: "a@b.cl" }],
    };
    const correo: ProveedorCorreo = { enviar: async () => ({ idExterno: "x" }) };
    const social: ProveedorSocial = {
      responderComentario: async () => ({ idExterno: "x" }),
      enviarMensaje: async () => ({ idExterno: "x" }),
      publicarVideo: async () => ({ idExterno: "x" }),
    };
    const agenda: ProveedorAgenda = {
      urlReserva: () => "https://calendly.com/x",
      leerEvento: (): Cita | null => null,
    };

    const etapa: EtapaVenta = "demo_agendada";
    const red: RedSocial = "instagram";
    const utm: Utm | null = null;
    const armado: CorreoArmado = { destinatario: "a@b.cl", asunto: "a", html: "<p>a</p>", texto: "a", cabeceras: {} };
    const video: PublicacionVideo = { video: "v", texto: "t", enlace: "https://x.cl" };

    expect(await crm.upsertContacto({ email: "a@b.cl" })).toEqual({ idExterno: "x" });
    expect(await crm.crearNegocio({ email: "a@b.cl" }, etapa)).toEqual({ idExterno: "x" });
    expect(await crm.moverNegocio("1", etapa)).toBeUndefined();
    expect(Array.isArray(await crm.negociosModificadosDesde(new Date()))).toBe(true);
    expect(await correo.enviar(armado)).toEqual({ idExterno: "x" });
    expect(await social.responderComentario(red, "c", "t")).toEqual({ idExterno: "x" });
    expect(await social.enviarMensaje(red, "u", "t")).toEqual({ idExterno: "x" });
    expect(await social.publicarVideo(red, video)).toEqual({ idExterno: "x" });
    expect(typeof agenda.urlReserva("escritura", { nombre: "A", email: "a@b.cl", utm })).toBe("string");
    expect(agenda.leerEvento({})).toBeNull();
  });
});
