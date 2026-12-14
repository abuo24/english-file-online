import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './', // relative paths so the built site works from any folder or host
  server: { port: 5173, host: '127.0.0.1' },
});
