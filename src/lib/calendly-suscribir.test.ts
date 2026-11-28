import { describe, expect, it, vi } from "vitest";
import { suscribirWebhookCalendly } from "../../scripts/calendly-suscribir.mjs";

const URL_OK = "https://ejemplo.up.railway.app/api/calendly";
const USUARIO = "https://api.calendly.com/users/USR1";
const ORGANIZACION = "https://api.calendly.com/organizations/ORG1";
const SUSCRIPCION = "https://api.calendly.com/webhook_subscriptions/WH1";

const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });

function fetchCalendly(postStatus = 201) {
  return vi.fn<typeof fetch>(async (url, init) => {
    if (String(url) === "https://api.calendly.com/users/me") {
      return json({ resource: { uri: USUARIO, current_organization: ORGANIZACION } });
    }
    if (postStatus === 201) return json({ resource: { uri: SUSCRIPCION } }, 201);
    return new Response('{"title":"Permission Denied"}', { status: postStatus });
  });
}

describe("script de suscripción de Calendly", () => {
  it("C27 · suscribe el webhook", async () => {
    const fetchImpl = fetchCalendly();
    const uri = await suscribirWebhookCalendly({
      token: "tok-prueba",
      secreto: "sec-prueba",
      url: URL_OK,
      fetchImpl,
    });

    expect(uri).toBe(SUSCRIPCION);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [primera, segunda] = fetchImpl.mock.calls;
    expect(String(primera[0])).toBe("https://api.calendly.com/users/me");
    expect(primera[1]?.method ?? "GET").toBe("GET");
    expect(String(segunda[0])).toBe("https://api.calendly.com/webhook_subscriptions");
    expect(segunda[1]?.method).toBe("POST");
    for (const [, init] of fetchImpl.mock.calls) {
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer tok-prueba");
    }
    expect(JSON.parse(segunda[1]?.body as string)).toEqual({
      url: URL_OK,
      events: ["invitee.created", "invitee.canceled"],
      organization: ORGANIZACION,
      user: USUARIO,
      scope: "user",
      signing_key: "sec-prueba",
    });
  });

  it("C28 · errores del script sin filtrar el token", async () => {
    // (a) el POST responde 403
    const fetchImpl = fetchCalendly(403);
    const error = await suscribirWebhookCalendly({
      token: "tok-prueba",
      secreto: "sec-prueba",
      url: URL_OK,
      fetchImpl,
    }).then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toContain("403");
    expect(error?.message).not.toContain("tok-prueba");
    expect(error?.message).not.toContain("sec-prueba");

    // (b) URL no permitida: rechaza sin llamar a la red
    for (const url of [
      "http://ejemplo.up.railway.app/api/calendly",
      "https://ejemplo.up.railway.app/otra",
    ]) {
      const sinRed = fetchCalendly();
      await expect(
        suscribirWebhookCalendly({ token: "tok-prueba", secreto: "sec-prueba", url, fetchImpl: sinRed }),
      ).rejects.toThrow();
      expect(sinRed).not.toHaveBeenCalled();
    }
  });
});
