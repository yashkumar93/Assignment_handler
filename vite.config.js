import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

async function mountLocalApi(server) {
  const { localApi } = await import('./worker/local.js');
  server.middlewares.use(localApi(loadEnv(server.config.mode, server.config.envDir, '')));
}

// https://vite.dev/config/
let portalEnv;
export default defineConfig({
  plugins: [react(), {
    name: 'portal-public-auth-config',
    apply: 'build',
    configResolved(config) {
      portalEnv = config.env;
    },
    generateBundle() {
      const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = portalEnv;
      if (url && key) {
        const publicKey = key.startsWith('sb_publishable_') ||
          (() => { try { return JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon'; } catch { return false; } })();
        if (!publicKey && !key.includes('your-supabase')) this.error('VITE_SUPABASE_ANON_KEY must be a public Supabase key.');
        if (publicKey) this.emitFile({ type: 'asset', fileName: 'portal-auth.json', source: JSON.stringify({ url, key }) });
      }
    },
  }, {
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
