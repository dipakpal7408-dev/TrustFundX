import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base ensures assets load correctly on GitHub Pages subpaths and localhost
export default defineConfig({
  plugins: [react()],
  base: './',
});
