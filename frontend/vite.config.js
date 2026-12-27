import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
  plugins: [react()],
  server: {
    port: 5175,
    proxy: { '/api': { target: env.VITE_BACKEND_URL || 'http://localhost:8080', changeOrigin: true } },
  },
  };
});
