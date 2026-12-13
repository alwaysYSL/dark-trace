import { defineConfig } from 'vite';

export default defineConfig({
  // relative base so the build works on GitHub Pages (/dark-trace/) and locally
  base: './',
  // assets are imported from src/assets.ts; don't copy the whole assets/ folder (assets/raw is ~150 MB)
  publicDir: false,
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
