/**
 * Arranque del servidor (Next.js llama a `register` una vez por instancia, antes de atender pedidos).
 * Lanza la suscripción del webhook de Calendly (Spec RF-95) sin esperarla: un Calendly lento o caído nunca
 * atrasa el arranque. Solo en Node y fuera del build (`phase-production-build` es `PHASE_PRODUCTION_BUILD` de Next).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { asegurarSuscripcionCalendly } = await import("@/lib/calendly-suscripcion");
    void asegurarSuscripcionCalendly();
  }
}
