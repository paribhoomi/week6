import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Third-party code changes rarely; keeping it in its own file means returning
        // visitors re-download only the (small) app chunk after a deploy.
        manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
      },
    },
  },
  test: { environment: 'node' },
});
