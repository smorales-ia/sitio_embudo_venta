/**
 * `register()` de Next.js lanza la suscripción de Calendly (Spec RF-95). `fetch` global simulado y valores inventados.
 * El módulo `@/instrumentation` se importa por ruta en tiempo de ejecución: lo crea la tarea 161.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const RUTA_MODULO: string = "@/instrumentation";

async function cargar(): Promise<{ register(): void | Promise<void> }> {
  return (await import(/* @vite-ignore */ RUTA_MODULO)) as { register(): void | Promise<void> };
}

/** Un Calendly que nunca contesta. */
const fetchColgado = () => vi.fn<typeof fetch>(() => new Promise<Response>(() => {}));

describe("arranque del servidor (RF-95)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NEXT_PHASE", undefined);
    vi.stubEnv("CALENDLY_TOKEN", "tok-prueba-calendly");
    vi.stubEnv("CALENDLY_WEBHOOK_SECRET", "sec-prueba-calendly");
    vi.stubEnv("SITIO_URL", "https://sitio-prueba.cl");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("C11 · al arrancar lanza la suscripción sin frenar el arranque", async () => {
    const fetchImpl = fetchColgado();
    vi.stubGlobal("fetch", fetchImpl);
    const { register } = await cargar();

    await register();

    await vi.waitFor(() =>
      expect(fetchImpl.mock.calls.map(([url]) => String(url))).toContain(
        "https://api.calendly.com/users/me",
      ),
    );
    expect([...new Set(fetchImpl.mock.calls.map(([url]) => new URL(String(url)).host))]).toEqual([
      "api.calendly.com",
    ]);
  });

  it("C12 · ni en el build ni en edge llama a Calendly", async () => {
    const casos = [
      { NEXT_RUNTIME: "nodejs", NEXT_PHASE: "phase-production-build" },
      { NEXT_RUNTIME: "edge", NEXT_PHASE: undefined },
    ];
    for (const caso of casos) {
      vi.resetModules();
      vi.stubEnv("NEXT_RUNTIME", caso.NEXT_RUNTIME);
      vi.stubEnv("NEXT_PHASE", caso.NEXT_PHASE);
      const fetchImpl = fetchColgado();
      vi.stubGlobal("fetch", fetchImpl);
      const { register } = await cargar();

      await register();
      await new Promise((resolver) => setTimeout(resolver, 50));

      expect(fetchImpl).not.toHaveBeenCalled();
    }
  });
});
