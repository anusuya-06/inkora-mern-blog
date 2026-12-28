import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The Vite dev server proxies /api and /images to the Express API so the
// browser talks to a single origin (cookies and CSRF work without CORS in dev).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:5000';
  const proxy = {
    '/api': { target: proxyTarget, changeOrigin: false },
    '/images': { target: proxyTarget, changeOrigin: false },
  };

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      proxy,
    },
    preview: {
      port: 4173,
      strictPort: true,
      proxy,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.js'],
    },
  };
});
