import { defineConfig } from 'vite';
// Base configurable para GitHub Pages: WORLDGEN_BASE=/BattleTechWorldFanGame/worldgen/ npm run build
export default defineConfig({ base: process.env.WORLDGEN_BASE || './', build: { target: 'es2020', assetsInlineLimit: 100000000, rollupOptions: { input: 'dev.html' } } });
