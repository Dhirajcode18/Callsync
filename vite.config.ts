import {fileURLToPath, URL} from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import {defineConfig} from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {alias: {"@": fileURLToPath(new URL("./src", import.meta.url))}},
  server: {
    host: "127.0.0.1",
    port: 3000,
    strictPort: true,
    allowedHosts: ["platform.localhost"],
    watch: {ignored: ["**/.next*/**", "**/frontend-dist/**"]},
    // Preserve the browser's host for same-origin checks and workspace routing.
    proxy: {"/api": {target: "http://127.0.0.1:3001", changeOrigin: false}},
  },
  build: {outDir: "frontend-dist"},
});
