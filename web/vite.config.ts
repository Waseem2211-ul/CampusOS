import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
declare const process: { env: Record<string, string | undefined> };
const api = "http://127.0.0.1:" + (process.env.CAMPUS_API_PORT || "8000");
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { "/api": api } },
  preview: { proxy: { "/api": api } },
});
