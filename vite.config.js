import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Standard Vite setup. The app is a pure static site, so no proxy or server
// configuration is needed - this makes it deployable to Vercel as-is.
export default defineConfig({
  plugins: [react()],
});
