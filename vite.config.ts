import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => {

  const environmentFiles: Record<string, string> = {
    development: "environment.ts",
    qa: "environment.qa.ts",
    production: "environment.prod.ts",
  };

  const environmentFile = environmentFiles[mode];

  if (!environmentFile) {
    throw new Error(`Ambiente no soportado: ${mode}`);
  }

  const environmentPath = fileURLToPath(new URL(`./environments/${environmentFile}`, import.meta.url));

  return {
    plugins: [react()],

    resolve: {
      alias: {
        "@environment": environmentPath,
      },
    },

    server: {
      port: 5173,
      strictPort: true,
    },
  };
});