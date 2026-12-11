import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

async function mountLocalApi(server) {
  const { localApi } = await import('./worker/local.js');
  server.middlewares.use(localApi(loadEnv(server.config.mode, server.config.envDir, '')));
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), {
    name: 'local-portal-api',
    configureServer: mountLocalApi,
    configurePreviewServer: mountLocalApi,
  }],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-dicebear': ['@dicebear/core', '@dicebear/notionists'],
          'vendor-jspdf': ['jspdf'],
          'vendor-html2canvas': ['html2canvas'],
          'vendor-pdf-lib': ['pdf-lib'],
          'vendor-ui': ['lucide-react'],
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
  server: {
    port: 3000,
    open: false,
  },
});
