/** Envío del lead desde el navegador. Nunca lanza ni bloquea al usuario. */
import { HONEYPOT_FIELD, type LeadInput } from "@/lib/lead";

export async function enviarLead(lead: LeadInput, trampa = ""): Promise<void> {
  try {
    await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(trampa ? { ...lead, [HONEYPOT_FIELD]: trampa } : lead),
      // Permite que la petición termine aunque se navegue a otra página.
      keepalive: true,
    });
  } catch {
    // El servidor deja el lead en los logs si HubSpot falla; aquí no hay nada más que hacer.
  }
}
