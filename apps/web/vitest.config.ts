import path from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.{test,spec}.{ts,tsx}"],
    passWithNoTests: true,
  },
  resolve: {
    alias: {
      "@gym-platform/ui": path.resolve(root, "../../packages/ui/src/index.ts"),
      "@gym-platform/types": path.resolve(
        root,
        "../../packages/types/src/index.ts",
      ),
      "@": path.resolve(root, "./src"),
    },
  },
});
