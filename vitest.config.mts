import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    // Las pruebas de `scripts/brain/` vienen de la fábrica y están escritas para vitest: sin este
    // segundo patrón no las corre nadie (`test:hooks` es `node --test` y no puede con ellas).
    include: ["src/**/*.test.ts", "scripts/brain/*.test.mjs"],
  },
});
