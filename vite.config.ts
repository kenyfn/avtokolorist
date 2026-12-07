import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: "./" — сборку можно открыть с любого статического хостинга или подпапки.
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { port: 5173, host: true },
  build: { chunkSizeWarningLimit: 1800 },
});
