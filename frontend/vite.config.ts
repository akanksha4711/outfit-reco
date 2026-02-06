import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local dev: proxy /api/* -> backend. This avoids CORS headaches and lets us keep
// the API base as "" in development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ""),
      },
    },
  },
});


