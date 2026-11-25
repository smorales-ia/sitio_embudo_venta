import { describe, expect, it } from "vitest";
import { reemplazarTokens } from "@/lib/tokens";

describe("tokens de los legales", () => {
  it("reemplaza los tokens conocidos y deja los desconocidos", () => {
    expect(reemplazarTokens("{{razonSocial}} · {{ rut }} · {{otro}}", { razonSocial: "iapro SpA", rut: "1-9" })).toBe(
      "iapro SpA · 1-9 · {{otro}}",
    );
  });
});
