import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

async function mountLocalApi(server) {
  const { createStudyHandler } = await import('./server/handler.js');
  server.middlewares.use('/api/chat', createStudyHandler(loadEnv(server.config.mode, server.config.envDir, '')));
}

export default defineConfig({
  plugins: [react(), {
    name: 'local-study-chat',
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
