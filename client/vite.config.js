import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the API is proxied so the app and API share one origin (cookie session, no CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
