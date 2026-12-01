import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';

const API_TARGET = 'http://localhost:3000';
const DEV_PORT = 5173;

/** Dev server proxies /api to the NestJS app, so the browser sees one origin and no CORS is needed. */
export default defineConfig({
  plugins: [react()],
  resolve: { conditions: ['source', ...defaultClientConditions] },
  server: {
    port: DEV_PORT,
    proxy: { '/api': { target: API_TARGET } },
  },
});
