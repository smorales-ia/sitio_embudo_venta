import { describe, expect, it } from "vitest";
import { parseConsent, serializeConsent } from "@/lib/consent";

describe("cookie de consentimiento", () => {
  it("lee la elección guardada", () => {
    expect(parseConsent("a=1; iapro_consent=accepted; b=2")).toBe("accepted");
    expect(parseConsent("iapro_consent=rejected")).toBe("rejected");
    expect(parseConsent("iapro_consent=otra")).toBeNull();
    expect(parseConsent("")).toBeNull();
  });

  it("serializa con expiración y Secure en https", () => {
    expect(serializeConsent("accepted", true)).toMatch(/^iapro_consent=accepted; Max-Age=\d+; Path=\/; SameSite=Lax; Secure$/);
    expect(serializeConsent("rejected", false)).not.toMatch(/Secure/);
  });
});
